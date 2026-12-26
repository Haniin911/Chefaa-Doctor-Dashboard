import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import Chart from "chart.js/auto";
import {
  Users, CheckCircle2, Hourglass, Star, Plus, Banknote, UserRound, Lock,
  Globe, ChevronRight, X, MapPin, LocateFixed,
} from "lucide-react";
import { mapApiClinicToUi, useTodayAppointments } from "../components/DashboardLayout";
import { useGetAppointmentsQuery, useCreateClinicMutation, useGetDoctorProfileQuery } from "../store/api";
import { fetchDoctorProfile } from "../store/authSlice";
import { useLang } from "../components/Languagecontext";
import "../PageCss/Home.css";

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function minsToTime(mins) {
  const h = Math.floor(mins / 60).toString().padStart(2, "0");
  const m = (mins % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}
function timeToMins(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

const TODAY      = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][new Date().getDay()];
const TODAY_ABB  = TODAY.slice(0, 3);
const DAY_NAMES  = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const ALL_DAYS   = ["Saturday","Sunday","Monday","Tuesday","Wednesday","Thursday","Friday"];

// Chart colours come from the shared palette
const CHART_COMPLETED = "#0f8f7e";
const CHART_UPCOMING  = "#e89a1c";
const CHART_FONT      = "Figtree, Cairo, 'Segoe UI', sans-serif";

// ─────────────────────────────────────────────
// BUILD WEEKLY + RECENT
// ─────────────────────────────────────────────
function localDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function buildWeeklyAndRecent(appointments = []) {
  const sorted    = [...appointments].sort((a, b) => new Date(b.date) - new Date(a.date));
  const recent    = sorted.slice(0, 5);
  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  const dow = weekStart.getDay();
  weekStart.setDate(weekStart.getDate() - (dow === 6 ? 0 : dow + 1));
  const labels = [], completed = [], upcoming = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    const dStr = localDateStr(d);
    labels.push(DAY_NAMES[d.getDay()]);
    const dayAppts = appointments.filter(a => a.date?.slice(0, 10) === dStr);
    completed.push(dayAppts.filter(a => a.status === "completed").length);
    upcoming.push(dayAppts.filter(a => a.status === "upcoming").length);
  }
  return { weekly: { labels, completed, upcoming }, recent };
}

// ─────────────────────────────────────────────
// WEEKLY CHART
// ─────────────────────────────────────────────
function WeeklyOverviewCard({ weekly }) {
  const { t } = useLang();
  const canvasRef = useRef(null);
  const chartRef  = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    if (chartRef.current) {
      chartRef.current.data.labels = weekly.labels;
      chartRef.current.data.datasets[0].data = weekly.completed;
      chartRef.current.data.datasets[1].data = weekly.upcoming;
      chartRef.current.update();
      return;
    }
    chartRef.current = new Chart(canvasRef.current, {
      type: "bar",
      data: {
        labels: weekly.labels,
        datasets: [
          { label: t("completedLabel"), data: weekly.completed, backgroundColor: CHART_COMPLETED, borderRadius: 6, barPercentage: 0.7, categoryPercentage: 0.75 },
          { label: t("upcomingLabel"),  data: weekly.upcoming,  backgroundColor: CHART_UPCOMING,  borderRadius: 6, barPercentage: 0.7, categoryPercentage: 0.75 },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { mode: "index", intersect: false, titleFont: { family: CHART_FONT }, bodyFont: { family: CHART_FONT }, backgroundColor: "#0a2e2f", cornerRadius: 10, padding: 10 } },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 11, family: CHART_FONT }, color: "#6f8e8b" }, border: { display: false } },
          y: { grid: { color: "#e6f0ed" }, ticks: { font: { size: 11, family: CHART_FONT }, color: "#6f8e8b", stepSize: 2, precision: 0 }, border: { display: false }, beginAtZero: true },
        },
      },
    });
    return () => { if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!chartRef.current) return;
    chartRef.current.data.labels = weekly.labels;
    chartRef.current.data.datasets[0].data = weekly.completed;
    chartRef.current.data.datasets[1].data = weekly.upcoming;
    chartRef.current.update();
  }, [weekly]);

  return (
    <div className="h-panel">
      <div className="h-panel__head">
        <h3>{t("thisWeek")}</h3>
        <div className="h-legend">
          <span className="h-legend__item"><span className="h-legend__dot" />{t("completedLabel")}</span>
          <span className="h-legend__item"><span className="h-legend__dot h-legend__dot--upcoming" />{t("upcomingLabel")}</span>
        </div>
      </div>
      <div className="h-chart">
        <canvas ref={canvasRef} role="img" aria-label="Weekly chart" />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// RECENT ACTIVITY
// ─────────────────────────────────────────────
function RecentActivityCard({ recent }) {
  const { t } = useLang();
  return (
    <div className="h-panel">
      <div className="h-panel__head">
        <h3>{t("recentActivity")}</h3>
        <span className="h-panel__sub">{t("last5")}</span>
      </div>
      {recent.length === 0 ? (
        <div className="h-empty">{t("noRecent")}</div>
      ) : (
        <div>
          {recent.map((a) => {
            const patientName = a.patient?.userId?.name || a.patient?.name || "Unknown";
            const initials    = patientName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
            const statusLabel = a.status === "completed" ? t("completedLabel")
                              : a.status === "upcoming"  ? t("upcomingLabel")
                              : a.status === "cancelled" ? t("cancelledLabel")
                              : a.status || "—";
            return (
              <div key={a._id} className="h-activity">
                <div className="h-avatar">{initials}</div>
                <div className="h-activity__body">
                  <div className="h-activity__name">{patientName}</div>
                  <div className="h-activity__meta">{a.clinic?.name || "Clinic"}{a.time ? ` · ${a.time}` : ""}</div>
                </div>
                <span className={`h-chip${a.status ? ` h-chip--${a.status}` : ""}`}>{statusLabel}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// SKELETON
// ─────────────────────────────────────────────
function ClinicCardSkeleton() {
  return (
    <div className="h-clinic">
      <div className="h-skel" style={{ height: 4, borderRadius: 0 }} />
      <div className="h-clinic__body">
        <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
          <div style={{ flex: 1 }}>
            <div className="h-skel" style={{ height: 16, width: "60%", marginBottom: 8 }} />
            <div className="h-skel" style={{ height: 11, width: "38%" }} />
          </div>
          <div className="h-skel" style={{ width: 62, height: 22, borderRadius: 20 }} />
        </div>
        <div style={{ display: "flex", gap: 5, marginBottom: 12 }}>
          {[44,36,44,36,44].map((w,i) => <div key={i} className="h-skel" style={{ width: w, height: 20, borderRadius: 20 }} />)}
        </div>
        <div className="h-skel" style={{ height: 36, marginBottom: 12, borderRadius: 12 }} />
        <div className="h-mini-stats">
          {[1,2,3].map(i => <div key={i} className="h-skel" style={{ height: 52, borderRadius: 14 }} />)}
        </div>
        <div className="h-clinic__foot">
          <div className="h-skel" style={{ width: 80, height: 26, borderRadius: 20 }} />
          <div className="h-skel" style={{ width: 100, height: 34, borderRadius: 12 }} />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// CLINIC CARD
// ─────────────────────────────────────────────
function ClinicCard({ clinic, data, onEnter, onProgress }) {
  const { t } = useLang();
  const { color, todayResolved, price, status, days } = clinic;
  const isOpen = todayResolved?.isOpen === true;
  const todayHours = isOpen ? `${minsToTime(todayResolved.open)} – ${minsToTime(todayResolved.close)}` : null;

  const statusLabel = status === "active"   ? t("activeLabel")
                    : status === "inactive" ? t("inactiveLabel")
                    : status === "rejected" ? t("rejectedLabel")
                    : null;

  return (
    <div className="h-clinic" style={{ "--c": color }}>
      <div className="h-clinic__bar" />
      <div className="h-clinic__body">
        <div className="h-clinic__top">
          <div>
            <div className="h-clinic__name">{clinic.name}</div>
            <div className="h-clinic__city">{clinic.city}{clinic.address ? ` · ${clinic.address}` : ""}</div>
          </div>
          {statusLabel && (
            <span className={`h-status${status !== "active" ? ` h-status--${status}` : ""}`}>{statusLabel}</span>
          )}
        </div>

        <div className="h-days">
          {days.map(d => (
            <span key={d} className={`h-day-badge${d === TODAY_ABB ? " h-day-badge--today" : ""}`}>{d}</span>
          ))}
        </div>

        {isOpen ? (
          <div className="h-today">
            <span className="h-today__dot" />
            <span className="h-today__text">{t("openToday")} · {todayHours}</span>
            <button className="h-btn h-btn-soft h-btn-sm" onClick={e => { e.stopPropagation(); onProgress(clinic.id); }}>
              {t("viewProgress")}
            </button>
          </div>
        ) : (
          <div className="h-today h-today--closed">
            <span className="h-today__dot" />
            <span className="h-today__text">{t("closedToday")} ({TODAY})</span>
          </div>
        )}

        <div className="h-mini-stats">
          {[
            { val: data.completed, label: t("doneLabel"),      cls: "done" },
            { val: data.upcoming,  label: t("upcomingLabel"),  cls: "up"   },
            { val: data.cancelled, label: t("cancelledLabel"), cls: "off"  },
          ].map(s => (
            <div key={s.label} className="h-mini">
              <div className={`h-mini__val h-mini__val--${s.cls}`}>{s.val}</div>
              <div className="h-mini__label">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="h-clinic__foot">
          <span className="h-price"><Banknote size={15} strokeWidth={1.9} /> {price ?? "—"}</span>
          <button className="h-btn h-btn-soft h-btn-sm" onClick={() => onEnter(clinic.id)}>{t("editClinic")}</button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// SETTING ROW
// ─────────────────────────────────────────────
function SettingRow({ icon, title, subtitle, onClick }) {
  return (
    <div className="h-row h-row--link" onClick={onClick}>
      <div className="h-row__icon">{icon}</div>
      <div className="h-row__body">
        <div className="h-row__title">{title}</div>
        {subtitle && <div className="h-row__sub">{subtitle}</div>}
      </div>
      <ChevronRight className="h-row__chev" size={18} />
    </div>
  );
}

// ─────────────────────────────────────────────
// ADD CLINIC MODAL
// ─────────────────────────────────────────────
function AddClinicModal({ onClose, onCreated }) {
  const { t } = useLang();
  const [createClinic, { isLoading }] = useCreateClinicMutation();
  const [step, setStep]               = useState(1);
  const [serverError, setServerError] = useState("");
  const [name, setName]               = useState("");
  const [city, setCity]               = useState("");
  const [address, setAddress]         = useState("");
  const [price, setPrice]             = useState("");
  const [lat, setLat]                 = useState("");
  const [lng, setLng]                 = useState("");
  const [operatingLicense, setOperatingLicense] = useState("");
  const [step1Errors, setStep1Errors] = useState({});
  const [activeDays, setActiveDays]   = useState({});
  const [slotDuration, setSlotDuration]   = useState(30);
  const [dailyCapacity, setDailyCapacity] = useState(20);
  const [step2Error, setStep2Error]   = useState("");

  // Location state
  const [locStatus, setLocStatus] = useState("idle"); // "idle" | "loading" | "success" | "error"
  const [locError,  setLocError]  = useState("");
  const [showManual, setShowManual] = useState(false);

  function handleGetLocation() {
    if (!navigator.geolocation) {
      setLocStatus("error");
      setLocError("Geolocation is not supported by your browser.");
      return;
    }
    setLocStatus("loading");
    setLocError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setLat(latitude.toFixed(6));
        setLng(longitude.toFixed(6));
        setLocStatus("success");
        setShowManual(false);
      },
      (err) => {
        setLocStatus("error");
        const msg =
          err.code === 1 ? "Location access denied. Please allow location permission or enter manually." :
          err.code === 2 ? "Location unavailable. Please enter coordinates manually." :
          "Location request timed out. Please try again.";
        setLocError(msg);
        setShowManual(true);
      },
      { timeout: 10000, maximumAge: 60000, enableHighAccuracy: true }
    );
  }

  function toggleDay(day) {
    setActiveDays(prev => {
      const next = { ...prev };
      if (next[day]) { delete next[day]; } else { next[day] = { open: "09:00", close: "17:00" }; }
      return next;
    });
  }
  function updateDayTime(day, field, value) {
    setActiveDays(prev => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
  }
  function validateStep1() {
    const errs = {};
    if (!name.trim()) errs.name = "Required";
    if (!city.trim()) errs.city = "Required";
    if (!address.trim()) errs.address = "Required";
    if (price===""||isNaN(Number(price))||Number(price)<0) errs.price = "Enter a valid price";
    if (lat===""||isNaN(Number(lat))) errs.lat = "Required";
    if (lng===""||isNaN(Number(lng))) errs.lng = "Required";
    setStep1Errors(errs);
    return Object.keys(errs).length === 0;
  }
  function validateStep2() {
    const days = Object.keys(activeDays);
    if (days.length===0) { setStep2Error("Select at least one working day."); return false; }
    if (!slotDuration||slotDuration<5) { setStep2Error("Slot duration must be at least 5 minutes."); return false; }
    if (!dailyCapacity||dailyCapacity<1) { setStep2Error("Daily capacity must be at least 1."); return false; }
    for (const day of days) {
      const {open,close}=activeDays[day];
      if (!open||!close||timeToMins(open)>=timeToMins(close)) { setStep2Error(`${day}: open time must be before close time.`); return false; }
    }
    setStep2Error(""); return true;
  }
  async function handleSubmit() {
    if (!validateStep2()) return;
    setServerError("");
    const days = Object.entries(activeDays).map(([day,t]) => ({ day, open: timeToMins(t.open), close: timeToMins(t.close), isActive: true }));
    const payload = {
      name: name.trim(), city: city.trim(), address: address.trim(),
      price: Number(price), location: { coordinates: [Number(lng), Number(lat)] },
      operatingLicense: operatingLicense.trim(),
      schedule: { slotDuration: Number(slotDuration), dailyCapacity: Number(dailyCapacity), days },
    };
    try { await createClinic(payload).unwrap(); onCreated(); }
    catch (err) { setServerError(err?.data?.message || "Failed to create clinic. Please try again."); }
  }

  const locBtnClass = `h-loc${locStatus === "success" ? " h-loc--success" : locStatus === "error" ? " h-loc--error" : ""}`;

  return (
    <div className="h-modal-overlay" onMouseDown={e => { if (e.target===e.currentTarget) onClose(); }}>
      <div className="h-modal" role="dialog" aria-modal="true">
        <div className="h-modal__head">
          <h2>{t("addClinicTitle")}</h2>
          <button className="h-modal__close" aria-label="Close" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="h-modal__steps">
          <div className={`h-modal__dot${step>=1?" h-modal__dot--active":""}`}/>
          <div className={`h-modal__dot${step>=2?" h-modal__dot--active":""}`}/>
        </div>

        <div className="h-modal__body">
          {serverError && <div className="h-alert">{serverError}</div>}

          {step===1 && (
            <>
              <div className="h-field">
                <label>{t("clinicName")}</label>
                <input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Al Shefaa Clinic"/>
                {step1Errors.name && <div className="h-error">{step1Errors.name}</div>}
              </div>
              <div className="h-form-row">
                <div className="h-field">
                  <label>{t("city")}</label>
                  <input value={city} onChange={e=>setCity(e.target.value)}/>
                  {step1Errors.city && <div className="h-error">{step1Errors.city}</div>}
                </div>
                <div className="h-field">
                  <label>{t("priceEGP")}</label>
                  <input type="number" value={price} onChange={e=>setPrice(e.target.value)}/>
                  {step1Errors.price && <div className="h-error">{step1Errors.price}</div>}
                </div>
              </div>
              <div className="h-field">
                <label>{t("address")}</label>
                <input value={address} onChange={e=>setAddress(e.target.value)}/>
                {step1Errors.address && <div className="h-error">{step1Errors.address}</div>}
              </div>

              {/* ── Location ── */}
              <div className="h-field">
                <label className="h-label-icon"><MapPin size={14} /> Clinic Location</label>
                <button type="button" className={locBtnClass} disabled={locStatus === "loading"} onClick={handleGetLocation}>
                  <LocateFixed size={16} />
                  {locStatus === "loading" ? "Getting location…"
                    : locStatus === "success" ? "Location detected (tap to refresh)"
                    : "Use my current location"}
                </button>

                {locStatus === "success" && !showManual && (
                  <div className="h-coords">
                    <span>Lat: {lat} · Lng: {lng}</span>
                    <button type="button" onClick={() => setShowManual(true)}>Edit manually</button>
                  </div>
                )}

                {locStatus === "error" && locError && <div className="h-error">{locError}</div>}

                {(showManual || (locStatus === "idle" && (lat || lng))) && (
                  <div className="h-form-row" style={{ marginTop: 10 }}>
                    <div className="h-field h-field--tight">
                      <label>Latitude</label>
                      <input type="number" step="any" value={lat} onChange={e => { setLat(e.target.value); setLocStatus("idle"); }} placeholder="e.g. 30.0444"/>
                      {step1Errors.lat && <div className="h-error">{step1Errors.lat}</div>}
                    </div>
                    <div className="h-field h-field--tight">
                      <label>Longitude</label>
                      <input type="number" step="any" value={lng} onChange={e => { setLng(e.target.value); setLocStatus("idle"); }} placeholder="e.g. 31.2357"/>
                      {step1Errors.lng && <div className="h-error">{step1Errors.lng}</div>}
                    </div>
                  </div>
                )}

                {locStatus === "idle" && !lat && !lng && !showManual && (
                  <button type="button" className="h-linkbtn" onClick={() => setShowManual(true)}>
                    or enter coordinates manually
                  </button>
                )}

                {(step1Errors.lat || step1Errors.lng) && locStatus !== "success" && !showManual && (
                  <div className="h-error">Location is required — use the button above or enter manually.</div>
                )}
              </div>

              <div className="h-field">
                <label>{t("operatingLicense")}</label>
                <input value={operatingLicense} onChange={e=>setOperatingLicense(e.target.value)}/>
              </div>
            </>
          )}

          {step===2 && (
            <>
              <div className="h-form-row">
                <div className="h-field"><label>{t("slotDuration")}</label><input type="number" min="5" value={slotDuration} onChange={e=>setSlotDuration(e.target.value)}/></div>
                <div className="h-field"><label>{t("dailyCapacity")}</label><input type="number" min="1" value={dailyCapacity} onChange={e=>setDailyCapacity(e.target.value)}/></div>
              </div>
              <div className="h-field">
                <label>{t("workingDays")}</label>
                <div className="h-daylist">
                  {ALL_DAYS.map(day => {
                    const isActive = !!activeDays[day];
                    return (
                      <div key={day} className={`h-dayrow${isActive?" h-dayrow--active":""}`}>
                        <label className="h-dayrow__top">
                          <input type="checkbox" checked={isActive} onChange={()=>toggleDay(day)}/>
                          <span className="h-dayrow__name">{day}</span>
                        </label>
                        {isActive && (
                          <div className="h-dayrow__times">
                            <div className="h-field"><label>{t("open")}</label><input type="time" value={activeDays[day].open} onChange={e=>updateDayTime(day,"open",e.target.value)}/></div>
                            <div className="h-field"><label>{t("close")}</label><input type="time" value={activeDays[day].close} onChange={e=>updateDayTime(day,"close",e.target.value)}/></div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              {step2Error && <div className="h-error">{step2Error}</div>}
            </>
          )}
        </div>

        <div className="h-modal__foot">
          {step===2
            ? <button className="h-btn h-btn-ghost" onClick={()=>setStep(1)}>{t("back")}</button>
            : <button className="h-btn h-btn-ghost" onClick={onClose}>{t("cancel")}</button>}
          {step===1
            ? <button className="h-btn h-btn-primary" onClick={()=>{ if(validateStep1())setStep(2); }}>{t("next")}</button>
            : <button className="h-btn h-btn-primary" disabled={isLoading} onClick={handleSubmit}>{isLoading?t("creating"):t("createClinic")}</button>}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// HOME PAGE
// ─────────────────────────────────────────────
export default function Home() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { t, isAr, toggleLang } = useLang();

  const { user } = useSelector(s => s.auth);
  const { data: doctorProfile, isLoading: profileLoading } = useGetDoctorProfileQuery();

  const doctorName   = doctorProfile?.name || user?.name || "Doctor";
  const doctorRating = doctorProfile?.rating ?? null;
  const [isAddClinicOpen, setIsAddClinicOpen] = useState(false);

  const localClinics = doctorProfile?.clinics?.map(mapApiClinicToUi) || [];

  const { data: apptData } = useGetAppointmentsQuery();
  const appointments = apptData?.data || [];

  const { weekly, recent } = buildWeeklyAndRecent(appointments);
  const { stats: appointmentStats } = useTodayAppointments(appointments);

  const hour     = new Date().getHours();
  const greeting = hour < 12 ? t("goodMorning") : hour < 18 ? t("goodAfternoon") : t("goodEvening");

  const dateStr = new Date().toLocaleDateString(
    isAr ? "ar-EG" : "en-EG",
    { weekday: "long", year: "numeric", month: "long", day: "numeric" }
  );

  const statCards = [
    { Icon: Users,        val: appointmentStats.total,     label: t("todayPatients") },
    { Icon: CheckCircle2, val: appointmentStats.completed, label: t("completed"),
      trend: appointmentStats.total > 0 ? `${Math.round((appointmentStats.completed/appointmentStats.total)*100)}${t("done")}` : `0${t("done")}` },
    { Icon: Hourglass,    val: appointmentStats.upcoming,  label: t("upcoming"), amber: true },
    { Icon: Star,         val: doctorRating ?? "—",        label: t("rating"), amber: true,
      trend: doctorRating ? t("yourScore") : null },
  ];

  return (
    <div className="h-page">
      <div className="h-header">
        <h1>{greeting}, Dr. {doctorName}</h1>
        <p>{dateStr}</p>
      </div>

      <div className="h-stats">
        {statCards.map((s, i) => (
          <div key={i} className="h-stat">
            <div className={`h-stat__icon${s.amber ? " h-stat__icon--amber" : ""}`}>
              <s.Icon size={22} strokeWidth={1.8} />
            </div>
            <div>
              <div className="h-stat__val">{s.val}</div>
              <div className="h-stat__label">{s.label}</div>
              {s.trend && <div className={`h-stat__trend${s.amber ? " h-stat__trend--amber" : ""}`}>{s.trend}</div>}
            </div>
          </div>
        ))}
      </div>

      <div className="h-section">
        <div className="h-insights">
          <WeeklyOverviewCard weekly={weekly} />
          <RecentActivityCard recent={recent} />
        </div>
      </div>

      <div className="h-section">
        <div className="h-section-head">
          <h2>{t("myClinics")}</h2>
          <button className="h-btn h-btn-primary" onClick={() => setIsAddClinicOpen(true)}>
            <Plus size={16} strokeWidth={2.2} /> {t("addClinic")}
          </button>
        </div>
        <div className="h-clinics">
          {profileLoading && [1,2,3].map(i => <ClinicCardSkeleton key={i} />)}
          {!profileLoading && localClinics.length === 0 && (
            <p className="h-empty" style={{ gridColumn: "1 / -1" }}>{t("noClinics")}</p>
          )}
          {localClinics.map(clinic => {
            const data = appointmentStats.byClinic[clinic.id] || { completed:0, upcoming:0, cancelled:0 };
            return (
              <ClinicCard
                key={clinic.id} clinic={clinic} data={data}
                onEnter={id => navigate(`/clinic/${id}`)}
                onProgress={id => navigate(`/ClinicProgress/${id}`)}
              />
            );
          })}
        </div>
      </div>

      <div className="h-section">
        <div className="h-section-head"><h2>{t("personalInfo")}</h2></div>
        <div className="h-card">
          <SettingRow
            icon={<UserRound size={19} strokeWidth={1.8} />}
            title={t("basicDetails")}
            subtitle={`${doctorName} · ${doctorProfile?.specialization || ""}`}
            onClick={() => navigate("/edit-profile")}
          />
          <div className="h-divider" />
          <SettingRow
            icon={<Lock size={19} strokeWidth={1.8} />}
            title={t("passwordSecurity")}
            onClick={() => navigate("/password-security")}
          />
        </div>
      </div>

      <div className="h-section">
        <div className="h-section-head"><h2>{t("language")}</h2></div>
        <div className="h-card">
          <div className="h-row">
            <div className="h-row__icon"><Globe size={19} strokeWidth={1.8} /></div>
            <div className="h-row__body">
              <div className="h-row__title">{t("language")}</div>
            </div>
            <select
              className="h-select"
              value={isAr ? "ar" : "en"}
              onChange={(e) => { if (e.target.value !== (isAr ? "ar" : "en")) toggleLang(); }}
            >
              <option value="en">English</option>
              <option value="ar">العربية</option>
            </select>
          </div>
        </div>
      </div>

      <div className="h-footnote">
        <span>{t("version")}</span>
        <span>{t("termsPrivacy")}</span>
      </div>

      {isAddClinicOpen && (
        <AddClinicModal
          onClose={() => setIsAddClinicOpen(false)}
          onCreated={() => { dispatch(fetchDoctorProfile()); setIsAddClinicOpen(false); }}
        />
      )}
    </div>
  );
}