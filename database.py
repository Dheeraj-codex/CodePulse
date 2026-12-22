import sqlite3

DB_NAME = "codepulse.db"

def get_connection():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_connection()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS commits (
            sha TEXT PRIMARY KEY,
            repo TEXT NOT NULL,
            author TEXT NOT NULL,
            message TEXT NOT NULL,
            raw_lines_changed INTEGER NOT NULL,
            semantic_score INTEGER NOT NULL,
            category TEXT NOT NULL,
            summary TEXT NOT NULL,
            reasoning TEXT NOT NULL
        )
    """)
    conn.commit()
    conn.close()

def get_commit(sha: str):
    conn = get_connection()
    row = conn.execute("SELECT * FROM commits WHERE sha = ?", (sha,)).fetchone()
    conn.close()
    return dict(row) if row else None

def save_commit(data: dict):
    conn = get_connection()
    conn.execute("""
        INSERT OR REPLACE INTO commits
        (sha, repo, author, message, raw_lines_changed, semantic_score, category, summary, reasoning)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        data["sha"],
        data["repo"],
        data["author"],
        data["message"],
        data["raw_lines_changed"],
        data["semantic_score"],
        data["category"],
        data["summary"],
        data["reasoning"],
    ))
    conn.commit()
    conn.close()

def get_all_commits():
    conn = get_connection()
    rows = conn.execute("SELECT * FROM commits ORDER BY rowid DESC").fetchall()
    conn.close()
    return [dict(r) for r in rows]

if __name__ == "__main__":
    init_db()
    print("Database initialized! codepulse.db is ready.")