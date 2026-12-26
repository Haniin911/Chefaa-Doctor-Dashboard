import React, { useState, useMemo } from "react";
import { useNavigate, useParams, useOutletContext } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  ArrowLeft, RefreshCw, Video, Building2, CreditCard, Banknote, CheckCircle2,
  Minus, Check, Ban, X, Info, AlertTriangle, CalendarX, Loader2,
} from "lucide-react";
import { useGetAppointmentsQuery } from "../store/api";
import "../PageCss/Tokens.css";
import "../PageCss/ClinicProgress.css";

// ─────────────────────────────────────────────
// MAPPERS
// ─────────────────────────────────────────────
function mapPayment(paymentOption, paymentStatus) {
  if (paymentStatus === "cancelled") return "unpaid";
  if (paymentStatus === "paid-at-clinic") return "paid";
  if (paymentStatus === "paid-online") return "online";
  return paymentOption === "prePay" ? "online" : "clinic";
}

function getInitials(name = "") {
  return name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
}

function mapApiAppointment(appt) {
  const patientName =
    appt.patient?.userId?.name || appt.patient?.name || "Unknown Patient";
  const patientId = typeof appt.patient === "object" ? appt.patient._id : appt.patient;
  return {
    id: appt._id,
    patientId,
    patientName,
    initials: getInitials(patientName),
    time: appt.timeChosed || appt.slotStart,
    slotEnd: appt.slotEnd,
    status: appt.status,
    type: appt.paymentOption === "prePay" ? "video" : "clinic",
    payment: mapPayment(appt.paymentOption, appt.paymentStatus),
    paymentOption: appt.paymentOption,
    date: appt.date,
    isFollowUp: appt.isFollowUp,
  };
}

// ─────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────
const BASE_URL = "https://shefaa-backend.vercel.app";

const STATUS_LABEL = {
  completed:  "Completed",
  inProgress: "In Progress",
  upcoming:   "Upcoming",
  cancelled:  "Cancelled",
  "no-show":  "No Show",
};

// donut colours come from the shared palette
const STATUS_COLOR = {
  completed:  "#0f8f7e",
  inProgress: "#e89a1c",
  upcoming:   "#2b7fd1",
  cancelled:  "#d6453a",
  "no-show":  "#5b52d6",
};

const PAYMENT_META = {
  online: { label: "Paid Online",   Icon: CreditCard   },
  clinic: { label: "Pay at Clinic", Icon: Banknote     },
  paid:   { label: "Paid",          Icon: CheckCircle2 },
  unpaid: { label: "Unpaid",        Icon: Minus        },
};

// teal / green / blue range so avatars stay on-palette
function avatarBg(str = "") {
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return `hsl(${160 + (Math.abs(hash) % 50)}, 45%, 36%)`;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function Spin({ size = 14 }) {
  return <Loader2 className="cpg-spin" size={size} />;
}

// ─────────────────────────────────────────────
// DONUT CHART
// ─────────────────────────────────────────────
function DonutChart({ segments, total }) {
  const R = 52, CIRC = 2 * Math.PI * R, size = 136, cx = 68, cy = 68;
  let offset = 0;
  const slices = segments.map((seg) => {
    const pct = total > 0 ? seg.value / total : 0;
    const dash = pct * CIRC;
    const slice = { ...seg, dash, gap: CIRC - dash, offset };
    offset += dash;
    return slice;
  });
  return (
    <svg className="cpg-donut" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={R} fill="none" stroke="#e6f0ed" strokeWidth="14" />
      {slices.map((s, i) =>
        s.dash > 0 ? (
          <circle key={i} cx={cx} cy={cy} r={R} fill="none" stroke={s.color}
            strokeWidth="14" strokeDasharray={`${s.dash} ${s.gap}`}
            strokeDashoffset={-s.offset + CIRC / 4} strokeLinecap="butt"
            style={{ transition: "stroke-dasharray 0.7s cubic-bezier(.4,0,.2,1)" }}
          />
        ) : null
      )}
      <text className="cpg-donut__num" x={cx} y={cy - 4} textAnchor="middle">{total}</text>
      <text className="cpg-donut__cap" x={cx} y={cy + 14} textAnchor="middle">Total</text>
    </svg>
  );
}

// ─────────────────────────────────────────────
// SKELETON
// ─────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="cpg-card cpg-card--skeleton">
      {[["55%", "35%"], ["70%", "45%"]].map(([w1, w2], ri) => (
        <div key={ri} className="cpg-skel-row">
          <div className="cpg-skel" style={{ width: 44, height: 44, borderRadius: 14, flex: "none" }} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
            <div className="cpg-skel" style={{ height: 12, width: w1 }} />
            <div className="cpg-skel" style={{ height: 10, width: w2 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────
function Toast({ toasts }) {
  return (
    <div className="cpg-toasts">
      {toasts.map((t) => (
        <div key={t.id} className={`cpg-toast cpg-toast--${t.type}`} role="status">
          {t.type === "success" ? <Check size={16} strokeWidth={2.6} /> : t.type === "error" ? <X size={16} strokeWidth={2.6} /> : <Info size={16} />}
          {t.message}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// CONFIRM MODAL  (Block only)
// ─────────────────────────────────────────────
function ConfirmModal({ Icon, title, desc, confirmLabel, accentColor, onConfirm, onCancel, loading }) {
  return (
    <div className="cpg-overlay" onClick={onCancel}>
      <div className="cpg-modal" role="dialog" aria-modal="true" style={{ "--ac": accentColor }} onClick={(e) => e.stopPropagation()}>
        <div className="cpg-modal__icon"><Icon size={28} strokeWidth={1.8} /></div>
        <p className="cpg-modal__title">{title}</p>
        <p className="cpg-modal__desc">{desc}</p>
        <div className="cpg-modal__actions">
          <button className="cpg-btn cpg-btn--ghost" onClick={onCancel} disabled={loading}>Cancel</button>
          <button className="cpg-btn cpg-btn--accent" onClick={onConfirm} disabled={loading}>
            {loading ? <><Spin /> Saving…</> : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// APPOINTMENT CARD
// ─────────────────────────────────────────────
function AppointmentCard({ appt, index, onAttend, onBlockClick, attendLoading }) {
  const status  = STATUS_LABEL[appt.status] ? appt.status : "upcoming";
  const payMeta = PAYMENT_META[appt.payment] || PAYMENT_META.unpaid;
  const PayIcon = payMeta.Icon;

  const isActive  = !["cancelled", "no-show"].includes(appt.status);
  // "Attend" shown only on upcoming — disappears once attended (status changes)
  const canAttend = appt.status === "upcoming";
  const canBlock  = isActive;
  const isAttending = attendLoading === appt.id;

  return (
    <div className={`cpg-card cpg-card--${status}`} style={{ "--i": index }}>
      <div className="cpg-card__bar" />
      <div className="cpg-card__body">

        <div className="cpg-card__top">
          <div className="cpg-avatar" style={{ background: avatarBg(appt.patientId || appt.patientName) }}>
            {appt.initials || "?"}
          </div>

          <div className="cpg-card__who">
            <div className="cpg-card__name">{appt.patientName}</div>
            <div className="cpg-card__tags">
              <span className={`cpg-tag ${appt.type === "video" ? "cpg-tag--info" : "cpg-tag--mint"}`}>
                {appt.type === "video" ? <Video size={12} /> : <Building2 size={12} />}
                {appt.type === "video" ? "Online" : "Clinic"}
              </span>
              {appt.isFollowUp && <span className="cpg-tag cpg-tag--warn"><RefreshCw size={11} /> Follow-up</span>}
            </div>
          </div>

          <div className="cpg-card__side">
            <div className="cpg-card__time">{appt.time || "—"}</div>
            <span className={`cpg-status cpg-status--${status}`}>{STATUS_LABEL[status]}</span>
          </div>
        </div>

        <span className={`cpg-pay cpg-pay--${appt.payment in PAYMENT_META ? appt.payment : "unpaid"}`}>
          <PayIcon size={14} strokeWidth={1.9} /> {payMeta.label}
        </span>

        {(canAttend || canBlock) && (
          <div className="cpg-card__actions">
            {canAttend && (
              <button className="cpg-btn cpg-btn--primary" onClick={() => onAttend(appt)} disabled={isAttending}>
                {isAttending ? <><Spin size={13} /> Saving…</> : <><Check size={15} strokeWidth={2.8} /> Attend</>}
              </button>
            )}
            {canBlock && (
              <button className="cpg-btn cpg-btn--block" onClick={() => onBlockClick(appt)}>
                <Ban size={14} /> Block
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// STAT CARD
// ─────────────────────────────────────────────
function StatCard({ label, value, tone }) {
  return (
    <div className={`cpg-stat cpg-stat--${tone}`}>
      <span className="cpg-stat__label">{label}</span>
      <span className="cpg-stat__val">{value}</span>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────
export default function ClinicProgress() {
  const { id }   = useParams();
  const navigate  = useNavigate();
  const inLayout  = !!useOutletContext();   // inside DashboardLayout → it already pads the page
  const { token, user } = useSelector((s) => s.auth);

  const apiClinic     = (user?.clinics || []).find((c) => String(c._id) === String(id));
  const clinicName    = apiClinic?.name    || "Clinic";
  const clinicAddress = apiClinic?.address || "";
  const clinicCity    = apiClinic?.city    || "";
  const clinicColor   = apiClinic?.color   || "#0f8f7e";

  const { data: apptData, isLoading: loading, isError, error: queryError, refetch } =
    useGetAppointmentsQuery();

  const appointments = useMemo(() => {
    const all = apptData?.data || [];
    return all
      .filter((a) => String(a.clinic?._id) === String(id))
      .map(mapApiAppointment);
  }, [apptData, id]);

  const fetchError = isError ? (queryError?.data?.message || "Failed to load appointments.") : "";

  // ── UI state ──────────────────────────────
  const [filter, setFilter]             = useState("all");
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [localOverrides, setLocalOverrides] = useState({});
  const [toasts, setToasts]             = useState([]);
  const [attendLoading, setAttendLoading] = useState(null);   // appt.id while in-flight
  const [blockTarget, setBlockTarget]   = useState(null);
  const [blockLoading, setBlockLoading] = useState(false);

  const addToast = (message, type = "success") => {
    const tid = Date.now();
    setToasts((p) => [...p, { id: tid, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== tid)), 3500);
  };

  const appointmentsWithOverrides = useMemo(() =>
    appointments.map((a) => localOverrides[a.id] ? { ...a, ...localOverrides[a.id] } : a),
    [appointments, localOverrides]
  );

  const dateFiltered = useMemo(() =>
    appointmentsWithOverrides.filter(a => a.date?.slice(0, 10) === selectedDate),
    [appointmentsWithOverrides, selectedDate]
  );

  const filtered = useMemo(() =>
    filter === "all" ? dateFiltered : dateFiltered.filter(a => a.status === filter),
    [dateFiltered, filter]
  );

  const stats = {
    upcoming:   dateFiltered.filter((a) => a.status === "upcoming").length,
    inProgress: dateFiltered.filter((a) => a.status === "inProgress").length,
    completed:  dateFiltered.filter((a) => a.status === "completed").length,
    cancelled:  dateFiltered.filter((a) => a.status === "cancelled").length,
    noShow:     dateFiltered.filter((a) => a.status === "no-show").length,
    total:      dateFiltered.length,
  };

  const legend = [
    { key: "upcoming",   label: "Upcoming",    value: stats.upcoming },
    { key: "inProgress", label: "In Progress", value: stats.inProgress },
    { key: "completed",  label: "Completed",   value: stats.completed },
    { key: "cancelled",  label: "Cancelled",   value: stats.cancelled },
    { key: "no-show",    label: "No Show",     value: stats.noShow },
  ];

  const donutSegments = [
    { label: "Completed",   value: stats.completed,  color: STATUS_COLOR.completed },
    { label: "In Progress", value: stats.inProgress, color: STATUS_COLOR.inProgress },
    { label: "Upcoming",    value: stats.upcoming,   color: STATUS_COLOR.upcoming },
    { label: "Cancelled",   value: stats.cancelled,  color: STATUS_COLOR.cancelled },
    { label: "No Show",     value: stats.noShow,     color: STATUS_COLOR["no-show"] },
  ].filter((s) => s.value > 0);

  const completedPct = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  // ── Attend ────────────────────────────────
  // Paid online  → just mark attended (no payment API call needed)
  // Pay at clinic → call mark-paid first, then done
  const handleAttend = async (appt) => {
    setAttendLoading(appt.id);
    try {
      if (appt.payment === "clinic") {
        // collect payment at clinic → hit mark-paid
        const res = await fetch(
          `${BASE_URL}/api/appointments/${appt.id}/mark-paid`,
          {
            method: "PATCH",
            headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data?.message || "Failed to mark as paid.");
        setLocalOverrides((prev) => ({ ...prev, [appt.id]: { payment: "paid" } }));
        addToast(`${appt.patientName} attended & payment recorded ✓`);
      } else {
        // already paid online — nothing to collect
        addToast(`${appt.patientName} attended ✓`);
      }
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setAttendLoading(null);
    }
  };

  // ── Block ─────────────────────────────────
  const handleBlockConfirm = async () => {
    if (!blockTarget) return;
    setBlockLoading(true);
    try {
      const res = await fetch(
        `${BASE_URL}/api/appointments/${blockTarget.id}/blockPatient`,
        { method: "POST", headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Block failed.");
      setLocalOverrides((prev) => ({ ...prev, [blockTarget.id]: { status: "no-show" } }));
      addToast(`${blockTarget.patientName} blocked for 5 days.`);
      setBlockTarget(null);
    } catch (err) {
      addToast(err.message, "error");
    } finally {
      setBlockLoading(false);
    }
  };

  const TABS = [
    { key: "all",        label: "All"         },
    { key: "upcoming",   label: "Upcoming"    },
    { key: "inProgress", label: "In Progress" },
    { key: "completed",  label: "Completed"   },
    { key: "cancelled",  label: "Cancelled"   },
    { key: "no-show",    label: "No Show"     },
  ];

  const activeTab = useMemo(() => TABS.find(t => t.key === filter), [filter]);

  return (
    <div className={`cpg-page${inLayout ? "" : " cpg-page--standalone"}`} style={{ "--c": clinicColor }}>

      {/* Block modal */}
      {blockTarget && (
        <ConfirmModal
          Icon={Ban}
          title="Block Patient?"
          desc={<><strong>{blockTarget.patientName}</strong> will be blocked from booking for <strong>5 days</strong>.</>}
          confirmLabel="Confirm Block"
          accentColor="#5b52d6"
          onConfirm={handleBlockConfirm}
          onCancel={() => setBlockTarget(null)}
          loading={blockLoading}
        />
      )}

      <Toast toasts={toasts} />

      {/* HEADER */}
      <header className="cpg-header">
        <button className="cpg-btn cpg-btn--ghost cpg-back" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Back
        </button>

        <div className="cpg-header__info">
          <span className="cpg-header__dot" />
          <div className="cpg-header__text">
            <h1>{clinicName}</h1>
            {(clinicCity || clinicAddress) && (
              <p>{clinicCity}{clinicAddress ? ` · ${clinicAddress}` : ""}</p>
            )}
          </div>
        </div>

        <div className="cpg-header__tools">
          <input
            className="cpg-date" type="date" value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
          <button className="cpg-btn cpg-btn--soft" onClick={() => { setSelectedDate(todayISO()); setFilter("all"); }}>Today</button>
          <button className="cpg-btn cpg-btn--ghost cpg-btn--square" onClick={refetch} title="Refresh" aria-label="Refresh">
            <RefreshCw size={15} />
          </button>
        </div>
      </header>

      {/* STATS */}
      <div className="cpg-stats">
        <div className="cpg-panel cpg-donut-card">
          <DonutChart segments={donutSegments} total={stats.total} />
          <div className="cpg-legend">
            {legend.map((item) => (
              <div key={item.key} className="cpg-legend__item">
                <span className="cpg-legend__dot" style={{ background: STATUS_COLOR[item.key] }} />
                <span className="cpg-legend__label">{item.label}</span>
                <span className="cpg-legend__val">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="cpg-stats__right">
          <div className="cpg-stat-row">
            <StatCard label="Upcoming"    value={stats.upcoming}   tone="upcoming" />
            <StatCard label="In Progress" value={stats.inProgress} tone="inProgress" />
            <StatCard label="Completed"   value={stats.completed}  tone="completed" />
            <StatCard label="No Shows"    value={stats.noShow}     tone="noshow" />
          </div>

          <div className="cpg-panel cpg-summary">
            <div className="cpg-summary__col">
              <p className="cpg-caption">Completion Rate</p>
              <div className="cpg-rate">{completedPct}%</div>
              <div className="cpg-bar"><div className="cpg-bar__fill" style={{ width: `${completedPct}%` }} /></div>
              <p className="cpg-muted">{stats.completed} / {stats.total} done</p>
            </div>
            <div className="cpg-summary__divider" />
            <div className="cpg-summary__col">
              <p className="cpg-caption">Payments</p>
              {[
                { Icon: CreditCard,   label: "Paid Online",    count: dateFiltered.filter((a) => a.payment === "online").length, tone: "mint" },
                { Icon: CheckCircle2, label: "Paid at Clinic", count: dateFiltered.filter((a) => a.payment === "paid").length,   tone: "mint" },
                { Icon: Banknote,     label: "Pending",        count: dateFiltered.filter((a) => a.payment === "clinic" && !["cancelled","no-show"].includes(a.status)).length, tone: "warn" },
              ].map((row) => (
                <div key={row.label} className="cpg-payrow">
                  <row.Icon size={15} strokeWidth={1.8} />
                  <span className="cpg-payrow__label">{row.label}</span>
                  <span className={`cpg-count cpg-count--${row.tone}`}>{row.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* TABS */}
      <div className="cpg-tabs">
        {TABS.map(({ key, label }) => {
          const count  = key === "all" ? dateFiltered.length : dateFiltered.filter((a) => a.status === key).length;
          const active = filter === key;
          return (
            <button key={key} onClick={() => setFilter(key)} className={`cpg-tab${active ? " cpg-tab--active" : ""}`}>
              {label}
              {count > 0 && <span className="cpg-tab__count">{count}</span>}
            </button>
          );
        })}
      </div>

      {/* GRID */}
      <div className="cpg-grid">
        {loading && Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}

        {!loading && fetchError && (
          <div className="cpg-state cpg-state--error">
            <AlertTriangle size={30} strokeWidth={1.6} />
            <p>{fetchError}</p>
            <button className="cpg-btn cpg-btn--ghost cpg-btn--sm" onClick={refetch}>Retry</button>
          </div>
        )}

        {!loading && !fetchError && filtered.length === 0 && (
          <div className="cpg-state">
            <span className="cpg-state__ring"><CalendarX size={30} strokeWidth={1.6} /></span>
            <p className="cpg-state__title">
              {filter === "all" ? "No appointments" : `No ${activeTab?.label} appointments`} on {selectedDate}
            </p>
            <p>Try selecting a different date or filter.</p>
          </div>
        )}

        {!loading && !fetchError && filtered.map((appt, i) => (
          <AppointmentCard
            key={appt.id}
            appt={appt}
            index={i}
            onAttend={handleAttend}
            onBlockClick={setBlockTarget}
            attendLoading={attendLoading}
          />
        ))}
      </div>
    </div>
  );
}