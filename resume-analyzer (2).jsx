import { useState, useRef } from "react";

const CATEGORIES = ["Impact", "Clarity", "ATS Score", "Skills Match", "Structure"];

const ScoreRing = ({ score, label, color, delay }) => {
  const r = 30;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  return (
    <div style={{ animationDelay: `${delay}ms` }} className="score-ring-wrapper">
      <svg width="76" height="76" viewBox="0 0 76 76">
        <circle cx="38" cy="38" r={r} fill="none" stroke="#e8ddd0" strokeWidth="5" />
        <circle
          cx="38" cy="38" r={r} fill="none"
          stroke={color} strokeWidth="5"
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="butt"
          style={{ transform: "rotate(-90deg)", transformOrigin: "center", transition: "stroke-dashoffset 1.4s cubic-bezier(0.4,0,0.2,1)" }}
        />
        <text x="38" y="43" textAnchor="middle" fill="#2c1810" fontSize="14" fontWeight="700" fontFamily="'Playfair Display', serif">
          {score}
        </text>
      </svg>
      <span className="ring-label">{label}</span>
    </div>
  );
};

const Tag = ({ text, type }) => {
  const colors = { strength: "#5c7a3e", weakness: "#8b3a2a", suggestion: "#7a5c1e" };
  const bgs = { strength: "#eef5e8", weakness: "#f5ebe8", suggestion: "#f5f0e8" };
  return (
    <span style={{ background: bgs[type], color: colors[type], border: `1px solid ${colors[type]}50` }} className="tag">
      {text}
    </span>
  );
};

export default function ResumeAnalyzer() {
  const [resumeText, setResumeText] = useState("");
  const [jobDesc, setJobDesc] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [step, setStep] = useState("input");
  const fileRef = useRef();

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const text = await file.text();
    setResumeText(text);
  };

  const analyze = async () => {
    if (!resumeText.trim()) { setError("Please paste your resume text or upload a file."); return; }
    setError("");
    setLoading(true);
    setStep("analyzing");

    const prompt = `You are an expert resume coach and ATS specialist. Analyze the resume below${jobDesc ? " against the provided job description" : ""} and return a JSON object ONLY (no markdown, no explanation, no backticks).

Resume:
"""
${resumeText}
"""
${jobDesc ? `\nJob Description:\n"""\n${jobDesc}\n"""` : ""}

Return this exact JSON structure:
{
  "overallScore": <0-100 integer>,
  "scores": {
    "Impact": <0-100>,
    "Clarity": <0-100>,
    "ATS Score": <0-100>,
    "Skills Match": <0-100>,
    "Structure": <0-100>
  },
  "summary": "<2-3 sentence honest overall assessment>",
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "weaknesses": ["<weakness 1>", "<weakness 2>", "<weakness 3>"],
  "suggestions": ["<actionable suggestion 1>", "<actionable suggestion 2>", "<actionable suggestion 3>", "<actionable suggestion 4>"],
  "missingKeywords": ["<keyword 1>", "<keyword 2>", "<keyword 3>"],
  "verdict": "<one punchy sentence verdict about this resume's chances>"
}`;

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{ role: "user", content: prompt }]
        })
      });
      const data = await response.json();
      const raw = data.content?.map(b => b.text || "").join("").trim();
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setResult(parsed);
      setStep("result");
    } catch (err) {
      setError("Analysis failed. Please try again.");
      setStep("input");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => { setResult(null); setStep("input"); setResumeText(""); setJobDesc(""); setError(""); };

  const scoreColor = (s) => s >= 80 ? "#5c7a3e" : s >= 60 ? "#b08020" : "#8b3a2a";
  const scoreLabel = (s) => s >= 80 ? "Excellent" : s >= 60 ? "Good" : "Needs Work";

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,700;0,900;1,500;1,700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Courier+Prime:wght@400;700&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #f2ece3; }

        .app {
          min-height: 100vh;
          background: #f2ece3;
          background-image:
            radial-gradient(ellipse at 20% 0%, #e8d5c0 0%, transparent 60%),
            radial-gradient(ellipse at 80% 100%, #dfd0be 0%, transparent 60%);
          color: #2c1810;
          font-family: 'Cormorant Garamond', serif;
          padding: 0 20px 80px;
        }
        .texture {
          position: fixed; inset: 0; pointer-events: none; z-index: 0; opacity: 0.5;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Cfilter id='paper'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='400' height='400' filter='url(%23paper)' opacity='0.08'/%3E%3C/svg%3E");
        }
        .container { max-width: 760px; margin: 0 auto; position: relative; z-index: 1; }

        .header { text-align: center; padding: 56px 0 44px; }
        .header-ornament {
          font-size: 11px; letter-spacing: 6px; color: #8b3a2a;
          text-transform: uppercase; margin-bottom: 18px;
          font-family: 'Courier Prime', monospace;
        }
        .header-title {
          font-family: 'Playfair Display', serif;
          font-size: clamp(2.4rem, 6vw, 4rem);
          font-weight: 900; line-height: 1.05; color: #2c1810;
        }
        .header-title em { font-style: italic; color: #8b3a2a; }
        .header-sub {
          margin-top: 16px; color: #7a5c4a; font-size: 17px;
          font-style: italic; font-family: 'Cormorant Garamond', serif;
        }
        .header-rule {
          display: flex; align-items: center; gap: 16px; margin-top: 28px;
        }
        .header-rule::before, .header-rule::after {
          content: ''; flex: 1; height: 1px; background: #c4a882;
        }
        .rule-diamond { width: 8px; height: 8px; background: #8b3a2a; transform: rotate(45deg); }

        .card {
          background: #faf6f0; border: 1px solid #d4c4b0; border-radius: 4px;
          padding: 30px 32px; margin-bottom: 18px; position: relative;
          box-shadow: 0 2px 12px rgba(44,24,16,0.07);
          animation: fadeUp 0.4s ease both;
        }
        .card::before {
          content: ''; position: absolute; inset: 5px;
          border: 1px solid #ede3d6; border-radius: 2px; pointer-events: none;
        }
        .card-label {
          font-family: 'Courier Prime', monospace; font-size: 10px;
          letter-spacing: 3px; color: #8b6a50; text-transform: uppercase;
          margin-bottom: 14px; display: flex; align-items: center; gap: 10px;
        }
        .card-label::after { content: ''; flex: 1; height: 1px; background: #e0d0bc; }

        textarea {
          width: 100%; background: #f5f0e8; border: 1px solid #d0c0a8; border-radius: 3px;
          color: #2c1810; font-family: 'Courier Prime', monospace;
          font-size: 13px; line-height: 1.7; padding: 16px; resize: vertical;
          outline: none; transition: border-color 0.2s, box-shadow 0.2s;
        }
        textarea:focus { border-color: #8b3a2a; box-shadow: 0 0 0 3px rgba(139,58,42,0.08); }
        textarea::placeholder { color: #b0a090; font-style: italic; }

        .upload-btn {
          display: inline-flex; align-items: center; gap: 8px;
          background: transparent; border: 1px dashed #b0a090; border-radius: 3px;
          color: #8b6a50; font-family: 'Courier Prime', monospace; font-size: 12px;
          padding: 8px 16px; cursor: pointer; margin-top: 12px; transition: all 0.2s;
        }
        .upload-btn:hover { border-color: #8b3a2a; color: #8b3a2a; background: #f5ebe8; }

        .analyze-btn {
          width: 100%; padding: 18px; margin-top: 6px;
          background: #2c1810; border: none; border-radius: 4px; color: #f2ece3;
          font-family: 'Playfair Display', serif; font-size: 18px; font-weight: 700;
          cursor: pointer; letter-spacing: 1px; transition: all 0.25s; position: relative;
        }
        .analyze-btn::before {
          content: ''; position: absolute; inset: 3px;
          border: 1px solid rgba(242,236,227,0.15); border-radius: 2px; pointer-events: none;
        }
        .analyze-btn:hover:not(:disabled) {
          background: #8b3a2a; transform: translateY(-1px);
          box-shadow: 0 8px 28px rgba(139,58,42,0.3);
        }
        .analyze-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        .error {
          color: #8b3a2a; font-size: 13px; margin-top: 12px;
          font-family: 'Courier Prime', monospace;
          padding: 10px 14px; background: #f5ebe8;
          border-left: 3px solid #8b3a2a; border-radius: 2px;
        }

        .analyzing-state { text-align: center; padding: 64px 20px; }
        .spin-wrap {
          width: 56px; height: 56px; margin: 0 auto 28px;
          border: 2px solid #d4c4b0; border-top-color: #8b3a2a;
          border-radius: 50%; animation: spin 1.4s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .analyzing-text { font-family: 'Playfair Display', serif; font-size: 24px; font-weight: 700; margin-bottom: 10px; }
        .analyzing-sub { color: #8b6a50; font-size: 16px; font-style: italic; }

        .overall-score-block {
          background: #2c1810; color: #f2ece3; border-radius: 4px;
          padding: 34px 36px; margin-bottom: 18px;
          display: flex; align-items: center; gap: 32px;
          box-shadow: 0 4px 24px rgba(44,24,16,0.22);
          position: relative; overflow: hidden;
          animation: fadeUp 0.4s ease both;
        }
        .overall-score-block::before {
          content: ''; position: absolute; inset: 5px;
          border: 1px solid rgba(242,236,227,0.12); border-radius: 2px; pointer-events: none;
        }
        .overall-score-block::after {
          content: ''; position: absolute; right: -50px; top: -50px;
          width: 220px; height: 220px; border-radius: 50%;
          background: radial-gradient(circle, rgba(139,58,42,0.25) 0%, transparent 70%);
        }
        .big-score {
          font-family: 'Playfair Display', serif; font-size: 72px; font-weight: 900;
          line-height: 1; min-width: 110px; position: relative; z-index: 1;
        }
        .score-grade { font-family: 'Courier Prime', monospace; font-size: 11px; letter-spacing: 2px; margin-top: 4px; }
        .verdict {
          font-family: 'Cormorant Garamond', serif; font-size: 17px;
          line-height: 1.55; color: #e8ddd0; font-style: italic; margin-bottom: 10px;
          position: relative; z-index: 1;
        }
        .summary-text { font-size: 15px; line-height: 1.7; color: #c4a882; position: relative; z-index: 1; }

        .scores-grid { display: flex; flex-wrap: wrap; gap: 24px; justify-content: center; padding: 16px 0 8px; }
        .score-ring-wrapper { display: flex; flex-direction: column; align-items: center; gap: 8px; }
        .ring-label { font-family: 'Courier Prime', monospace; font-size: 9px; color: #8b6a50; letter-spacing: 1.5px; text-transform: uppercase; }

        .list-title {
          font-family: 'Playfair Display', serif; font-size: 13px; font-weight: 700;
          letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 16px;
          display: flex; align-items: center; gap: 10px;
        }
        .list-title::after { content: ''; flex: 1; height: 1px; background: #e0d0bc; }
        .list-title.green { color: #5c7a3e; }
        .list-title.red { color: #8b3a2a; }
        .list-title.amber { color: #b08020; }
        .list-item {
          display: flex; align-items: flex-start; gap: 12px;
          padding: 11px 0; border-bottom: 1px solid #ede3d6;
          font-size: 16px; line-height: 1.5; color: #3c2818;
        }
        .list-item:last-child { border-bottom: none; }
        .item-num { font-family: 'Courier Prime', monospace; font-size: 10px; color: #b0a090; min-width: 20px; margin-top: 4px; }

        .tags-row { display: flex; flex-wrap: wrap; gap: 8px; }
        .tag { padding: 5px 14px; border-radius: 2px; font-family: 'Courier Prime', monospace; font-size: 11px; }

        .reset-btn {
          width: 100%; padding: 14px; background: transparent;
          border: 1px solid #c4a882; border-radius: 4px; color: #8b6a50;
          font-family: 'Cormorant Garamond', serif; font-size: 16px; font-style: italic;
          cursor: pointer; margin-top: 8px; transition: all 0.2s;
        }
        .reset-btn:hover { border-color: #2c1810; color: #2c1810; background: #ede3d6; }

        .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
        @media (max-width: 580px) { .two-col { grid-template-columns: 1fr; } .overall-score-block { flex-direction: column; } .card { padding: 22px 20px; } }
      `}</style>

      <div className="app">
        <div className="texture" />
        <div className="container">

          <header className="header">
            <div className="header-ornament">— Résumé Intelligence —</div>
            <h1 className="header-title">The <em>Art</em> of<br />the Résumé</h1>
            <p className="header-sub">Refined analysis for the modern professional</p>
            <div className="header-rule"><div className="rule-diamond" /></div>
          </header>

          {step === "input" && (
            <>
              <div className="card">
                <div className="card-label">Your Résumé</div>
                <textarea rows={10} value={resumeText} onChange={e => setResumeText(e.target.value)}
                  placeholder="Paste the full text of your résumé here…" />
                <button className="upload-btn" onClick={() => fileRef.current.click()}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  Upload .txt or .md
                </button>
                <input ref={fileRef} type="file" accept=".txt,.md,.text" style={{ display: "none" }} onChange={handleFile} />
              </div>

              <div className="card">
                <div className="card-label">Job Description — Optional</div>
                <textarea rows={5} value={jobDesc} onChange={e => setJobDesc(e.target.value)}
                  placeholder="Paste the job posting for targeted keyword & skills analysis…" />
              </div>

              {error && <div className="error">✦ {error}</div>}
              <button className="analyze-btn" onClick={analyze} disabled={loading}>Analyse My Résumé  ✦</button>
            </>
          )}

          {step === "analyzing" && (
            <div className="card analyzing-state">
              <div className="spin-wrap" />
              <div className="analyzing-text">Reviewing your résumé…</div>
              <div className="analyzing-sub">Weighing impact, clarity &amp; market alignment</div>
            </div>
          )}

          {step === "result" && result && (
            <>
              <div className="overall-score-block">
                <div>
                  <div style={{ fontFamily: "'Courier Prime', monospace", fontSize: 10, letterSpacing: 3, color: "#c4a882", marginBottom: 4 }}>OVERALL</div>
                  <div className="big-score" style={{ color: result.overallScore >= 80 ? "#a8d080" : result.overallScore >= 60 ? "#f0c84a" : "#f08a70" }}>
                    {result.overallScore}
                  </div>
                  <div className="score-grade" style={{ color: result.overallScore >= 80 ? "#a8d080" : result.overallScore >= 60 ? "#f0c84a" : "#f08a70" }}>
                    {scoreLabel(result.overallScore)}
                  </div>
                </div>
                <div>
                  <div className="verdict">"{result.verdict}"</div>
                  <div className="summary-text">{result.summary}</div>
                </div>
              </div>

              <div className="card" style={{ animationDelay: "80ms" }}>
                <div className="card-label">Category Breakdown</div>
                <div className="scores-grid">
                  {CATEGORIES.map((cat, i) => (
                    <ScoreRing key={cat} score={result.scores?.[cat] ?? 0} label={cat} color={scoreColor(result.scores?.[cat] ?? 0)} delay={i * 120} />
                  ))}
                </div>
              </div>

              <div className="two-col">
                <div className="card" style={{ animationDelay: "140ms" }}>
                  <div className="list-title green">✦ Strengths</div>
                  {result.strengths?.map((s, i) => (
                    <div key={i} className="list-item"><span className="item-num">0{i+1}</span>{s}</div>
                  ))}
                </div>
                <div className="card" style={{ animationDelay: "180ms" }}>
                  <div className="list-title red">✦ Weaknesses</div>
                  {result.weaknesses?.map((w, i) => (
                    <div key={i} className="list-item"><span className="item-num">0{i+1}</span>{w}</div>
                  ))}
                </div>
              </div>

              <div className="card" style={{ animationDelay: "220ms" }}>
                <div className="list-title amber">✦ Action Items</div>
                {result.suggestions?.map((s, i) => (
                  <div key={i} className="list-item"><span className="item-num">0{i+1}</span>{s}</div>
                ))}
              </div>

              {result.missingKeywords?.length > 0 && (
                <div className="card" style={{ animationDelay: "260ms" }}>
                  <div className="card-label">Missing Keywords</div>
                  <div className="tags-row">
                    {result.missingKeywords.map((k, i) => <Tag key={i} text={k} type="weakness" />)}
                  </div>
                </div>
              )}

              <button className="reset-btn" onClick={reset}>← Analyse Another Résumé</button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
