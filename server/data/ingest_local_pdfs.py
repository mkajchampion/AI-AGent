#!/usr/bin/env python3
"""
ingest_local_pdfs.py
Batch-ingest all your local ACCA PDFs, DOCX, MD, and TXT files into
acca_ma_f2_master.db (raw_document_chunks + kb_search FTS5 index).

Install optional parsers first:
    pip install pypdf python-docx
Usage:
    python ingest_local_pdfs.py /path/to/your/acca_files_folder
"""
import os
import sys
import sqlite3

try:
    from pypdf import PdfReader
except ImportError:
    PdfReader = None

try:
    import docx
except ImportError:
    docx = None

DB_PATH = "acca_ma_f2_master.db"
CHUNK_SIZE = 1200
CHUNK_OVERLAP = 150

def chunk_text(text: str):
    text = " ".join(text.split())
    if not text:
        return []
    chunks = []
    start = 0
    while start < len(text):
        chunks.append(text[start:start + CHUNK_SIZE])
        start += CHUNK_SIZE - CHUNK_OVERLAP
    return chunks

def ingest_folder(folder: str):
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    total_chunks = 0

    for root, _, files in os.walk(folder):
        for fname in sorted(files):
            fpath = os.path.join(root, fname)
            ext = os.path.splitext(fname)[1].lower()
            pages = []

            if ext == ".pdf":
                if not PdfReader:
                    print(f"[SKIP] {fname} (install pypdf: pip install pypdf)")
                    continue
                reader = PdfReader(fpath)
                for idx, page in enumerate(reader.pages, start=1):
                    pages.append((idx, page.extract_text() or ""))
            elif ext == ".docx":
                if not docx:
                    print(f"[SKIP] {fname} (install python-docx: pip install python-docx)")
                    continue
                d = docx.Document(fpath)
                pages.append((1, "\n".join(p.text for p in d.paragraphs)))
            elif ext in (".txt", ".md"):
                with open(fpath, "r", encoding="utf-8", errors="ignore") as f:
                    pages.append((1, f.read()))
            else:
                continue

            file_chunks = 0
            for page_num, text in pages:
                for c_idx, chunk in enumerate(chunk_text(text), start=1):
                    cur.execute(
                        "INSERT INTO raw_document_chunks (source_filename, page_number, chunk_index, content) VALUES (?, ?, ?, ?)",
                        (fname, page_num, c_idx, chunk)
                    )
                    chunk_id = cur.lastrowid
                    cur.execute(
                        "INSERT INTO kb_search (entity_type, ref_id, area_code, title, body) VALUES (?, ?, ?, ?, ?)",
                        ("raw_chunk", chunk_id, "ALL", f"{fname} (p.{page_num})", chunk)
                    )
                    file_chunks += 1
                    total_chunks += 1
            print(f"[OK] {fname}: {file_chunks} chunks indexed")

    conn.commit()
    conn.close()
    print(f"\nDone! Indexed {total_chunks} total chunks into {DB_PATH}.")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python ingest_local_pdfs.py <folder_path>")
        sys.exit(1)
    ingest_folder(sys.argv[1])
