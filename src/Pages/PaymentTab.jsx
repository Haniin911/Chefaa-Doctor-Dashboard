import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import {
  Wallet, Landmark, TrendingUp, CheckCircle2, XCircle, Clock, CalendarDays, Info,
  AlertTriangle, CreditCard, Lock, Check, RefreshCw, Loader2,
} from "lucide-react";
import {
  useGetAppointmentsQuery,
  useGetBillingSummaryQuery,
  usePayPlatformFeeMutation,
} from "../store/api";
import "../PageCss/Tokens.css";
import "../PageCss/PaymentPage.css";

// ─── API base ──────────────────────────────────────────────────────────────────
// عدّلي الـ base ده لو الراوتس متركبة على path مختلف (e.g. "/api/doctor")
const BILLING_BASE = "/api/doctor";

// ─── Constants ─────────────────────────────────────────────────────────────────
const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

const monthHasStarted = (m, y) => {
  const now = new Date();
  return y < now.getFullYear() || (y === now.getFullYear() && m <= now.getMonth() + 1);
};

const fmt = (n) =>
  (n ?? 0).toLocaleString("en-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const luhn = (num) => {
  const digits = num.replace(/\D/g, "").split("").reverse().map(Number);
  const sum = digits.reduce((acc, d, i) => {
    if (i % 2 !== 0) { d *= 2; if (d > 9) d -= 9; }
    return acc + d;
  }, 0);
  return sum % 10 === 0;
};

const detectCardType = (num) => {
  const n = num.replace(/\s/g, "");
  if (/^4/.test(n)) return "visa";
  if (/^5[1-5]/.test(n) || /^2[2-7]/.test(n)) return "mastercard";
  if (/^3[47]/.test(n)) return "amex";
  return "unknown";
};

const formatCardNumber = (value) =>
  value.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();

// tone → colours live in the CSS (.pm-badge--*)
const PAY_STATUS = {
  "paid-online":    { tone: "mint",   label: "Paid Online" },
  "paid-at-clinic": { tone: "mint",   label: "Paid at Clinic" },
  "pending":        { tone: "warn",   label: "Pending" },
  "cancelled":      { tone: "danger", label: "Cancelled" },
  "refunded":       { tone: "info",   label: "Refunded" },
};

const APPT_STATUS = {
  upcoming:   { tone: "info",   label: "Upcoming" },
  inProgress: { tone: "warn",   label: "In Progress" },
  completed:  { tone: "mint",   label: "Completed" },
  cancelled:  { tone: "danger", label: "Cancelled" },
  "no-show":  { tone: "ai",     label: "No Show" },
};

// ─── Mini Ring Chart ───────────────────────────────────────────────────────────
function RingChart({ pct, size = 72, label }) {
  const r = 28, cx = 36, cy = 36, circ = 2 * Math.PI * r;
  const dash = Math.min((pct / 100) * circ, circ);
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" className="pm-ring">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#e6f0ed" strokeWidth="7" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#0f8f7e" strokeWidth="7"
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeDashoffset={circ / 4} strokeLinecap="round"
        style={{ transition: "stroke-dasharray .5s ease" }} />
      <text className="pm-ring__pct" x={cx} y={cy - 3} textAnchor="middle" dominantBaseline="middle">{Math.round(pct)}%</text>
      {label && <text className="pm-ring__cap" x={cx} y={cy + 11} textAnchor="middle" dominantBaseline="middle">{label}</text>}
    </svg>
  );
}

// ─── Card Type Icon ────────────────────────────────────────────────────────────
function CardTypeIcon({ type }) {
  if (type === "visa")       return <span className="pm-brand pm-brand--visa">VISA</span>;
  if (type === "mastercard") return <span className="pm-mc"><i /><i /></span>;
  if (type === "amex")       return <span className="pm-brand pm-brand--amex">AMEX</span>;
  return <CreditCard size={20} strokeWidth={1.6} />;
}

function Badge({ label, tone }) {
  return <span className={`pm-badge pm-badge--${tone}`}>{label}</span>;
}

function Spin({ size = 18 }) {
  return <Loader2 className="pm-spin" size={size} />;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
export default function PaymentTab() {
  const { user } = useSelector((s) => s.auth);

  const profile         = user?.doctor ?? user ?? {};
  const doctorName      = profile?.name           || "Doctor";
  const doctorEmail     = profile?.email          || "";
  const doctorSpecialty = profile?.specialization || "";
  const initials = doctorName.split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase();

  const now = new Date();
  const [month, setMonth]        = useState(now.getMonth() + 1);
  const [year]                   = useState(now.getFullYear());
  const [showForm, setShowForm]  = useState(false);
  const [card, setCard]          = useState({ number: "", name: "", expiry: "", cvv: "" });
  const [errors, setErrors]      = useState({});
  const [activeTab, setActiveTab]= useState("summary");
  const [payError, setPayError]  = useState("");

  // الأبوينتمنتس
  const {
    data: apptData,
    isLoading: apptLoading,
    isError: apptIsError,
    error: apptQueryError,
    refetch,
  } = useGetAppointmentsQuery();

  const appointments = apptData?.data || [];
  const apptError = apptIsError ? (apptQueryError?.data?.message || "Failed to load appointments.") : null;

  // ملخص الفلوس المستحقة من السيرفر
  const {
    data: billing,
    isLoading: billingLoading,
    isError: billingIsError,
    error: billingQueryError,
    refetch: refetchBilling,
  } = useGetBillingSummaryQuery({ month, year });

  const billingError = billingIsError ? (billingQueryError?.data?.message || "Failed to load billing summary.") : null;

  // الدفع
  const [payPlatformFee, { isLoading: paying }] = usePayPlatformFeeMutation();

  useEffect(() => { setShowForm(false); setPayError(""); }, [month]);

  const monthAppointments = appointments.filter((a) => {
    const d = new Date(a.date);
    return d.getUTCMonth() + 1 === month && d.getUTCFullYear() === year;
  });

  const handleCardField = (field, raw) => {
    let value = raw;
    if (field === "number") value = formatCardNumber(raw);
    if (field === "expiry") {
      const digits = raw.replace(/\D/g, "").slice(0, 4);
      value = digits.length > 2 ? digits.slice(0, 2) + "/" + digits.slice(2) : digits;
    }
    if (field === "cvv") value = raw.replace(/\D/g, "").slice(0, 4);
    setCard((c) => ({ ...c, [field]: value }));
    setErrors((e) => ({ ...e, [field]: "" }));
    setPayError("");
  };

  const validate = () => {
    const errs = {};
    const rawNum = card.number.replace(/\s/g, "");
    if (rawNum.length < 13 || !luhn(rawNum)) errs.number = "Invalid card number";
    if (!card.name.trim()) errs.name = "Cardholder name required";
    const [mm, yy] = card.expiry.split("/");
    const mm_ = parseInt(mm, 10), yy_ = 2000 + parseInt(yy, 10);
    if (!mm || !yy || mm_ < 1 || mm_ > 12 || yy_ < now.getFullYear() ||
      (yy_ === now.getFullYear() && mm_ < now.getMonth() + 1)) {
      errs.expiry = "Invalid expiry date";
    }
    if (!card.cvv || card.cvv.length < 3) errs.cvv = "Invalid CVV";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handlePay = async () => {
    if (!validate()) return;
    setPayError("");
    try {
      await payPlatformFee({ month, year }).unwrap();
      setShowForm(false);
      refetchBilling(); // يحدّث الحالة paid فورًا من السيرفر
    } catch (err) {
      setPayError(err?.data?.message || "Payment failed. Please try again.");
    }
  };

  const completedAppts = monthAppointments.filter(a => a.status === "completed");
  const cancelledAppts = monthAppointments.filter(a => a.status === "cancelled");
  const upcomingAppts  = monthAppointments.filter(a => a.status === "upcoming" || a.status === "inProgress");

  const totalRev   = billing?.totalRevenue ?? 0;
  const feeOwed     = billing?.dueAmount ?? 0;
  const netProfit   = billing?.netProfit ?? (totalRev - feeOwed);
  const isPaid      = !!billing?.paid;
  const isZero      = !billingLoading && feeOwed === 0;

  const onlineRev  = completedAppts.filter(a => a.paymentOption === "prePay").reduce((s, a) => s + (a.clinic?.price ?? 0), 0);
  const clinicRev  = completedAppts.filter(a => a.paymentOption === "atClinic").reduce((s, a) => s + (a.clinic?.price ?? 0), 0);

  const displayMonth   = MONTHS[month - 1] + " " + year;
  const cardType        = detectCardType(card.number);
  const completionRate = monthAppointments.length > 0
    ? Math.round((completedAppts.length / monthAppointments.length) * 100) : 0;

  const maskedNumber = (() => {
    const raw = card.number.replace(/\s/g, "");
    if (!raw) return "•••• •••• •••• ••••";
    const padded = raw.padEnd(16, "•");
    return [0,4,8,12].map(i => padded.slice(i, i+4)).join(" ");
  })();

  const glance = [
    { label: "Revenue",      value: `EGP ${fmt(totalRev)}`,  Icon: Wallet,       tone: "mint" },
    { label: "Platform Fee", value: `EGP ${fmt(feeOwed)}`,   Icon: Landmark,     tone: "info" },
    { label: "Net Profit",   value: `EGP ${fmt(netProfit)}`, Icon: TrendingUp,   tone: "mint" },
    { label: "Completed",    value: completedAppts.length,   Icon: CheckCircle2, tone: "ink" },
    { label: "Cancelled",    value: cancelledAppts.length,   Icon: XCircle,      tone: "danger" },
    { label: "Upcoming",     value: upcomingAppts.length,    Icon: Clock,        tone: "warn" },
  ];

  return (
    <div className="pm-page">

      {/* ── Page header ── */}
      <div className="pm-hero">
        <div className="pm-hero__avatar">{initials}</div>
        <div className="pm-hero__who">
          <div className="pm-hero__kicker">Billing Overview</div>
          <div className="pm-hero__name">Dr. {doctorName}</div>
          {(doctorSpecialty || doctorEmail) && (
            <div className="pm-hero__sub">
              {doctorSpecialty}{doctorSpecialty && doctorEmail ? " · " : ""}{doctorEmail}
            </div>
          )}
        </div>
        <div className="pm-hero__fee">
          <div className="pm-hero__kicker">Platform Fee</div>
          <div className="pm-hero__pct">1.5%</div>
        </div>
      </div>

      <div className="pm-layout">

        {/* ── LEFT SIDEBAR ── */}
        <div className="pm-side">
          <div className="pm-card">
            <div className="pm-caption">Month</div>
            <div className="pm-months">
              {MONTHS.map((m, i) => {
                const mNum = i + 1;
                const active  = month === mNum;
                const enabled = monthHasStarted(mNum, year);
                return (
                  <button key={m} className={`pm-month pm-month--${active ? "active" : enabled ? "enabled" : "disabled"}`}
                    disabled={!enabled} onClick={() => { if (enabled) setMonth(mNum); }}>
                    {m.slice(0,3)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pm-card">
            <div className="pm-caption">{displayMonth} at a glance</div>
            {glance.map(({ label, value, Icon, tone }) => (
              <div key={label} className="pm-glance">
                <span className="pm-glance__label"><Icon size={16} strokeWidth={1.8} />{label}</span>
                <span className={`pm-glance__val pm-tone--${tone}`}>{value}</span>
              </div>
            ))}
          </div>

          <div className="pm-card pm-card--center">
            <div className="pm-caption pm-caption--left">Completion Rate</div>
            <RingChart pct={completionRate} size={96} label="done" />
            <div className="pm-muted">
              {completedAppts.length} of {monthAppointments.length} appointments completed
            </div>
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div className="pm-main">
          <div className="pm-tabs">
            {[
              { key:"summary",      label:"Revenue Summary" },
              { key:"appointments", label:`Appointments (${monthAppointments.length})` },
            ].map(t => (
              <button key={t.key} className={`pm-tab${activeTab === t.key ? " pm-tab--active" : ""}`}
                onClick={() => setActiveTab(t.key)}>{t.label}</button>
            ))}
          </div>

          {/* ═══ SUMMARY TAB ═══ */}
          {activeTab === "summary" && (
            <div className="pm-fade">

              {billingLoading && (
                <div className="pm-loading"><Spin size={22} /> Loading billing summary…</div>
              )}

              {!billingLoading && billingError && (
                <div className="pm-notice">
                  <AlertTriangle size={17} /> <span>{billingError}</span>
                  <button className="pm-link" onClick={refetchBilling}>Retry</button>
                </div>
              )}

              {!billingLoading && !billingError && (
              <>
                <div className="pm-card pm-revenue">
                  <div className="pm-revenue__top">
                    <div>
                      <span className="pm-chip"><CalendarDays size={13} /> {displayMonth}</span>
                      <div className="pm-muted pm-muted--mt">Total Clinic Revenue</div>
                      <div className="pm-bignum"><span>EGP</span>{fmt(totalRev)}</div>
                      <div className="pm-muted pm-muted--mt">
                        {completedAppts.length} completed session{completedAppts.length !== 1 ? "s" : ""}
                      </div>
                    </div>
                    <RingChart pct={completionRate} size={84} label="done" />
                  </div>
                  <div className="pm-minis">
                    {[
                      { label:"Online Revenue",    value:`EGP ${fmt(onlineRev)}`, tone:"mint" },
                      { label:"At-Clinic Revenue", value:`EGP ${fmt(clinicRev)}`, tone:"warn" },
                      { label:"Net Profit",        value:`EGP ${fmt(netProfit)}`, tone:"info" },
                    ].map(s => (
                      <div key={s.label} className={`pm-mini pm-mini--${s.tone}`}>
                        <div className="pm-mini__label">{s.label}</div>
                        <div className="pm-mini__val">{s.value}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pm-card">
                  <div className="pm-caption">Fee Breakdown — {displayMonth}</div>
                  {[
                    ["Completed Appointments", completedAppts.length, "ink", false],
                    ["Total Session Revenue",  `EGP ${fmt(totalRev)}`, "ink", false],
                    ["Platform Fee (1.5%)",    `− EGP ${fmt(feeOwed)}`, "danger", false],
                    ["Net Clinic Earnings",    `EGP ${fmt(netProfit)}`, "mint", true],
                  ].map(([label, value, tone, isTotal]) => (
                    <div key={label} className={`pm-row${isTotal ? " pm-row--total" : ""}`}>
                      <span className="pm-row__label">{label}</span>
                      <span className={`pm-row__val pm-tone--${tone}`}>{value}</span>
                    </div>
                  ))}
                </div>

                {/* القفل اتشال — الدفع متاح طول الوقت، مفيش بانر "payment window" تاني */}

                {isPaid && (
                  <div className="pm-banner pm-banner--ok">
                    <span className="pm-banner__icon"><Check size={18} strokeWidth={2.8} /></span>
                    <div>
                      <div className="pm-banner__title">Payment Successful — {displayMonth}</div>
                      <div className="pm-banner__sub">
                        EGP {fmt(feeOwed)} paid{billing?.paidAt ? ` · ${new Date(billing.paidAt).toLocaleDateString("en-EG")}` : ""}
                      </div>
                    </div>
                  </div>
                )}

                {!isPaid && isZero && (
                  <div className="pm-banner pm-banner--info">
                    <span className="pm-banner__icon"><Info size={18} /></span>
                    <div className="pm-banner__title">No fee due for {displayMonth} — no completed appointments</div>
                  </div>
                )}

                {!isPaid && !isZero && (
                  <>
                    {!showForm && (
                      <button className="pm-btn pm-btn--pay" onClick={() => setShowForm(true)}>
                        <CreditCard size={18} /> Pay Platform Fee · EGP {fmt(feeOwed)}
                      </button>
                    )}

                    {showForm && (
                      <div className="pm-card pm-form pm-pop">
                        <div className="pm-caption">Secure Card Payment</div>

                        <div className="pm-ccard">
                          <div className="pm-ccard__chip" />
                          <div className="pm-ccard__type"><CardTypeIcon type={cardType} /></div>
                          <div className="pm-ccard__num">{maskedNumber}</div>
                          <div className="pm-ccard__name">{card.name.trim() || "CARDHOLDER NAME"}</div>
                          <div className="pm-ccard__exp">{card.expiry || "MM/YY"}</div>
                        </div>

                        <div className="pm-field">
                          <label>Card Number</label>
                          <input className={`pm-input${errors.number ? " pm-input--err" : ""}`} placeholder="1234 5678 9012 3456" value={card.number} inputMode="numeric" onChange={e => handleCardField("number", e.target.value)} />
                          {errors.number && <div className="pm-err">{errors.number}</div>}
                        </div>
                        <div className="pm-field">
                          <label>Cardholder Name</label>
                          <input className={`pm-input${errors.name ? " pm-input--err" : ""}`} placeholder="As it appears on your card" value={card.name} onChange={e => handleCardField("name", e.target.value.toUpperCase())} />
                          {errors.name && <div className="pm-err">{errors.name}</div>}
                        </div>
                        <div className="pm-form__row">
                          <div className="pm-field">
                            <label>Expiry Date</label>
                            <input className={`pm-input${errors.expiry ? " pm-input--err" : ""}`} placeholder="MM/YY" value={card.expiry} inputMode="numeric" maxLength={5} onChange={e => handleCardField("expiry", e.target.value)} />
                            {errors.expiry && <div className="pm-err">{errors.expiry}</div>}
                          </div>
                          <div className="pm-field">
                            <label>CVV</label>
                            <input className={`pm-input${errors.cvv ? " pm-input--err" : ""}`} placeholder="•••" value={card.cvv} type="password" inputMode="numeric" maxLength={4} onChange={e => handleCardField("cvv", e.target.value)} />
                            {errors.cvv && <div className="pm-err">{errors.cvv}</div>}
                          </div>
                        </div>

                        <div className="pm-amount">
                          <span>Amount to pay</span>
                          <strong>EGP {fmt(feeOwed)}</strong>
                        </div>
                        {payError && (
                          <div className="pm-notice pm-notice--inline"><AlertTriangle size={16} /> {payError}</div>
                        )}
                        <div className="pm-form__actions">
                          <button className="pm-btn pm-btn--ghost" onClick={() => { setShowForm(false); setErrors({}); setPayError(""); }}>Cancel</button>
                          <button className="pm-btn pm-btn--pay pm-btn--grow" onClick={handlePay} disabled={paying}>
                            {paying
                              ? <><Spin size={16} /> Processing…</>
                              : <><Lock size={16} /> Confirm Payment · EGP {fmt(feeOwed)}</>}
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {isPaid && (
                  <div className="pm-card pm-success">
                    <div className="pm-success__ring"><Check size={30} strokeWidth={2.6} /></div>
                    <div className="pm-success__title">Payment Successful!</div>
                    <div className="pm-success__amount">EGP {fmt(feeOwed)}</div>
                    <div className="pm-muted">
                      Platform fee for <strong>{displayMonth}</strong> has been paid, Dr. {doctorName}.
                    </div>
                  </div>
                )}
              </>
              )}
            </div>
          )}

          {/* ═══ APPOINTMENTS TAB ═══ */}
          {activeTab === "appointments" && (
            <div className="pm-fade">
              <div className="pm-listhead">
                <div>
                  <h3>Appointments — {displayMonth}</h3>
                  <div className="pm-muted">
                    {completedAppts.length} completed · {upcomingAppts.length} upcoming · {cancelledAppts.length} cancelled
                  </div>
                </div>
                <button className="pm-btn pm-btn--soft pm-btn--sm" onClick={refetch}>
                  <RefreshCw size={14} /> Refresh
                </button>
              </div>

              {apptLoading && (
                <div className="pm-loading"><Spin size={22} /> Loading appointments…</div>
              )}

              {apptError && (
                <div className="pm-notice">
                  <AlertTriangle size={17} /> <span>{apptError}</span>
                  <button className="pm-link" onClick={refetch}>Retry</button>
                </div>
              )}

              {!apptLoading && !apptError && monthAppointments.length === 0 && (
                <div className="pm-empty">No appointments for {displayMonth}.</div>
              )}

              {!apptLoading && !apptError && monthAppointments.length > 0 && (
                <div className="pm-card pm-card--flush">
                  <div className="pm-tablewrap">
                    <table className="pm-table">
                      <thead>
                        <tr>
                          {["Patient","Date","Time","Payment","Status","Fee"].map((h, i) => (
                            <th key={h} className={i === 5 ? "pm-end" : ""}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {monthAppointments.map((a) => {
                          const patientName = a.patient?.userId?.name || "—";
                          const date = a.date ? new Date(a.date).toLocaleDateString("en-EG", { day:"2-digit", month:"short", timeZone:"UTC" }) : "—";
                          const time = a.slotStart || a.timeChosed || "—";
                          const payStatus = a.paymentStatus || "pending";
                          const apptStatus = a.status || "upcoming";
                          const payOption = a.paymentOption === "prePay" ? "Online" : a.paymentOption === "atClinic" ? "At Clinic" : "—";
                          const clinicPrice = a.clinic?.price ?? null;
                          const isCompleted = a.status === "completed";
                          const pStyle = PAY_STATUS[payStatus] || { tone: "neutral", label: payStatus };
                          const aStyle = APPT_STATUS[apptStatus] || { tone: "neutral", label: apptStatus };
                          return (
                            <tr key={a._id}>
                              <td>
                                <div className="pm-cell__main">{patientName}</div>
                                <div className="pm-cell__sub">{a.patient?.userId?.email || ""}</div>
                              </td>
                              <td className="pm-nowrap">{date}</td>
                              <td className="pm-nowrap pm-num">{time}</td>
                              <td>
                                <Badge label={pStyle.label} tone={pStyle.tone} />
                                <div className="pm-cell__sub">{payOption}</div>
                              </td>
                              <td>
                                <Badge label={aStyle.label} tone={aStyle.tone} />
                                {a.isFollowUp && <div className="pm-cell__follow">Follow-up</div>}
                              </td>
                              <td className="pm-end">
                                {clinicPrice != null ? (
                                  <>
                                    <div className="pm-cell__main pm-num">EGP {fmt(clinicPrice)}</div>
                                    {isCompleted
                                      ? <div className="pm-cell__fee">Fee: EGP {fmt(clinicPrice * 0.015)}</div>
                                      : <div className="pm-cell__sub">Not counted</div>}
                                  </>
                                ) : <span className="pm-cell__sub">—</span>}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="pm-tablefoot">
                    <span className="pm-muted">{completedAppts.length} of {monthAppointments.length} completed</span>
                    <div className="pm-tablefoot__totals">
                      <div>
                        <div className="pm-tablefoot__label">Total Revenue</div>
                        <div className="pm-tablefoot__val pm-tone--mint">EGP {fmt(totalRev)}</div>
                      </div>
                      <div>
                        <div className="pm-tablefoot__label">Platform Fee</div>
                        <div className="pm-tablefoot__val pm-tone--info">EGP {fmt(feeOwed)}</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}