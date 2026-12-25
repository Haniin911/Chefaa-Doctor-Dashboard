import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { useGetAIBriefQuery } from "../store/api";

// ─────────────────────────────────────────────
// CSS
// ─────────────────────────────────────────────
const BRIEF_CSS = `
  .ab-root { max-width: 720px; margin: 0 auto; }

  /* ── HEADER ── */
  .ab-header { margin-bottom: 22px; }
  .ab-header__top {
    display: flex; align-items: center; gap: 12px; margin-bottom: 4px;
  }
  .ab-header__icon {
    width: 38px; height: 38px; border-radius: 10px;
    background: linear-gradient(135deg, #7c3aed, #4f46e5);
    display: flex; align-items: center; justify-content: center;
    font-size: 1.1rem; flex-shrink: 0;
    box-shadow: 0 2px 8px rgba(124,58,237,.3);
  }
  .ab-header h1  { font-size: 1.25rem; font-weight: 700; }
  .ab-header p   { font-size: .8rem; color: #64748b; margin-top: 1px; padding-left: 50px; }

  /* ── GENERATE BTN ── */
  .ab-generate-btn {
    display: inline-flex; align-items: center; gap: 7px;
    padding: 9px 18px; border-radius: 9px;
    background: linear-gradient(135deg, #7c3aed, #4f46e5);
    color: #fff; border: none; font-size: .84rem; font-weight: 600;
    cursor: pointer; font-family: inherit;
    transition: opacity .15s, transform .12s;
    box-shadow: 0 2px 10px rgba(124,58,237,.3);
  }
  .ab-generate-btn:hover:not(:disabled) { opacity: .9; transform: translateY(-1px); }
  .ab-generate-btn:disabled { opacity: .5; cursor: not-allowed; transform: none; }

  .ab-regen-btn {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 7px 14px; border-radius: 9px;
    background: transparent; color: #7c3aed;
    border: 1.5px solid #c4b5fd; font-size: .78rem; font-weight: 600;
    cursor: pointer; font-family: inherit;
    transition: background .15s, transform .12s;
  }
  .ab-regen-btn:hover:not(:disabled) { background: #f5f3ff; transform: translateY(-1px); }
  .ab-regen-btn:disabled { opacity: .5; cursor: not-allowed; transform: none; }

  /* ── META ROW ── */
  .ab-meta {
    display: flex; align-items: center; gap: 8px;
    font-size: .72rem; color: #94a3b8;
    margin-bottom: 16px; flex-wrap: wrap;
  }
  .ab-meta__dot { width: 3px; height: 3px; border-radius: 50%; background: #cbd5e1; }

  /* ── BRIEF CARD ── */
  .ab-card {
    background: #fff; border: 1px solid #e4eaf3;
    border-radius: 14px; overflow: hidden;
    box-shadow: 0 1px 4px rgba(0,0,0,.06);
  }
  .ab-card__bar {
    height: 3px;
    background: linear-gradient(90deg, #7c3aed, #4f46e5, #818cf8);
  }
  .ab-card__body { padding: 22px 24px; }

  /* ── BRIEF TEXT — section blocks ── */
  .ab-brief-text {
    font-size: .88rem; color: #1e293b; line-height: 1.8;
    white-space: pre-wrap; word-break: break-word;
  }

  /* Section headings (lines starting with emoji) */
  .ab-section-block { margin-bottom: 14px; }
  .ab-section-block:last-child { margin-bottom: 0; }

  .ab-section-title {
    display: flex; align-items: center; gap: 8px;
    font-size: .8rem; font-weight: 700; color: #475569;
    text-transform: uppercase; letter-spacing: .06em;
    margin-bottom: 5px; padding-bottom: 5px;
    border-bottom: 1px solid #f1f5f9;
  }

  .ab-section-body {
    font-size: .85rem; color: #374151; line-height: 1.75;
    padding-left: 4px;
  }
  .ab-section-body strong { font-weight: 700; color: #1e293b; }

  /* ── EMPTY / LOADING STATE ── */
  .ab-empty {
    display: flex; flex-direction: column; align-items: center;
    justify-content: center; text-align: center;
    padding: 52px 24px; gap: 10px;
  }
  .ab-empty__icon {
    width: 60px; height: 60px; border-radius: 16px;
    background: linear-gradient(135deg, #f5f3ff, #ede9fe);
    border: 1px solid #ddd6fe;
    display: flex; align-items: center; justify-content: center;
    font-size: 1.6rem; margin-bottom: 4px;
  }
  .ab-empty h3   { font-size: .95rem; font-weight: 700; color: #1e293b; }
  .ab-empty p    { font-size: .78rem; color: #94a3b8; max-width: 260px; line-height: 1.5; }

  /* ── SKELETON ── */
  .ab-skel {
    background: linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%);
    background-size: 200% 100%;
    animation: ab-shimmer 1.4s infinite;
    border-radius: 6px;
  }
  @keyframes ab-shimmer {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
  .ab-skeleton-block { display: flex; flex-direction: column; gap: 8px; padding: 22px 24px; }

  /* ── ACTION ROW ── */
  .ab-action-row {
    display: flex; align-items: center; justify-content: space-between;
    padding: 14px 20px;
    border-top: 1px solid #f1f5f9;
    flex-wrap: wrap; gap: 8px;
  }
  .ab-copy-btn {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 6px 12px; border-radius: 8px;
    border: 1px solid #e4eaf3; background: #fafbfd;
    font-size: .75rem; font-weight: 600; color: #64748b;
    cursor: pointer; font-family: inherit; transition: all .15s;
  }
  .ab-copy-btn:hover { border-color: #c4b5fd; color: #7c3aed; background: #f5f3ff; }
  .ab-copy-btn--success { border-color: #86efac; color: #16a34a; background: #f0fdf4; }

  /* ── DATE BADGE ── */
  .ab-date-badge {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 5px 12px; border-radius: 20px;
    background: #f0f4fa; border: 1px solid #e4eaf3;
    font-size: .72rem; font-weight: 600; color: #475569;
    margin-bottom: 18px;
  }

  /* ── ERROR STATE ── */
  .ab-error {
    display: flex; align-items: flex-start; gap: 10px;
    padding: 14px 16px; border-radius: 10px;
    background: #fef2f2; border: 1px solid #fca5a5;
    color: #991b1b; font-size: .82rem; margin-top: 12px;
  }

  /* ── RESPONSIVE ── */
  @media (max-width: 600px) {
    .ab-card__body { padding: 16px; }
    .ab-action-row { flex-direction: column; align-items: flex-start; }
  }
`;

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

const EMOJI_RE = /^(\p{Emoji_Presentation}|\p{Emoji}\uFE0F|\u26A0\uFE0F|⭐|📅|📊|🏥|💰|⚠️|🌟)/u;

function parseBriefIntoSections(text) {
  if (!text) return [];
  const lines = text.split("\n");
  const sections = [];
  let current = null;

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (EMOJI_RE.test(line.trim())) {
      if (current) sections.push(current);
      current = { title: line.trim(), lines: [] };
    } else {
      if (!current) current = { title: null, lines: [] };
      current.lines.push(line);
    }
  }
  if (current) sections.push(current);
  return sections;
}

function renderLine(line, i) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
    part.startsWith("**") && part.endsWith("**")
      ? <strong key={j}>{part.slice(2, -2)}</strong>
      : part
  );
  return <span key={i}>{parts}<br /></span>;
}

function BriefContent({ text }) {
  const sections = parseBriefIntoSections(text);

  if (!sections.length) {
    return <p className="ab-brief-text">{text}</p>;
  }

  return (
    <div>
      {sections.map((sec, i) => (
        <div key={i} className="ab-section-block">
          {sec.title && (
            <div className="ab-section-title">{sec.title}</div>
          )}
          <div className="ab-section-body">
            {sec.lines
              .filter((l) => l.trim() !== "")
              .map((line, j) => renderLine(line, j))}
          </div>
        </div>
      ))}
    </div>
  );
}

function SkeletonBrief() {
  return (
    <div className="ab-skeleton-block">
      {[
        [40, 90], [100, 70, 85, 60], [40, 95, 75], [40, 80, 65, 55], [40, 50],
      ].map((group, gi) => (
        <div key={gi} style={{ marginBottom: 14 }}>
          {group.map((w, li) => (
            <div
              key={li}
              className="ab-skel"
              style={{
                width: `${w}%`,
                height: li === 0 ? 13 : 11,
                marginBottom: 7,
                opacity: li === 0 ? 1 : 0.6,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// ICONS
// ─────────────────────────────────────────────
function RefreshIcon({ spin }) {
  return (
    <svg
      width="14" height="14" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
      style={spin ? { animation: "ab-spin .8s linear infinite" } : {}}
    >
      <style>{`@keyframes ab-spin { to { transform: rotate(360deg); } }`}</style>
      <polyline points="23 4 23 10 17 10" />
      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
    </svg>
  );
}
function CopyIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function SparkIcon() {
  return <span style={{ fontSize: "1rem" }}>✦</span>;
}

// ─────────────────────────────────────────────
// DAILY BRIEF PAGE
// ─────────────────────────────────────────────
export default function AIBriefPage() {
  const { user } = useSelector((s) => s.auth);
  const [copied, setCopied] = useState(false);

  // ✅ Fixed to English only — Arabic option removed
  const [hasStarted, setHasStarted] = useState(false);
  const {
    data,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetAIBriefQuery("en", { skip: !hasStarted });

  const brief    = data?.brief || null;
  const genAt    = data?.generatedAt ? new Date(data.generatedAt) : null;
  const errorMsg = isError
    ? error?.data?.message || error?.error || "Failed to generate brief."
    : null;

  const handleGenerate    = () => setHasStarted(true);
  const handleRegenerate  = () => {
    if (!hasStarted) { setHasStarted(true); return; }
    refetch();
  };

  const handleCopy = () => {
    if (!brief) return;
    navigator.clipboard.writeText(brief).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const todayLabel = new Date().toLocaleDateString("en-EG", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });

  const genAtLabel = genAt
    ? genAt.toLocaleTimeString("en-EG", { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <>
      <style>{BRIEF_CSS}</style>
      <div className="ab-root">

        {/* ── PAGE HEADER ── */}
        <div className="ab-header">
          <div className="ab-header__top">
            <div className="ab-header__icon">📋</div>
            <div>
              <h1>Daily Brief</h1>
            </div>
          </div>
          <p>Your AI-generated summary for today, based on live clinic data.</p>
        </div>

        {/* ── DATE BADGE ── */}
        <div className="ab-date-badge">
          📅 {todayLabel}
        </div>

        {/* ── ERROR ── */}
        {errorMsg && (
          <div className="ab-error">
            ⚠️ {errorMsg}
            <button
              onClick={handleRegenerate}
              style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: "#991b1b", fontWeight: 700, fontFamily: "inherit" }}
            >
              Retry
            </button>
          </div>
        )}

        {/* ── MAIN CARD ── */}
        <div className="ab-card">
          <div className="ab-card__bar" />

          {/* Loading skeleton */}
          {isFetching && <SkeletonBrief />}

          {/* Empty — not yet fetched */}
          {!isFetching && !brief && !errorMsg && (
            <div className="ab-empty">
              <div className="ab-empty__icon">📋</div>
              <h3>Ready to brief you</h3>
              <p>Generate your personalized daily summary with one tap.</p>
              <button
                className="ab-generate-btn"
                style={{ marginTop: 8 }}
                onClick={handleGenerate}
              >
                <SparkIcon /> Generate Brief
              </button>
            </div>
          )}

          {/* Brief content */}
          {!isFetching && brief && (
            <>
              <div className="ab-card__body" style={{ paddingBottom: 0 }}>
                <div className="ab-meta">
                  <span>Generated at {genAtLabel}</span>
                  <div className="ab-meta__dot" />
                  <span>Dr. {user?.name || "Doctor"}</span>
                </div>
              </div>

              <div className="ab-card__body" style={{ paddingTop: 0 }}>
                <BriefContent text={brief} />
              </div>

              <div className="ab-action-row">
                <button
                  className={`ab-copy-btn${copied ? " ab-copy-btn--success" : ""}`}
                  onClick={handleCopy}
                >
                  {copied ? <><CheckIcon /> Copied!</> : <><CopyIcon /> Copy text</>}
                </button>

                <button
                  className="ab-regen-btn"
                  onClick={handleRegenerate}
                  disabled={isFetching}
                >
                  <RefreshIcon spin={isFetching} />
                  Regenerate
                </button>
              </div>
            </>
          )}
        </div>

      </div>
    </>
  );
}