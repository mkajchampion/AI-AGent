ACCA AI Chatbot Knowledge Base (SQLite)
=======================================

Files included:
1. acca_chatbot_knowledge_base.db  - Ready-to-use SQLite 3 database with FTS5 full-text search.
2. acca_chatbot_knowledge_base.sql - Complete SQL dump to inspect or rebuild the database.

Quick test in Python:
    import sqlite3
    conn = sqlite3.connect("acca_chatbot_knowledge_base.db")
    for row in conn.execute("SELECT entity_type, title FROM kb_search WHERE kb_search MATCH 'spreadsheet'"):
        print(row)
