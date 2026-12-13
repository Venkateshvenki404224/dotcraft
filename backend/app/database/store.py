import json
import sqlite3
from contextlib import contextmanager
from datetime import UTC, datetime
from uuid import uuid4

KINDS = ("projects", "books", "pens")


class RevisionConflict(ValueError):
    pass


class Store:
    def __init__(self, path):
        self.path = path
        path.parent.mkdir(parents=True, exist_ok=True)
        with self.connection() as db:
            db.executescript("""PRAGMA journal_mode=WAL;
            CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, name TEXT NOT NULL, data TEXT NOT NULL, updated TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS books(id TEXT PRIMARY KEY, name TEXT NOT NULL, data TEXT NOT NULL, updated TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS pens(id TEXT PRIMARY KEY, name TEXT NOT NULL, data TEXT NOT NULL, updated TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS exports(id INTEGER PRIMARY KEY, project_id TEXT, format TEXT, created TEXT);
            """)

    @contextmanager
    def connection(self):
        db = sqlite3.connect(self.path, timeout=30)
        db.row_factory = sqlite3.Row
        try:
            yield db
            db.commit()
        finally:
            db.close()

    def save(self, data, kind="projects"):
        assert kind in KINDS
        data = {
            **data,
            "id": data.get("id") or uuid4().hex,
            "updated": datetime.now(UTC).isoformat(),
        }
        with self.connection() as db:
            db.execute(
                f"INSERT OR REPLACE INTO {kind} VALUES(?,?,?,?)",
                (data["id"], data["name"], json.dumps(data), data["updated"]),
            )
        return data

    def patch(self, id, fields, expected_revision=None):
        """Atomic field updates cannot overwrite a concurrently regenerated mosaic."""
        with self.connection() as db:
            db.execute("BEGIN IMMEDIATE")
            row = db.execute("SELECT data FROM projects WHERE id=?", (id,)).fetchone()
            if row is None:
                raise KeyError(id)
            data = json.loads(row["data"])
            if (
                expected_revision is not None
                and data.get("revision") != expected_revision
            ):
                raise RevisionConflict(
                    "The artwork has changed. Reload it before saving colouring progress."
                )
            data.update(fields)
            data["updated"] = datetime.now(UTC).isoformat()
            db.execute(
                "UPDATE projects SET name=?,data=?,updated=? WHERE id=?",
                (data["name"], json.dumps(data), data["updated"], id),
            )
        return data

    def get(self, id, kind="projects"):
        assert kind in KINDS
        with self.connection() as db:
            row = db.execute(f"SELECT data FROM {kind} WHERE id=?", (id,)).fetchone()
        if row is None:
            raise KeyError(id)
        return json.loads(row["data"])

    def list(self, kind="projects"):
        assert kind in KINDS
        with self.connection() as db:
            rows = db.execute(
                f"SELECT data FROM {kind} ORDER BY updated DESC"
            ).fetchall()
        return [json.loads(r["data"]) for r in rows]

    def delete(self, id, kind="projects"):
        assert kind in KINDS
        self.get(id, kind)
        with self.connection() as db:
            db.execute(f"DELETE FROM {kind} WHERE id=?", (id,))

    def record_export(self, id, format):
        with self.connection() as db:
            db.execute(
                "INSERT INTO exports(project_id,format,created) VALUES(?,?,?)",
                (id, format, datetime.now(UTC).isoformat()),
            )

    def history(self, id):
        with self.connection() as db:
            rows = db.execute(
                "SELECT * FROM exports WHERE project_id=? ORDER BY id DESC", (id,)
            ).fetchall()
        return [dict(r) for r in rows]
