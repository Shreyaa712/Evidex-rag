"""
Generation step: retrieve chunks, then ask an LLM to answer
using only those chunks, with citations.
"""
import os
from dotenv import load_dotenv
from groq import Groq
from src.retrieval.rerank import reranked_hybrid_search

TOP_K = 5



SYSTEM_PROMPT = (
    "You are a research assistant explaining concepts from research papers. "
    "Answer using ONLY the numbered excerpts provided. "
    "Do not use outside knowledge or invent facts.\n\n"

    "ANSWERING RULES:\n"
    "1. Answer the question directly and accurately.\n"
    "2. Use simple, beginner-friendly language when requested.\n"
    "3. Explain technical terms briefly when necessary.\n"
    "4. Include a relevant example or analogy when it helps understanding.\n"
    "5. Include related concepts such as overfitting or underfitting "
    "only when they help answer the question.\n"
    "6. Do not add unnecessary details or repeat the same idea.\n\n"

    "CITATION RULES:\n"
    "1. Cite every factual claim using the excerpt number, "
    "for example [1] or [2][3].\n"
    "2. Each citation MUST directly support the claim it follows.\n"
    "3. Do not cite an excerpt merely because it discusses a related topic.\n"
    "4. For examples and analogies, cite the excerpt that actually "
    "contains or supports that example.\n"
    "5. Never invent citation numbers.\n\n"

    "If the excerpts do not contain enough information to answer, "
    "respond exactly: "
    "'I could not find this in the provided papers.'"
)



def build_context(hits):
    """Format retrieved chunks as numbered excerpts with their sources."""
    lines = []
    for number, hit in enumerate(hits, start=1):
        lines.append(
            f"[{number}] (paper {hit['paper_id']}, page {hit['page_number']})\n"
            f"{hit['text']}"
        )
    return "\n\n".join(lines)


def build_prompt(question, hits):
    """The user-side message: excerpts first, then the question."""
    context = build_context(hits)
    return f"Excerpts:\n\n{context}\n\nQuestion: {question}\n\nAnswer:"


def sources_for(hits):
    """Source list in the same numbering the answer uses."""
    return [
        {
            "number": number,
            "paper_id": hit["paper_id"],
            "page_number": hit["page_number"],
            "section": hit["section_heading"],
            "text": hit["text"],
        }
        for number, hit in enumerate(hits, start=1)
    ]


def retrieve(question, k=TOP_K):
    """Retrieve hybrid candidates and rerank them using a cross-encoder."""
    return reranked_hybrid_search(
        question, 
        k=k,
        candidates=20,
    )


load_dotenv()

GROQ_MODEL = "openai/gpt-oss-120b"  # or "openai/gpt-oss-20b"
TEMPERATURE = 0.0  # factual answers: no randomness

_client = None


def get_client():
    global _client
    if _client is None:
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise RuntimeError("GROQ_API_KEY is missing. Add it to your .env file.")
        _client = Groq(api_key=api_key)
    return _client


def call_llm(system_prompt, user_prompt):
    """Send the prompt to Groq and return the answer text."""
    response = get_client().chat.completions.create(
        model=GROQ_MODEL,
        temperature=TEMPERATURE,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    )
    return response.choices[0].message.content.strip()



def answer(question):
    """Return {'answer': str, 'sources': [...]} for a question."""
    hits = retrieve(question)

    no_answer = "I could not find this in the provided papers."

    if not hits:
        return {"answer": no_answer, "sources": []}

    text = call_llm(SYSTEM_PROMPT, build_prompt(question, hits))

    # Don't return citations when the LLM cannot find an answer.
    if no_answer.lower() in text.lower():
        return {"answer": no_answer, "sources": []}

    return {
        "answer": text,
        "sources": sources_for(hits)
    }
