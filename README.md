# Smart Task Manager

A lightweight full-stack task manager built with **FastAPI**, **SQLite**, and a clean **HTML/CSS/JavaScript** frontend.

## Features

- **Task CRUD**: Create, view, edit inline, complete/uncomplete, and delete tasks.
- **Validation**: Enforces task title length (5–100 characters) and optional description (up to 1,000 characters) in both the UI and Pydantic API models.
- **Progress Tracking**: Live completion progress bar and `active · completed` summary pill.
- **Filtering**: Switch between `All`, `Active`, and `Completed` views with per-filter counts.
- **SQLite Persistence**: Automatically initializes and stores tasks in `backend/tasks.db`.
- **Single-Server Serving**: FastAPI serves the static frontend directly at `/` alongside the `/api/tasks` endpoints.

## Project Structure

```text
shopflow_AIops/
├── backend/
│   ├── __init__.py
│   ├── api.py          # /api/tasks router and Pydantic models
│   ├── database.py     # SQLite connection and CRUD helpers
│   ├── main.py         # FastAPI app, CORS, /health, and static frontend mount
│   └── tasks.db        # SQLite database (auto-created on startup)
└── frontend/
    ├── index.html      # App markup
    ├── style.css       # Light productivity UI styling
    └── script.js       # Client state, filters, and API integration
```

## Prerequisites

- **Python 3.12+** with `fastapi` and `uvicorn` installed.

If you need to install dependencies in a fresh environment:

```powershell
pip install fastapi uvicorn
```

## Running the App

From the project root:

```powershell
python -m uvicorn backend.main:app --host 127.0.0.1 --port 18080 --reload
```

Then open:

- **Web UI**: `http://127.0.0.1:18080/`
- **Interactive API Docs (Swagger UI)**: `http://127.0.0.1:18080/docs`
- **Health Check**: `http://127.0.0.1:18080/health`

### Optional: Run Frontend Separately

`frontend/script.js` points `API_BASE` to `http://127.0.0.1:18080` when served from another origin, so you can also serve `frontend/` separately on port `3000`:

```powershell
python -m http.server 3000 --bind 127.0.0.1 -d frontend
```

Open `http://127.0.0.1:3000/` while the backend runs on port `18080`.

> **Note (Windows):** Port `18080` is used instead of `8000` to avoid Windows `winnat`/Hyper-V excluded TCP port ranges (`WinError 10013`).

## API Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Health check (`{"status": "healthy"}`) |
| `GET` | `/api/tasks` | List all tasks ordered by ID |
| `GET` | `/api/tasks/{id}` | Get a single task by ID |
| `POST` | `/api/tasks` | Create a new task |
| `PUT` | `/api/tasks/{id}` | Update a task's title, description, or completion status |
| `DELETE` | `/api/tasks/{id}` | Delete a task (`204 No Content`) |

### Example Request Body (`POST` / `PUT`)

```json
{
  "title": "Review backend API endpoints",
  "description": "Verify CRUD validation and error handling",
  "completed": false
}
```
