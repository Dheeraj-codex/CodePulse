import { useEffect, useState } from "react";
import "./App.css";

const API_BASE = "http://127.0.0.1:8000";

function getScoreClass(score) {
  if (score >= 7) return "score-badge score-high";
  if (score >= 4) return "score-badge score-mid";
  return "score-badge score-low";
}

function getFillClass(score) {
  if (score >= 7) return "impact-fill fill-high";
  if (score >= 4) return "impact-fill fill-mid";
  return "impact-fill fill-low";
}

function getCategorySticker(category = "") {
  const c = category.toLowerCase();
  if (c.includes("feat")) return "✨";
  if (c.includes("fix") || c.includes("bug")) return "🛠️";
  if (c.includes("doc")) return "📘";
  if (c.includes("refactor")) return "♻️";
  if (c.includes("perf")) return "⚡";
  if (c.includes("test")) return "🧪";
  return "🧩";
}

function CodePulseLogo() {
  return (
    <svg
      className="brand-logo"
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="CodePulse Logo"
    >
      <defs>
        <linearGradient id="cp-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="50%" stopColor="#0f0f17" />
          <stop offset="100%" stopColor="#2e1065" />
        </linearGradient>
        <linearGradient id="cp-pulse" x1="12" y1="32" x2="52" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="50%" stopColor="#e879f9" />
          <stop offset="100%" stopColor="#34d399" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#cp-bg)" />
      <rect x="1.5" y="1.5" width="61" height="61" rx="14.5" stroke="url(#cp-pulse)" strokeOpacity="0.45" strokeWidth="1.5" />
      <path d="M19 22L11 32L19 42" stroke="#c7d2fe" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M45 22L53 32L45 42" stroke="#c7d2fe" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M19 32H24.5L28 21L34.5 43L38.5 28L41.5 32H45"
        stroke="url(#cp-pulse)"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function App() {
  const [owner, setOwner] = useState("tiangolo");
  const [repo, setRepo] = useState("fastapi");
  const [ref, setRef] = useState("master");
  const [commits, setCommits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function loadCommits() {
    try {
      const res = await fetch(`${API_BASE}/commits`);
      if (!res.ok) throw new Error("Failed to fetch commits");
      const data = await res.json();
      setCommits(data);
    } catch {
      setError("Could not reach backend at http://127.0.0.1:8000. Is uvicorn running?");
    }
  }

  useEffect(() => {
    loadCommits();
  }, []);

  async function handleAnalyze(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setStatus("");

    try {
      const res = await fetch(`${API_BASE}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner, repo, ref }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.detail || "Analysis failed");
      }

      setStatus(
        payload.source === "cache"
          ? `⚡ Loaded from SQLite cache · ${payload.data.sha}`
          : `✨ Analyzed with Gemini & saved · ${payload.data.sha}`
      );
      await loadCommits();
    } catch (err) {
      setError(`⚠️ ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  const avgScore = commits.length
    ? (commits.reduce((sum, c) => sum + c.semantic_score, 0) / commits.length).toFixed(1)
    : "—";
  const uniqueRepos = new Set(commits.map((c) => c.repo)).size;

  return (
    <div className="app-container">
      <header className="header">
        <div className="brand-lockup">
          <CodePulseLogo />
          <div className="brand-text">
            <h1>CodePulse</h1>
            <p className="tagline">Semantic commit intelligence crafted for modern engineering teams</p>
          </div>
        </div>
        <div className="live-badge">
          <span className="pulse-dot" />
          API Live
        </div>
      </header>

      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-header">
            <span className="stat-label">Analyzed Commits</span>
            <span className="stat-sticker">📊</span>
          </div>
          <div className="stat-value">{commits.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header">
            <span className="stat-label">Avg Semantic Score</span>
            <span className="stat-sticker">🎯</span>
          </div>
          <div className="stat-value">
            {avgScore}
            {commits.length ? <span className="stat-unit">/ 10</span> : ""}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-header">
            <span className="stat-label">Tracked Repos</span>
            <span className="stat-sticker">🗂️</span>
          </div>
          <div className="stat-value">{uniqueRepos}</div>
        </div>
      </section>

      <section className="search-card">
        <form onSubmit={handleAnalyze} className="search-form">
          <div className="input-group">
            <label>👤 Owner</label>
            <input
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="tiangolo"
              required
            />
          </div>
          <div className="input-group">
            <label>📦 Repository</label>
            <input
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              placeholder="fastapi"
              required
            />
          </div>
          <div className="input-group">
            <label>🌿 Branch / SHA</label>
            <input
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              placeholder="master"
              required
            />
          </div>
          <button type="submit" disabled={loading} className="analyze-btn">
            {loading ? "⏳ Analyzing..." : "⚡ Analyze Commit"}
          </button>
        </form>

        {status && <div className="alert alert-success">{status}</div>}
        {error && <div className="alert alert-error">{error}</div>}
      </section>

      <div className="section-title">
        <span>Recent Analyses</span>
        <span className="section-count">{commits.length} saved</span>
      </div>

      {commits.length === 0 ? (
        <div className="empty-state">
          ✨ No commits analyzed yet — enter a repository above to reveal semantic insights.
        </div>
      ) : (
        <div className="commits-list">
          {commits.map((c) => (
            <article key={c.sha} className="commit-card">
              <div className="commit-top">
                <div className="repo-meta">
                  <span className="repo-name">📁 {c.repo}</span>
                  <span className="sha-pill">#{c.sha}</span>
                </div>
                <div className="badges">
                  <span className="category-badge">
                    {getCategorySticker(c.category)} {c.category}
                  </span>
                  <span className={getScoreClass(c.semantic_score)}>
                    {c.semantic_score}/10
                  </span>
                </div>
              </div>

              <div className="impact-track">
                <div
                  className={getFillClass(c.semantic_score)}
                  style={{ width: `${Math.min(100, Math.max(8, c.semantic_score * 10))}%` }}
                />
              </div>

              <h3 className="commit-message">{c.message}</h3>

              <div className="commit-details">
                <div className="detail-row">
                  <span className="detail-label">Summary</span>
                  {c.summary}
                </div>
                <div className="detail-row">
                  <span className="detail-label">Reasoning</span>
                  {c.reasoning}
                </div>
              </div>

              <div className="commit-footer">
                <span>✍️ {c.author}</span>
                <span>± {c.raw_lines_changed} lines changed</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;