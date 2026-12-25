import { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import Chart from "chart.js/auto";
import { useGetAIFinancialsQuery } from "../store/api";

// ─────────────────────────────────────────────
// CSS
// ─────────────────────────────────────────────
const FIN_CSS = `
  .af-root { max-width: 900px; margin: 0 auto; }

  /* ── HEADER ── */
  .af-header { margin-bottom: 22px; }
  .af-header__top {
    display: flex; align-items: center; gap: 12px; margin-bottom: 4px;
  }
  .af-header__icon {
    width: 38px; height: 38px; border-radius: 10px;
    background: linear-gradient(135deg, #7c3aed, #4f46e5);
    display: flex; align-items: center; justify-content: center;
    font-size: 1.1rem; flex-shrink: 0;
    box-shadow: 0 2px 8px rgba(124,58,237,.3);
  }
  .af-header h1 { font-size: 1.25rem; font-weight: 700; }
  .af-header p  { font-size: .8rem; color: #64748b; margin-top: 1px; padding-left: 50px; }

  /* ── STAT GRID ── */
  .af-stat-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px; margin-bottom: 20px;
  }
  .af-stat-card {
    background: #fff; border: 1px solid #e4eaf3;
    border-radius: 12px; padding: 14px 16px;
    box-shadow: 0 1px 4px rgba(0,0,0,.06);
  }
  .af-stat-card__label {
    font-size: .68rem; font-weight: 600; color: #94a3b8;
    text-transform: uppercase; letter-spacing: .06em; margin-bottom: 6px;
  }
  .af-stat-card__val {
    font-size: 1.3rem; font-weight: 700; line-height: 1; margin-bottom: 3px;
  }
  .af-stat-card__sub { font-size: .7rem; color: #64748b; }
  .af-stat-card__bar {
    height: 3px; border-radius: 2px; margin-top: 10px;
  }

  /* ── SECTION ── */
  .af-section { margin-bottom: 20px; }
  .af-section-head {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 12px;
  }
  .af-section-head h2 { font-size: .95rem; font-weight: 700; }

  /* ── CARDS ── */
  .af-card {
    background: #fff; border: 1px solid #e4eaf3;
    border-radius: 12px; overflow: hidden;
    box-shadow: 0 1px 4px rgba(0,0,0,.06);
  }
  .af-card__bar {
    height: 3px;
    background: linear-gradient(90deg, #7c3aed, #4f46e5, #818cf8);
  }
  .af-card__body { padding: 18px 20px; }

  /* ── TWO COL ── */
  .af-two-col {
    display: grid; grid-template-columns: 1fr 1fr; gap: 16px;
    margin-bottom: 20px;
  }

  /* ── PROFIT/LOSS BANNER ── */
  .af-pl-banner {
    display: flex; align-items: center; gap: 14px;
    padding: 16px 20px; border-radius: 12px; border: 1px solid;
    margin-bottom: 20px;
  }
  .af-pl-banner__icon {
    width: 44px; height: 44px; border-radius: 12px;
    display: flex; align-items: center; justify-content: center;
    font-size: 1.3rem; flex-shrink: 0;
  }
  .af-pl-banner__label {
    font-size: .68rem; font-weight: 700; text-transform: uppercase;
    letter-spacing: .07em; margin-bottom: 2px; opacity: .7;
  }
  .af-pl-banner__val { font-size: 1.2rem; font-weight: 800; }
  .af-pl-banner__note { font-size: .75rem; opacity: .75; margin-top: 2px; }

  /* ── CLINIC TABLE ── */
  .af-clinic-row {
    display: flex; align-items: center; gap: 12px;
    padding: 11px 0; border-bottom: 1px solid #f1f5f9;
  }
  .af-clinic-row:last-child { border-bottom: none; padding-bottom: 0; }
  .af-clinic-row:first-child { padding-top: 0; }
  .af-clinic-dot {
    width: 8px; height: 8px; border-radius: 50%;
    flex-shrink: 0; background: #7c3aed;
  }
  .af-clinic-name { font-size: .83rem; font-weight: 600; flex: 1; min-width: 0; }
  .af-clinic-stats { display: flex; gap: 10px; }
  .af-clinic-stat { text-align: center; }
  .af-clinic-stat__val { font-size: .82rem; font-weight: 700; }
  .af-clinic-stat__label { font-size: .62rem; color: #94a3b8; }
  .af-clinic-rev {
    font-size: .82rem; font-weight: 700; color: #1a56a0;
    text-align: right; flex-shrink: 0;
  }
  .af-clinic-share {
    font-size: .68rem; color: #94a3b8; text-align: right;
  }

  /* ── PROGRESS BAR ── */
  .af-progress-wrap { margin-top: 5px; }
  .af-progress-bg {
    height: 4px; background: #f1f5f9; border-radius: 4px; overflow: hidden;
  }
  .af-progress-fill {
    height: 100%; border-radius: 4px;
    transition: width .6s ease;
  }

  /* ── CHART CARD ── */
  .af-chart-wrap { position: relative; height: 180px; }

  /* ── RISK FLAGS ── */
  .af-flags { display: flex; flex-direction: column; gap: 7px; }
  .af-flag {
    display: flex; align-items: flex-start; gap: 9px;
    padding: 10px 12px; border-radius: 9px;
    border: 1px solid #fde68a; background: #fffbeb;
    font-size: .8rem; color: #92400e;
  }
  .af-flag--ok {
    border-color: #86efac; background: #f0fdf4; color: #166534;
  }

  /* ── RECOMMENDATIONS ── */
  .af-recs { display: flex; flex-direction: column; gap: 8px; }
  .af-rec {
    display: flex; align-items: flex-start; gap: 10px;
    padding: 11px 14px; border-radius: 10px;
    background: #faf5ff; border: 1px solid #ede9fe;
  }
  .af-rec__num {
    width: 22px; height: 22px; border-radius: 50%;
    background: linear-gradient(135deg, #7c3aed, #4f46e5);
    color: #fff; font-size: .65rem; font-weight: 700;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0; margin-top: 1px;
  }
  .af-rec__text { font-size: .82rem; color: #374151; line-height: 1.5; }

  /* ── NARRATIVE ── */
  .af-narrative {
    padding: 16px 20px;
    background: linear-gradient(135deg, #faf5ff, #ede9fe);
    border: 1px solid #ddd6fe; border-radius: 12px;
    font-size: .85rem; color: #4c1d95; line-height: 1.75;
    margin-bottom: 20px;
    display: flex; gap: 12px; align-items: flex-start;
  }
  .af-narrative__icon { font-size: 1.1rem; flex-shrink: 0; margin-top: 1px; }

  /* ── PREDICTION CARD ── */
  .af-prediction {
    display: flex; align-items: center; gap: 14px;
    padding: 16px 20px; border-radius: 12px;
    background: #fff; border: 1px solid #e4eaf3;
    box-shadow: 0 1px 4px rgba(0,0,0,.06);
    margin-bottom: 20px;
  }
  .af-prediction__icon {
    width: 44px; height: 44px; border-radius: 12px;
    background: linear-gradient(135deg, #eff6ff, #dbeafe);
    border: 1px solid #bfdbfe;
    display: flex; align-items: center; justify-content: center;
    font-size: 1.2rem; flex-shrink: 0;
  }
  .af-prediction__label {
    font-size: .7rem; font-weight: 700; color: #94a3b8;
    text-transform: uppercase; letter-spacing: .06em; margin-bottom: 3px;
  }
  .af-prediction__val { font-size: 1.15rem; font-weight: 800; color: #1a56a0; }
  .af-prediction__sub { font-size: .72rem; color: #64748b; margin-top: 2px; }
  .af-confidence {
    margin-left: auto; padding: 4px 10px; border-radius: 20px;
    font-size: .68rem; font-weight: 700; flex-shrink: 0;
  }
  .af-confidence--high   { background: #f0fdf4; color: #16a34a; border: 1px solid #86efac; }
  .af-confidence--medium { background: #fffbeb; color: #d97706; border: 1px solid #fde68a; }
  .af-confidence--low    { background: #fef2f2; color: #dc2626; border: 1px solid #fca5a5; }

  /* ── TRENDS ROW ── */
  .af-trends-grid {
    display: grid; grid-template-columns: repeat(3,1fr); gap: 10px;
  }
  .af-trend-cell {
    text-align: center; padding: 12px 8px;
    background: #fafbfd; border-radius: 10px; border: 1px solid #e4eaf3;
  }
  .af-trend-cell__val { font-size: 1.1rem; font-weight: 800; margin-bottom: 3px; }
  .af-trend-cell__label { font-size: .67rem; color: #94a3b8; }

  /* ── SKELETON ── */
  .af-skel {
    background: linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%);
    background-size: 200% 100%;
    animation: af-shimmer 1.4s infinite; border-radius: 7px;
  }
  @keyframes af-shimmer {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }

  /* ── EMPTY ── */
  .af-empty {
    display: flex; flex-direction: column; align-items: center;
    text-align: center; padding: 52px 24px; gap: 10px;
  }
  .af-empty__icon {
    width: 60px; height: 60px; border-radius: 16px;
    background: linear-gradient(135deg, #f5f3ff, #ede9fe);
    border: 1px solid #ddd6fe;
    display: flex; align-items: center; justify-content: center;
    font-size: 1.6rem; margin-bottom: 4px;
  }
  .af-empty h3 { font-size: .95rem; font-weight: 700; }
  .af-empty p  { font-size: .78rem; color: #94a3b8; max-width: 260px; line-height: 1.5; }

  /* ── ERROR ── */
  .af-error {
    display: flex; align-items: center; gap: 10px;
    padding: 14px 16px; border-radius: 10px;
    background: #fef2f2; border: 1px solid #fca5a5;
    color: #991b1b; font-size: .82rem; margin-bottom: 16px;
  }

  /* ── REGEN BTN ── */
  .af-regen-btn {
    display: inline-flex; align-items: center; gap: 7px;
    padding: 8px 16px; border-radius: 9px;
    background: linear-gradient(135deg, #7c3aed, #4f46e5);
    color: #fff; border: none; font-size: .82rem; font-weight: 600;
    cursor: pointer; font-family: inherit;
    transition: opacity .15s, transform .12s;
    box-shadow: 0 2px 8px rgba(124,58,237,.25);
  }
  .af-regen-btn:hover:not(:disabled) { opacity: .9; transform: translateY(-1px); }
  .af-regen-btn:disabled { opacity: .5; cursor: not-allowed; transform: none; }
  .af-regen-btn--outline {
    background: transparent; color: #7c3aed;
    border: 1.5px solid #c4b5fd; box-shadow: none;
  }
  .af-regen-btn--outline:hover:not(:disabled) { background: #f5f3ff; }

  /* ── META ── */
  .af-meta {
    font-size: .7rem; color: #94a3b8;
    display: flex; align-items: center; gap: 6px; margin-bottom: 18px;
    flex-wrap: wrap;
  }
  .af-meta__dot { width: 3px; height: 3px; border-radius: 50%; background: #cbd5e1; }

  /* ── RESPONSIVE ── */
  @media (max-width: 700px) {
    .af-stat-grid  { grid-template-columns: repeat(2,1fr); }
    .af-two-col    { grid-template-columns: 1fr; }
    .af-trends-grid { grid-template-columns: 1fr 1fr; }
  }
  @media (max-width: 480px) {
    .af-stat-grid { grid-template-columns: 1fr 1fr; }
  }
`;

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function fmt(n, decimals = 0) {
  if (n == null || isNaN(n)) return "—";
  return Number(n).toLocaleString("en-EG", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function ClinicDonutChart({ clinics }) {
  const canvasRef = useRef(null);
  const chartRef  = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !clinics?.length) return;
    const labels = clinics.map((c) => c.clinicName);
    const data   = clinics.map((c) => c.estimatedRevenue || 0);
    const colors = ["#7c3aed","#4f46e5","#818cf8","#1a56a0","#0ea5e9","#06b6d4"];

    if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; }

    chartRef.current = new Chart(canvasRef.current, {
      type: "doughnut",
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: colors.slice(0, labels.length),
          borderWidth: 2,
          borderColor: "#fff",
          hoverOffset: 4,
        }],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: "68%",
        plugins: {
          legend: {
            position: "right",
            labels: { font: { size: 11 }, padding: 12, boxWidth: 10, boxHeight: 10 },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${fmt(ctx.parsed)} EGP`,
            },
          },
        },
      },
    });
    return () => { chartRef.current?.destroy(); chartRef.current = null; };
  }, [clinics]);

  return (
    <div className="af-chart-wrap">
      <canvas ref={canvasRef} role="img" aria-label="Clinic revenue distribution donut chart" />
    </div>
  );
}

function RefreshIcon({ spin }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
      style={spin ? { animation: "af-spin .8s linear infinite" } : {}}
    >
      <style>{`@keyframes af-spin { to { transform: rotate(360deg); } }`}</style>
      <polyline points="23 4 23 10 17 10" />
      <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
    </svg>
  );
}

// ─────────────────────────────────────────────
// SKELETON
// ─────────────────────────────────────────────
function FinancialsSkeleton() {
  return (
    <>
      <div className="af-stat-grid" style={{ marginBottom: 20 }}>
        {[1,2,3,4].map((i) => (
          <div key={i} className="af-stat-card">
            <div className="af-skel" style={{ height: 11, width: "55%", marginBottom: 10 }} />
            <div className="af-skel" style={{ height: 22, width: "70%", marginBottom: 6 }} />
            <div className="af-skel" style={{ height: 9,  width: "40%" }} />
            <div className="af-skel" style={{ height: 3,  marginTop: 10 }} />
          </div>
        ))}
      </div>
      <div className="af-skel" style={{ height: 72, borderRadius: 12, marginBottom: 20 }} />
      <div className="af-two-col">
        <div className="af-card">
          <div className="af-card__bar" />
          <div className="af-card__body">
            {[80,65,72,55].map((w,i) => (
              <div key={i} className="af-skel" style={{ height: 11, width: `${w}%`, marginBottom: 10 }} />
            ))}
          </div>
        </div>
        <div className="af-card">
          <div className="af-card__bar" />
          <div className="af-card__body">
            <div className="af-skel" style={{ height: 180 }} />
          </div>
        </div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────
// FINANCIALS PAGE
// ─────────────────────────────────────────────
export default function AIFinancialsPage() {
  // ✅ Fixed to English only — Arabic option removed
  const [hasStarted, setHasStarted] = useState(false);
  const {
    data: json,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetAIFinancialsQuery("en", { skip: !hasStarted });

  const data     = json?.analysis || null;
  const genAt    = json?.generatedAt ? new Date(json.generatedAt) : null;
  const errorMsg = isError
    ? error?.data?.message || error?.error || "Failed to load financial analysis."
    : null;

  const handleGenerate = () => setHasStarted(true);
  const handleRefresh  = () => {
    if (!hasStarted) { setHasStarted(true); return; }
    refetch();
  };

  // Derived
  const summary    = data?.summary             || {};
  const pl         = data?.profitLoss          || {};
  const clinics    = data?.perClinicBreakdown  || [];
  const trends     = data?.trends              || {};
  const prediction = data?.predictions         || {};
  const recs       = data?.recommendations     || [];
  const risks      = data?.riskFlags           || [];
  const narrative  = data?.aiNarrative         || "";

  const plColors = {
    profit:       { bg: "#f0fdf4", border: "#86efac", text: "#16a34a", iconBg: "#dcfce7" },
    loss:         { bg: "#fef2f2", border: "#fca5a5", text: "#dc2626", iconBg: "#fee2e2" },
    "break-even": { bg: "#fffbeb", border: "#fde68a", text: "#d97706", iconBg: "#fef3c7" },
  };
  const plCfg = plColors[pl.status] || plColors["break-even"];

  const genAtLabel = genAt
    ? genAt.toLocaleTimeString("en-EG", { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <>
      <style>{FIN_CSS}</style>
      <div className="af-root">

        {/* ── HEADER ── */}
        <div className="af-header">
          <div className="af-header__top">
            <div className="af-header__icon">📊</div>
            <div><h1>Financial Analysis</h1></div>
          </div>
          <p>AI-powered profit &amp; loss analysis with 30-day revenue prediction.</p>
        </div>

        {/* ── ERROR ── */}
        {errorMsg && (
          <div className="af-error">
            ⚠️ {errorMsg}
            <button
              onClick={handleRefresh}
              style={{ marginLeft: "auto", background: "none", border: "none",
                cursor: "pointer", color: "#991b1b", fontWeight: 700, fontFamily: "inherit" }}
            >
              Retry
            </button>
          </div>
        )}

        {/* ── LOADING SKELETON ── */}
        {isFetching && <FinancialsSkeleton />}

        {/* ── EMPTY ── */}
        {!isFetching && !data && !errorMsg && (
          <div className="af-card">
            <div className="af-card__bar" />
            <div className="af-empty">
              <div className="af-empty__icon">📊</div>
              <h3>No analysis yet</h3>
              <p>Generate your AI financial report to see profit predictions and recommendations.</p>
              <button className="af-regen-btn" style={{ marginTop: 8 }} onClick={handleGenerate}>
                ✦ Generate Analysis
              </button>
            </div>
          </div>
        )}

        {/* ── CONTENT ── */}
        {!isFetching && data && (
          <>
            {/* Meta row */}
            <div className="af-meta">
              <span>Generated at {genAtLabel}</span>
              <div className="af-meta__dot" />
              <span>
                {new Date().toLocaleDateString("en-EG", { month: "long", year: "numeric" })}
              </span>
              <div className="af-meta__dot" />
              <button
                className="af-regen-btn af-regen-btn--outline"
                style={{ padding: "4px 12px", fontSize: ".72rem" }}
                onClick={handleRefresh}
                disabled={isFetching}
              >
                <RefreshIcon spin={isFetching} /> Refresh
              </button>
            </div>

            {/* ── STAT STRIP ── */}
            <div className="af-stat-grid">
              {[
                {
                  label: "Confirmed Revenue",
                  val: `${fmt(summary.confirmedRevenue)} EGP`,
                  sub: "Completed transactions",
                  color: "#16a34a", barBg: "#22c55e",
                },
                {
                  label: "Platform Fee",
                  val: `${fmt(summary.platformFee)} EGP`,
                  sub: `${data.feeRate || "1.5%"} of revenue`,
                  color: "#d97706", barBg: "#f59e0b",
                },
                {
                  label: "Net Revenue",
                  val: `${fmt(summary.netRevenue)} EGP`,
                  sub: "After fees",
                  color: "#1a56a0", barBg: "#3b82f6",
                },
                {
                  label: "Expected",
                  val: `${fmt(summary.expectedFromUpcoming)} EGP`,
                  sub: "From upcoming sessions",
                  color: "#7c3aed", barBg: "#8b5cf6",
                },
              ].map((s) => (
                <div key={s.label} className="af-stat-card">
                  <div className="af-stat-card__label">{s.label}</div>
                  <div className="af-stat-card__val" style={{ color: s.color }}>{s.val}</div>
                  <div className="af-stat-card__sub">{s.sub}</div>
                  <div className="af-stat-card__bar" style={{ background: s.barBg }} />
                </div>
              ))}
            </div>

            {/* ── PROFIT / LOSS BANNER ── */}
            <div
              className="af-pl-banner"
              style={{ background: plCfg.bg, borderColor: plCfg.border, color: plCfg.text }}
            >
              <div className="af-pl-banner__icon" style={{ background: plCfg.iconBg }}>
                {pl.status === "profit" ? "📈" : pl.status === "loss" ? "📉" : "➡️"}
              </div>
              <div style={{ flex: 1 }}>
                <div className="af-pl-banner__label">
                  {pl.status === "profit" ? "Net Profit" : pl.status === "loss" ? "Net Loss" : "Break Even"}
                </div>
                <div className="af-pl-banner__val">{fmt(pl.amount)} EGP</div>
                {pl.note && <div className="af-pl-banner__note">{pl.note}</div>}
              </div>
            </div>

            {/* ── AI NARRATIVE ── */}
            {narrative && (
              <div className="af-narrative">
                <div className="af-narrative__icon">✦</div>
                <span>{narrative}</span>
              </div>
            )}

            {/* ── PREDICTION ── */}
            <div className="af-prediction">
              <div className="af-prediction__icon">🔮</div>
              <div style={{ flex: 1 }}>
                <div className="af-prediction__label">Next 30 Days Estimate</div>
                <div className="af-prediction__val">{fmt(prediction.next30DaysEstimate)} EGP</div>
                {prediction.basis && (
                  <div className="af-prediction__sub">{prediction.basis}</div>
                )}
              </div>
              {prediction.confidence && (
                <span className={`af-confidence af-confidence--${prediction.confidence}`}>
                  {prediction.confidence.charAt(0).toUpperCase() + prediction.confidence.slice(1)} confidence
                </span>
              )}
            </div>

            {/* ── TRENDS ── */}
            <div className="af-section">
              <div className="af-section-head"><h2>Performance Trends</h2></div>
              <div className="af-trends-grid">
                {[
                  { val: `${trends.completionRate ?? "—"}%`, label: "Completion Rate", color: "#16a34a" },
                  { val: `${trends.cancellationRate ?? "—"}%`, label: "Cancellation Rate", color: "#ef4444" },
                  { val: `${fmt(trends.avgRevenuePerSession)} EGP`, label: "Avg / Session", color: "#1a56a0" },
                ].map((t) => (
                  <div key={t.label} className="af-trend-cell">
                    <div className="af-trend-cell__val" style={{ color: t.color }}>{t.val}</div>
                    <div className="af-trend-cell__label">{t.label}</div>
                  </div>
                ))}
              </div>
              {trends.assessment && (
                <p style={{ fontSize: ".78rem", color: "#64748b", marginTop: 10, lineHeight: 1.6 }}>
                  {trends.assessment}
                </p>
              )}
            </div>

            {/* ── PER-CLINIC + DONUT ── */}
            <div className="af-two-col">
              <div className="af-card">
                <div className="af-card__bar" />
                <div className="af-card__body">
                  <div className="af-section-head" style={{ marginBottom: 10 }}>
                    <h2>Per Clinic</h2>
                  </div>
                  {clinics.length === 0 ? (
                    <p style={{ fontSize: ".78rem", color: "#94a3b8" }}>No clinic data available.</p>
                  ) : (
                    clinics.map((c, i) => {
                      const pct = parseFloat(c.shareOfTotal) || 0;
                      return (
                        <div key={i} className="af-clinic-row">
                          <div className="af-clinic-dot" />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="af-clinic-name">{c.clinicName}</div>
                            <div className="af-clinic-stats">
                              <div className="af-clinic-stat">
                                <div className="af-clinic-stat__val" style={{ color: "#16a34a" }}>{c.completed}</div>
                                <div className="af-clinic-stat__label">Done</div>
                              </div>
                              <div className="af-clinic-stat">
                                <div className="af-clinic-stat__val" style={{ color: "#d97706" }}>{c.upcoming}</div>
                                <div className="af-clinic-stat__label">Upcoming</div>
                              </div>
                            </div>
                            <div className="af-progress-wrap">
                              <div className="af-progress-bg">
                                <div
                                  className="af-progress-fill"
                                  style={{ width: `${Math.min(pct, 100)}%`, background: "#7c3aed" }}
                                />
                              </div>
                            </div>
                          </div>
                          <div>
                            <div className="af-clinic-rev">{fmt(c.estimatedRevenue)} EGP</div>
                            <div className="af-clinic-share">{c.shareOfTotal}</div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="af-card">
                <div className="af-card__bar" />
                <div className="af-card__body">
                  <div className="af-section-head" style={{ marginBottom: 10 }}>
                    <h2>Revenue Split</h2>
                  </div>
                  <ClinicDonutChart clinics={clinics} />
                </div>
              </div>
            </div>

            {/* ── RECOMMENDATIONS ── */}
            {recs.length > 0 && (
              <div className="af-section">
                <div className="af-section-head"><h2>AI Recommendations</h2></div>
                <div className="af-recs">
                  {recs.map((r, i) => (
                    <div key={i} className="af-rec">
                      <div className="af-rec__num">{i + 1}</div>
                      <div className="af-rec__text">{r}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── RISK FLAGS ── */}
            {risks.length > 0 && (
              <div className="af-section">
                <div className="af-section-head"><h2>Risk Flags</h2></div>
                <div className="af-flags">
                  {risks.map((r, i) => (
                    <div key={i} className={`af-flag${r.toLowerCase().includes("good") || r.toLowerCase().includes("excellent") ? " af-flag--ok" : ""}`}>
                      <span>{r.toLowerCase().includes("good") || r.toLowerCase().includes("excellent") ? "✅" : "⚠️"}</span>
                      {r}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}