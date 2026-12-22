from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from analyze import fetch_commit_diff, analyze_commit
from database import init_db, get_commit, save_commit, get_all_commits

# Initialize the SQLite table on startup
init_db()

app = FastAPI(title="CodePulse API")

# Allow a React frontend (later) to talk to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class AnalyzeRequest(BaseModel):
    owner: str
    repo: str
    ref: str = "master"

@app.get("/")
def health_check():
    return {"status": "CodePulse API is running"}

@app.get("/commits")
def list_commits():
    return get_all_commits()

@app.post("/analyze")
def analyze_and_save(req: AnalyzeRequest):
    try:
        commit = fetch_commit_diff(req.owner, req.repo, req.ref)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"GitHub fetch failed: {e}")

    # Check SQLite first so we don't waste Gemini API calls
    existing = get_commit(commit["sha"])
    if existing:
        return {"source": "cache", "data": existing}

    if not commit["cleaned_diff"]:
        raise HTTPException(status_code=400, detail="No meaningful code changes found in this commit.")

    try:
        result = analyze_commit(commit)
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Gemini analysis failed: {e}")

    record = {
        "sha": commit["sha"],
        "repo": f"{req.owner}/{req.repo}",
        "author": commit["author"],
        "message": commit["message"],
        "raw_lines_changed": commit["raw_lines_changed"],
        **result.model_dump(),
    }
    save_commit(record)
    return {"source": "gemini", "data": record}