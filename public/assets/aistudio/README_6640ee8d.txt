ACCA MA (F2) Master Knowledge Base — SQLite Database (2026-2027)
================================================================

Files included:
1. acca_ma_f2_master.db   - Verified SQLite 3 database covering ALL 6 ACCA MA Syllabus Areas (A-F)
                            with official PV/Annuity/Normal Z tables and FTS5 full-text search.
2. acca_ma_f2_master.sql  - Complete SQL dump to inspect or rebuild the database.
3. ingest_local_pdfs.py   - Python script to batch-ingest full multi-hundred-page local PDFs,
                            DOCX, MD, and TXT files into raw_document_chunks + kb_search.

Quick test in Python:
    import sqlite3
    conn = sqlite3.connect("acca_ma_f2_master.db")
    # 1. Search ACCA MA concepts, formulas, examiner traps, and verified questions:
    for row in conn.execute("SELECT entity_type, area_code, title FROM kb_search WHERE kb_search MATCH 'residual OR NPV' LIMIT 5"):
        print(row)
    # 2. Look up official ACCA Annuity Factor (10%, 5 years):
    print(conn.execute("SELECT annuity_factor FROM math_annuity_table WHERE rate_pct=10 AND period_n=5").fetchone())
    # 3. Look up official ACCA Normal Z-Table (Z=1.96):
    print(conn.execute("SELECT area_from_mean FROM math_normal_z_table WHERE z_value=1.96").fetchone())
