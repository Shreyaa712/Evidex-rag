# Evidex
Ask questions across research papers and get answers with citations to the exact paper and page.

evidex-rag is a Retrieval-Augmented Generation (RAG) system for research papers. You upload PDFs, the system splits and indexes them, and when you ask a question it retrieves the most relevant passages, reranks them, and asks a language model to answer using only those passages. Every factual claim in an answer is linked to a numbered source excerpt, so you can check it against the original paper.

Features:
- PDF ingestion: extracts text page by page, cleans PDF artifacts (for example, words broken across lines), and splits text into overlapping, section-aware chunks.
- Hybrid retrieval: combines dense vector search (semantic meaning) with BM25 keyword search (exact terms, names, and acronyms) using Reciprocal Rank Fusion.
- Cross-encoder reranking: rescores the fused candidates with a cross-encoder for higher precision before the answer is generated.
- Grounded, cited answers: the language model answers only from numbered excerpts, cites them inline (for example [1][3]), and says so when the papers do not contain the answer.
- Paper library: upload, list, and delete papers from the web interface. Uploads are validated, deduplicated by content hash, and rolled back if indexing fails.
- Evaluation harness: measures retrieval quality (Precision@K, Recall@K, Hit@K, MRR) for each retrieval method on a labeled query set.

Architecture

            ┌──────────────┐
  PDF ───►  │ Ingestion    │  PyMuPDF extraction → cleaning → section-aware
            │              │  chunking (150 words, 30 overlap) → validation
            └──────┬───────┘
                   │
      ┌────────────┴─────────────┐
      ▼                          ▼
┌───────────────┐        ┌───────────────┐
│ Dense search  │        │ BM25 search   │  ChromaDB (cosine) with
│ (ChromaDB)    │        │ (in-memory)   │  all-MiniLM-L6-v2 embeddings
└───────┬───────┘        └───────┬───────┘
        └───────────┬────────────┘
                    ▼
          Reciprocal Rank Fusion        top 20 candidates
                    ▼
          Cross-encoder reranking       ms-marco-MiniLM-L-6-v2 → top 5
                    ▼
          LLM answer with citations     Groq · openai/gpt-oss-120b
                    ▼
          FastAPI  ──►  React frontend
          
Tech stack
| Layer | Tools |
|---|---|
| Backend API | Python 3.12, FastAPI, Uvicorn, Pydantic |
| PDF processing | PyMuPDF |
| Embeddings | sentence-transformers (`all-MiniLM-L6-v2`) |
| Vector store | ChromaDB (persistent, cosine similarity) |
| Keyword search | BM25, implemented from scratch |
| Fusion and reranking | Reciprocal Rank Fusion, cross-encoder (`ms-marco-MiniLM-L-6-v2`) |
| Generation | Groq API (`openai/gpt-oss-120b`) |
| Frontend | React 19, Vite, lucide-react, react-router-dom |
| Testing | pytest |

