import os
import requests
from dotenv import load_dotenv
from pydantic import BaseModel, Field
from google import genai
from google.genai import types

# 1. Load your GEMINI_API_KEY from .env
load_dotenv()
client = genai.Client()

# 2. Define the exact JSON shape Gemini must return
class CommitAnalysis(BaseModel):
    semantic_score: int = Field(description="Logical effort score from 1 (trivial) to 10 (complex core logic)")
    category: str = Field(description="One of: core_logic, bug_fix, feature, refactor, ui, docs, boilerplate")
    summary: str = Field(description="One clear sentence explaining what this commit actually accomplished")
    reasoning: str = Field(description="Short explanation of why this score was given")

# 3. Files that inflate line counts unfairly
IGNORED_FILES = ("package-lock.json", "yarn.lock", "pnpm-lock.yaml", ".png", ".jpg", ".svg", ".pdf")

def fetch_commit_diff(owner: str, repo: str, ref: str = "main") -> dict:
    url = f"https://api.github.com/repos/{owner}/{repo}/commits/{ref}"
    response = requests.get(url, headers={"Accept": "application/vnd.github.v3+json"})
    response.raise_for_status()
    data = response.json()

    cleaned_patches = []
    total_lines = 0

    for f in data.get("files", []):
        filename = f.get("filename", "")
        patch = f.get("patch", "")
        total_lines += f.get("changes", 0)

        if filename.endswith(IGNORED_FILES) or not patch:
            continue

        meaningful_lines = [
            line for line in patch.splitlines()
            if line.strip() not in ("+", "-", "")
        ]
        cleaned_patches.append(f"File: {filename}\n" + "\n".join(meaningful_lines))

    return {
        "sha": data["sha"][:7],
        "author": data["commit"]["author"]["name"],
        "message": data["commit"]["message"].splitlines()[0],
        "raw_lines_changed": total_lines,
        "cleaned_diff": "\n\n".join(cleaned_patches)[:15000]
    }

def analyze_commit(commit_data: dict) -> CommitAnalysis:
    prompt = f"""
You are a senior software engineer evaluating the TRUE logical effort of a Git commit.
Ignore raw line count—judge actual problem-solving, architecture, bug-fixing, or algorithmic impact.

Commit Message: {commit_data['message']}
Raw Lines Changed: {commit_data['raw_lines_changed']}

Cleaned Diff:
{commit_data['cleaned_diff']}
"""
    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=CommitAnalysis,
        ),
    )
    return CommitAnalysis.model_validate_json(response.text)

if __name__ == "__main__":
    OWNER = "tiangolo"
    REPO = "fastapi"
    REF = "master"

    print(f"Fetching latest commit from {OWNER}/{REPO}...")
    commit = fetch_commit_diff(OWNER, REPO, REF)

    if not commit["cleaned_diff"]:
        print("No meaningful code changes found in this commit.")
    else:
        print(f"Analyzing commit {commit['sha']} by {commit['author']}...")
        result = analyze_commit(commit)
        print("\n--- CODEPULSE RESULT ---")
        print(f"Commit: {commit['sha']} | Message: {commit['message']}")
        print(f"Raw Lines Changed: {commit['raw_lines_changed']}")
        print(result.model_dump_json(indent=2))