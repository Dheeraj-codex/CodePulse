# CodePulse

> **Semantic commit intelligence for modern engineering teams.**

CodePulse goes beyond raw line counts, contribution squares, and commit inflation. It fetches commits from GitHub, evaluates their real engineering impact using the **Google Gemini API**, caches results locally in **SQLite**, and presents them in a dark-obsidian **React + Vite** dashboard.

---

## Features
- **Semantic Impact Scoring (1–10):** Distinguishes meaningful logic, API, and architecture changes from routine documentation edits or version bumps.
- **SQLite Caching:** Avoids redundant Gemini API calls by caching analyzed commits locally in `codepulse.db`.
- **FastAPI Backend:** Clean REST API (`POST /analyze`, `GET /commits`) with interactive Swagger documentation at `/docs`.
- **Luxury Dark UI:** Built with React + Vite featuring color-coded impact meter bars, category stickers, and high-contrast editorial typography (`Syne`, `Cormorant Garamond`, `Plus Jakarta Sans`, `JetBrains Mono`).

## Tech Stack
- **Backend:** Python, FastAPI, Uvicorn, SQLite, Pydantic, Requests, `python-dotenv`, Google GenAI SDK (`google-genai`)
- **Frontend:** React, Vite, CSS

## Project Structure
```text
CodePulse/
├── analyze.py       # GitHub commit fetching & Gemini semantic analysis
├── database.py      # SQLite schema & local caching helpers
├── main.py          # FastAPI server & REST endpoints
├── frontend/        # React + Vite dashboard UI
└── .gitignore       # Blocks .env, venv/, codepulse.db, and node_modules/