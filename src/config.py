
import os
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent

# Use the hosting platform's persistent disk when configured.
STORAGE_DIR = Path(
    os.getenv("EVIDEX_STORAGE_DIR", str(ROOT_DIR))
).resolve()

DATA_DIR = STORAGE_DIR / "data"
RAW_DIR = DATA_DIR / "raw"
PROCESSED_DIR = DATA_DIR / "processed"
EVAL_DIR = DATA_DIR / "evaluation"
PAPERS_META_PATH = DATA_DIR / "papers.json"
CHROMA_DIR = STORAGE_DIR / "chroma_db"

# Chunking (in WORDS)
CHUNK_SIZE_WORDS = 150
CHUNK_OVERLAP_WORDS = 30
MIN_CHUNK_WORDS = 20

# Ensure storage directories exist.
RAW_DIR.mkdir(parents=True, exist_ok=True)
PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
EVAL_DIR.mkdir(parents=True, exist_ok=True)
CHROMA_DIR.mkdir(parents=True, exist_ok=True)
