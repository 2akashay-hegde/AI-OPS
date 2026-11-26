from pathlib import Path
import sqlite3
from typing import Dict, List, Optional

DB = Path(__file__).resolve().parent / "tasks.db"


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    return conn


def _row_to_dict(row: sqlite3.Row) -> Dict:
    return {
        "id": row["id"],
        "title": row["title"],
        "description": row["description"],
        "completed": bool(row["completed"]),
    }


def init() -> None:
    """Initialize the SQLite database and create the tasks table if needed."""
    conn = _connect()
    try:
        with conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS tasks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    description TEXT NOT NULL DEFAULT '',
                    completed INTEGER NOT NULL DEFAULT 0
                )
                """
            )
    finally:
        conn.close()


def list_all() -> List[Dict]:
    """Return all tasks ordered by ID."""
    conn = _connect()
    try:
        rows = conn.execute(
            "SELECT id, title, description, completed FROM tasks ORDER BY id"
        ).fetchall()
        return [_row_to_dict(row) for row in rows]
    finally:
        conn.close()


def get(task_id: int) -> Optional[Dict]:
    """Return a single task by ID, or None if not found."""
    conn = _connect()
    try:
        row = conn.execute(
            "SELECT id, title, description, completed FROM tasks WHERE id = ?",
            (task_id,),
        ).fetchone()
        return _row_to_dict(row) if row is not None else None
    finally:
        conn.close()


def create(values: Dict) -> Dict:
    """Insert a new task and return the created record."""
    title = values["title"]
    description = values.get("description", "")
    completed = bool(values.get("completed", False))

    conn = _connect()
    try:
        with conn:
            cursor = conn.execute(
                "INSERT INTO tasks (title, description, completed) VALUES (?, ?, ?)",
                (title, description, int(completed)),
            )
            task_id = cursor.lastrowid
        return {
            "id": task_id,
            "title": title,
            "description": description,
            "completed": completed,
        }
    finally:
        conn.close()


def update(task_id: int, values: Dict) -> Optional[Dict]:
    """Update an existing task by ID, or return None if not found."""
    title = values["title"]
    description = values.get("description", "")
    completed = bool(values.get("completed", False))

    conn = _connect()
    try:
        with conn:
            cursor = conn.execute(
                """
                UPDATE tasks
                SET title = ?, description = ?, completed = ?
                WHERE id = ?
                """,
                (title, description, int(completed), task_id),
            )
            if cursor.rowcount == 0:
                return None
        return {
            "id": task_id,
            "title": title,
            "description": description,
            "completed": completed,
        }
    finally:
        conn.close()


def delete(task_id: int) -> bool:
    """Delete a task by ID. Returns True if deleted, False if not found."""
    conn = _connect()
    try:
        with conn:
            cursor = conn.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
            return cursor.rowcount > 0
    finally:
        conn.close()
