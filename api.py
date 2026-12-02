import os
import json
import uuid
from pathlib import Path

from src.config import RAW_DIR, PROCESSED_DIR, PAPERS_META_PATH
from src.ingestion.pdf_parser import process_single_pdf
from src.retrieval.vector_store import (
    get_collection,
    index_chunks,
    delete_paper_chunks,
)
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from src.retrieval.bm25 import get_index

from src.generation.answer import answer

MAX_UPLOAD_SIZE =  25 * 1024 * 1024  # 25 MB


def find_pdf_by_paper_id(paper_id: str):
    """Find the exact raw PDF matching a paper ID."""
    from src.ingestion.pdf_parser import calculate_file_hash

    if not RAW_DIR.exists():
        return None

    for pdf_path in RAW_DIR.glob("*.pdf"):
        if calculate_file_hash(pdf_path)[:12] == paper_id:
            return pdf_path

    return None


app = FastAPI(
    title="Evidex API",
    description="Ask questions across research papers. Answers cite paper and page.",
    version="0.1.0",
)
from dotenv import load_dotenv

load_dotenv()
# Lets a browser frontend (React, etc.) on another port call this API.
# Allow frontend origins configured through environment variables.
origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:3000,http://localhost:5173"
)

allowed_origins = [
    origin.strip()
    for origin in origins.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

class QuestionRequest(BaseModel):
    question: str = Field(..., min_length=3, max_length=500)


class Source(BaseModel):
    number: int
    paper_id: str
    page_number: int
    section: str
    text: str


class AnswerResponse(BaseModel):
    answer: str
    sources: list[Source]


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/ask", response_model=AnswerResponse)
def ask(request: QuestionRequest):
    try:
        result = answer(request.question.strip())
    except RuntimeError as error:  # for example, a missing API key
        raise HTTPException(status_code=500, detail=str(error))
    except Exception:
        raise HTTPException(status_code=502, detail="The language model call failed.")
    return result



@app.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):
    # 1. Check file extension.
    if not file.filename or Path(file.filename).suffix.lower() != ".pdf":
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed."
        )

    # 2. Create the raw directory.
    RAW_DIR.mkdir(parents=True, exist_ok=True)

    # 3. Avoid overwriting existing files.
    original_name = Path(file.filename).name
    saved_path = RAW_DIR / original_name

    if saved_path.exists():
        saved_path = RAW_DIR / f"{uuid.uuid4().hex}_{original_name}"

    try:
        # 4. Save and validate the uploaded PDF.
        file_size = 0
        pdf_header = b""

        with saved_path.open("wb") as destination:
            while True:
                chunk = await file.read(1024 * 1024)

                if not chunk:
                    break

                file_size += len(chunk)

                if file_size > MAX_UPLOAD_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="PDF exceeds the maximum upload size of 25 MB."
                    )

                if len(pdf_header) < 1024:
                    pdf_header += chunk[:1024 - len(pdf_header)]

                destination.write(chunk)

        if not pdf_header or b"%PDF-" not in pdf_header:
            raise HTTPException(
                status_code=400,
                detail="Invalid PDF file."
            )

        # 5. Run the existing ingestion pipeline.
        result = process_single_pdf(saved_path)

    except ValueError as error:
        saved_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail=str(error))

    except HTTPException:
        saved_path.unlink(missing_ok=True)
        raise

    except Exception as error:
        saved_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=400,
            detail="Could not process this PDF."
        ) from error

    # 6. Load the generated chunks.
    processed_path = PROCESSED_DIR / f"{result['paper_id']}.json"

    with processed_path.open("r", encoding="utf-8") as f:
        paper_data = json.load(f)

    chunks = [
        chunk for chunk in paper_data["chunks"]
        if (chunk.get("section_heading") or "").strip().lower()
        not in {"references", "acknowledgements"}
    ]

    # 7. Index chunks in ChromaDB.
    collection = get_collection(reset=False)

    try:
        total_chunks = index_chunks(chunks, collection)
        get_index(rebuild=True)

    except Exception as error:
        delete_paper_chunks(result["paper_id"], collection)

        processed_path.unlink(missing_ok=True)

        if PAPERS_META_PATH.exists():
            papers = json.loads(
                PAPERS_META_PATH.read_text(encoding="utf-8")
            )
            papers = [
                paper for paper in papers
                if paper.get("paper_id") != result["paper_id"]
            ]
            PAPERS_META_PATH.write_text(
                json.dumps(papers, indent=4, ensure_ascii=False),
                encoding="utf-8",
            )

        saved_path.unlink(missing_ok=True)
        get_index(rebuild=True)

        raise HTTPException(
            status_code=500,
            detail="PDF indexing failed. Upload was rolled back."
        ) from error

    # 8. Return upload details.
    return {
        "message": "PDF uploaded and indexed successfully.",
        "paper_id": result["paper_id"],
        "paper_name": result["paper_name"],
        "page_count": result["page_count"],
        "chunk_count": result["chunk_count"],
        "total_indexed_chunks": total_chunks,
    }

@app.get("/documents")
def get_documents():
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

    documents = []

    for json_path in PROCESSED_DIR.glob("*.json"):
        try:
            with json_path.open("r", encoding="utf-8") as f:
                paper_data = json.load(f)

            metadata = paper_data.get("metadata", {})
            chunks = paper_data.get("chunks", [])

            documents.append({
                "paper_id": paper_data.get("paper_id"),
                "paper_name": paper_data.get("paper_name"),
                "page_count": metadata.get("page_count", 0),
                "chunk_count": len(chunks),
                "status": "indexed",
            })

        except (json.JSONDecodeError, OSError):
            continue

    return {
        "total_documents": len(documents),
        "documents": documents,
    }


@app.delete("/documents/{paper_id}")
def delete_document(paper_id: str):
    processed_path = PROCESSED_DIR / f"{paper_id}.json"

    if not processed_path.exists():
        raise HTTPException(
            status_code=404,
            detail="Document not found."
        )

    try:
        with processed_path.open("r", encoding="utf-8") as f:
            paper_data = json.load(f)
    except (json.JSONDecodeError, OSError):
        raise HTTPException(
            status_code=500,
            detail="Could not read document data."
        )

    if paper_data.get("paper_id") != paper_id:
        raise HTTPException(
            status_code=400,
            detail="Document ID mismatch."
        )

    raw_pdf_path = find_pdf_by_paper_id(paper_id)

    # Remove the processed document first.
    processed_path.unlink()

    # Remove its chunks from ChromaDB.
    remaining_chunks = delete_paper_chunks(paper_id)

    # Rebuild BM25 using only the remaining documents.
    get_index(rebuild=True)

    if raw_pdf_path is not None:
        raw_pdf_path.unlink()

    if PAPERS_META_PATH.exists():
        with PAPERS_META_PATH.open("r", encoding="utf-8") as f:
            papers = json.load(f)

        if isinstance(papers, list):
            papers = [
                paper for paper in papers
                if paper.get("paper_id") != paper_id
            ]

            with PAPERS_META_PATH.open("w", encoding="utf-8") as f:
                json.dump(papers, f, indent=4, ensure_ascii=False)

    return {
        "message": "Document deleted successfully.",
        "paper_id": paper_id,
        "remaining_indexed_chunks": remaining_chunks
    }