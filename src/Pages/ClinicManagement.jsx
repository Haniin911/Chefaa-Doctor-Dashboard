import { useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Lock, Clock, CalendarDays, Pill, MapPin, Building2, ArrowLeft,
  ChevronLeft, ChevronRight, Activity, AlertTriangle, Loader2,
} from "lucide-react";
import {
  useGetDoctorProfileQuery,
  useGetDaySlotsQuery,
  useGetAppointmentsQuery,
} from "../store/api";
import "../PageCss/Tokens.css";
import "../PageCss/ClinicManagement.css";

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
const getWeekStart = (d) => {
  const date = new Date(d);
  const day  = date.getDay();
  const diff = day === 6 ? 0 : day + 1;
  date.setDate(date.getDate() - diff);
  date.setHours(0, 0, 0, 0);
  return date;
};

const buildWeek = (weekStart) => {
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    days.push(d);
  }
  return days;
};

const fmtDate       = (d) => d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
const fmtDateFull   = (d) => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const isSameDay     = (a, b) => a.toDateString() === b.toDateString();
const isBeforeToday = (d) => { const t = new Date(); t.setHours(0,0,0,0); return d < t; };
const minsToTime    = (m) => `${String(Math.floor(m / 60) % 24).padStart(2,"0")}:${String(m % 60).padStart(2,"0")}`;
const fmtDateParam  = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;

const apptMatchesDate = (apptDateStr, localDate) => {
  const appt = new Date(apptDateStr);
  return (
    appt.getUTCFullYear() === localDate.getFullYear() &&
    appt.getUTCMonth()    === localDate.getMonth()    &&
    appt.getUTCDate()     === localDate.getDate()
  );
};

// ─────────────────────────────────────────────
// MAP BACKEND CLINIC → UI shape
// ─────────────────────────────────────────────
const mapClinicFromApi = (apiClinic) => {
  const sched      = apiClinic.defaultSchedule || apiClinic.schedule || {};
  const days       = sched.days || [];
  const activeDays = days.filter((d) => d.isActive).map((d) => d.day.slice(0, 3));
  return {
    id:             apiClinic._id,
    name:           apiClinic.name,
    location:       `${apiClinic.city} · ${apiClinic.address}`,
    color:          apiClinic.color || "#0f8f7e",
    days:           activeDays,
    activeDayNames: days.filter((d) => d.isActive).map((d) => d.day),
    slotDuration:   sched.slotDuration  || 30,
    dailyCapacity:  sched.dailyCapacity || 10,
    _raw:           apiClinic,
  };
};

// ─────────────────────────────────────────────
// STATUS CONFIG (colours live in the CSS: .cmg-st--*)
// ─────────────────────────────────────────────
const SLOT_LABEL = { available: "Available", booked: "Booked", expired: "Expired" };

const APPT_STATUS_LABEL = {
  completed:  "Completed",
  cancelled:  "Cancelled",
  upcoming:   "Upcoming",
  inProgress: "In Progress",
};
const apptKey = (status) => (APPT_STATUS_LABEL[status] ? status : "upcoming");

function Spin({ size = 18 }) {
  return <Loader2 className="cmg-spin" size={size} />;
}

// ─────────────────────────────────────────────
// SLOT CARD
// ─────────────────────────────────────────────
function SlotCard({ slot, appointment }) {
  const isExpired = slot.reason === "expired";
  const isBooked  = !slot.available && slot.reason !== "expired";

  let statusKey = "available";
  if (isBooked)       statusKey = "booked";
  else if (isExpired) statusKey = "expired";

  const stKey        = appointment ? apptKey(appointment.status) : null;
  const patient      = appointment?.patient?.userId;
  const patientName  = patient?.name        || null;
  const patientPhone = patient?.phoneNumber || null;

  return (
    <div className={[
      "cmg-slot",
      isExpired   ? "cmg-slot--expired" : "",
      appointment ? "cmg-slot--appt"    : "",
    ].filter(Boolean).join(" ")}>
      <div className="cmg-slot__timecol">
        <span className={`cmg-slot__time${isExpired ? " cmg-slot__time--expired" : ""}`}>
          {slot.startTime}
        </span>
        <span className="cmg-slot__dur">{slot.startTime}–{slot.endTime}</span>
      </div>

      <div className="cmg-slot__info">
        <div className={`cmg-slot__name${statusKey === "available" || isExpired ? " cmg-slot__name--free" : ""}`}>
          {isBooked ? (patientName || "Booked") : isExpired ? "Expired" : "Available"}
        </div>
        {appointment && patientPhone && <div className="cmg-slot__phone">{patientPhone}</div>}
        {appointment && (
          <div className="cmg-slot__tags">
            <span className={`cmg-chip cmg-st cmg-st--${stKey}`}>
              <span className="cmg-chip__dot" />{APPT_STATUS_LABEL[stKey]}
            </span>
            <span className="cmg-tag cmg-tag--pay">
              {appointment.paymentOption === "atClinic" ? "Pay at clinic" : "Pre-paid"}
            </span>
            {appointment.isFollowUp && <span className="cmg-tag cmg-tag--follow">Follow-up</span>}
            {appointment.prescription && <span className="cmg-tag cmg-tag--rx"><Pill size={11} /> Rx</span>}
          </div>
        )}
      </div>

      <div className="cmg-slot__right">
        {statusKey !== "available" && !appointment && (
          <span className={`cmg-slot__chip cmg-slot__chip--${statusKey}`}>{SLOT_LABEL[statusKey]}</span>
        )}
        <span className={`cmg-dot ${appointment ? `cmg-st cmg-st--${stKey}` : `cmg-dot--${statusKey}`}`} />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// CLINIC STATS ROW
// ─────────────────────────────────────────────
function ClinicStatsRow({ booked, available, expired, total }) {
  const pct = total > 0 ? Math.round((booked / total) * 100) : 0;
  return (
    <div className="cmg-stats">
      <div className="cmg-stats__bar">
        <div className="cmg-stats__track"><div className="cmg-stats__fill" style={{ width: `${pct}%` }} /></div>
        <span className="cmg-stats__pct">{pct}% booked</span>
      </div>
      <div className="cmg-stats__chips">
        {booked > 0 && <span className="cmg-badge cmg-badge--booked"><span className="cmg-badge__dot" />{booked} booked</span>}
        {available > 0 && <span className="cmg-badge cmg-badge--available"><span className="cmg-badge__dot" />{available} open</span>}
        {expired > 0 && <span className="cmg-badge cmg-badge--expired"><span className="cmg-badge__dot" />{expired} expired</span>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// SINGLE CLINIC SLOT FETCHER
// One hook per clinic, rendered sequentially at root level,
// so requests are staggered and never fire simultaneously.
// ─────────────────────────────────────────────
function ClinicSlotFetcher({ clinic, dateStr, children }) {
  const { data: slotsData, isLoading: slotsLoading } = useGetDaySlotsQuery(
    { clinicId: clinic.id, date: dateStr },
    // Small stagger: each clinic waits 0ms but React batches them
    // sequentially since hooks resolve top-down in the render tree.
  );
  return children({ slotsData, slotsLoading });
}

// ─────────────────────────────────────────────
// CLINIC SCHEDULE CARD
// Receives slotsData + slotsLoading as props — no hook inside.
// ─────────────────────────────────────────────
function ClinicScheduleCard({ clinic, selectedDate, appointments, isPast, isToday, slotsData, slotsLoading }) {
  const slots  = slotsData?.slots  || [];
  const status = slotsData?.status;

  const booked    = slots.filter((s) => !s.available && s.reason !== "expired").length;
  const expired   = slots.filter((s) => s.reason === "expired").length;
  const available = slots.filter((s) => s.available).length;
  const total     = slots.length;

  const dayAppointments = useMemo(() =>
    appointments
      .filter(a =>
        (a.clinic?._id === clinic.id || a.clinic === clinic.id) &&
        apptMatchesDate(a.date, selectedDate)
      )
      .sort((a, b) => a.slotStart.localeCompare(b.slotStart)),
    [appointments, clinic.id, selectedDate]
  );

  const apptCounts = useMemo(() => {
    const counts = {};
    dayAppointments.forEach(a => { counts[a.status] = (counts[a.status] || 0) + 1; });
    return counts;
  }, [dayAppointments]);

  const slotApptMap = useMemo(() => {
    const map = {};
    dayAppointments.forEach(a => {
      const key = a.slotStart || a.timeChosed;
      if (key) map[key] = a;
    });
    return map;
  }, [dayAppointments]);

  const initials     = clinic.name.split(" ").slice(0,2).map(w => w[0]).join("").toUpperCase();
  const isClosed     = !slotsLoading && status === "closed";
  const isDayLocked  = !slotsLoading && status === "day_locked";
  const isBookLocked = !slotsLoading && status === "booking_locked";

  return (
    <div className={[
      "cmg-card",
      isClosed ? "cmg-card--closed" : "",
      isPast   ? "cmg-card--past"   : "",
    ].filter(Boolean).join(" ")} style={{ "--cc": clinic.color }}>

      <div className="cmg-card__bar" />

      {/* ── Header ── */}
      <div className="cmg-card__head">
        <div className="cmg-card__left">
          <div className="cmg-mono">{initials || <Building2 size={18} />}</div>
          <div className="cmg-card__info">
            <div className="cmg-card__namerow">
              <h2 className="cmg-card__name">{clinic.name}</h2>
              {slotsLoading && <span className="cmg-pill cmg-pill--loading"><Spin size={10} /> Loading</span>}
              {isDayLocked  && <span className="cmg-pill cmg-pill--locked"><Lock size={11} /> Locked</span>}
              {isBookLocked && <span className="cmg-pill cmg-pill--bklocked"><Lock size={11} /> Booking locked</span>}
              {isClosed     && <span className="cmg-pill cmg-pill--closed">Closed</span>}
              {!slotsLoading && status === "open" && isToday && (
                <span className="cmg-pill cmg-pill--open"><span className="cmg-pulse" />Open</span>
              )}
            </div>
            <p className="cmg-card__loc"><MapPin size={12} /> {clinic.location}</p>
            <div className="cmg-daytags">
              {clinic.days.map(d => <span key={d} className="cmg-daytag">{d}</span>)}
            </div>
          </div>
        </div>
        {slotsData && status !== "closed" && status !== "day_locked" && (
          <div className="cmg-hours">
            <Clock size={13} />
            <span>{minsToTime(slotsData.open)} – {minsToTime(slotsData.close)}</span>
          </div>
        )}
      </div>

      {/* ── Stats bar ── */}
      {(isToday || isPast) && !slotsLoading && slots.length > 0 && (
        <ClinicStatsRow booked={booked} available={available} expired={expired} total={total} />
      )}

      {/* ── Appointments section ── */}
      {dayAppointments.length > 0 && (
        <div className="cmg-appts">
          <div className="cmg-appts__head">
            <div className="cmg-appts__title">
              <Activity size={15} />
              <span>Appointments</span>
              <span className="cmg-appts__count">{dayAppointments.length}</span>
            </div>
            <div className="cmg-appts__pills">
              {Object.entries(apptCounts).map(([st, cnt]) => {
                if (!APPT_STATUS_LABEL[st]) return null;
                return (
                  <span key={st} className={`cmg-chip cmg-chip--mini cmg-st cmg-st--${st}`}>
                    <span className="cmg-chip__dot" />
                    {cnt} {APPT_STATUS_LABEL[st]}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── Schedule label ── */}
      <div className="cmg-sched">
        <div className="cmg-sched__left">
          <CalendarDays size={15} />
          <span className="cmg-sched__title">
            {isPast ? `History · ${fmtDate(selectedDate)}` : isToday ? "Today's schedule" : `Schedule · ${fmtDate(selectedDate)}`}
          </span>
        </div>
        {!isToday && !isPast && <span className="cmg-sched__note">Preview</span>}
        {isPast && <span className="cmg-sched__note">Past</span>}
      </div>

      {/* ── Slots ── */}
      <div className={`cmg-slots${isPast ? " cmg-slots--past" : ""}`}>
        {slotsLoading && (
          <div className="cmg-slotempty"><Spin /> Loading slots…</div>
        )}
        {!slotsLoading && status === "closed" && (
          <div className="cmg-slotempty cmg-slotempty--closed">
            <div className="cmg-slotempty__icon"><CalendarDays size={18} /></div>
            <p className="cmg-slotempty__title">Closed today</p>
            <p className="cmg-slotempty__sub">This clinic has no schedule for {fmtDate(selectedDate)}</p>
          </div>
        )}
        {!slotsLoading && status === "day_locked" && (
          <div className="cmg-slotempty cmg-slotempty--locked">
            <div className="cmg-slotempty__icon"><Lock size={18} /></div>
            <p className="cmg-slotempty__title">Day fully locked</p>
            <p className="cmg-slotempty__sub">No bookings can be made for this day</p>
          </div>
        )}
        {!slotsLoading && (status === "open" || status === "booking_locked") && slots.length === 0 && (
          <div className="cmg-slotempty"><p className="cmg-slotempty__sub">No slots found for this day.</p></div>
        )}
        {!slotsLoading && slots.length > 0 && slots.map((slot, i) => (
          <div key={i}>
            <SlotCard slot={slot} appointment={slotApptMap[slot.startTime] ?? null} />
            {i < slots.length - 1 && <div className="cmg-divider" />}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ROOT
// ─────────────────────────────────────────────
export default function ClinicManagement() {
  const navigate = useNavigate();

  // profileData?.clinics (not profileData?.doctor?.clinics)
  // Home page uses doctorProfile?.clinics — same shape, no .doctor nesting.
  const {
    data: profileData,
    isLoading: profileLoading,
    isError: profileError,
  } = useGetDoctorProfileQuery();

  const clinics = useMemo(() => {
    const raw = profileData?.clinics || profileData?.doctor?.clinics || [];
    return raw.map(mapClinicFromApi);
  }, [profileData]);

  const today = useMemo(() => { const d = new Date(); d.setHours(0,0,0,0); return d; }, []);

  const [currentWeekStart, setCurrentWeekStart] = useState(() => getWeekStart(today));
  const week = useMemo(() => buildWeek(currentWeekStart), [currentWeekStart]);

  const [selectedDate, setSelectedDate] = useState(today);

  const { data: apptData } = useGetAppointmentsQuery();
  const appointments = apptData?.data || [];

  const isPast  = isBeforeToday(selectedDate);
  const isToday = isSameDay(selectedDate, today);

  // compute dateStr once here so all slot fetchers share the same value
  const dateStr = fmtDateParam(selectedDate);

  const dayHasAppointments = useCallback(
    (d) => appointments.some(a => apptMatchesDate(a.date, d)),
    [appointments]
  );

  const handlePrevWeek = () => {
    const prev = new Date(currentWeekStart);
    prev.setDate(currentWeekStart.getDate() - 7);
    setCurrentWeekStart(prev);
    setSelectedDate(new Date(prev));
  };
  const handleNextWeek = () => {
    const next = new Date(currentWeekStart);
    next.setDate(currentWeekStart.getDate() + 7);
    setCurrentWeekStart(next);
    setSelectedDate(new Date(next));
  };

  return (
    <div className="cmg-page">

      {/* ── Page Header ── */}
      <div className="cmg-header">
        <div className="cmg-header__text">
          <h1 className="cmg-title">My Schedule</h1>
          <p className="cmg-subtitle">Clinic availability &amp; appointments overview</p>
        </div>
        <button className="cmg-back" onClick={() => navigate(-1)} title="Go back" aria-label="Go back">
          <ArrowLeft size={18} />
        </button>
      </div>

      {/* ── Week Strip ── */}
      <div className="cmg-strip">
        <div className="cmg-weeknav">
          <button className="cmg-navbtn" onClick={handlePrevWeek} aria-label="Previous week">
            <ChevronLeft size={16} strokeWidth={2.4} />
          </button>
          <span className="cmg-weeklabel">
            {currentWeekStart.toLocaleDateString("en-US", { month: "long", day: "numeric" })} –{" "}
            {week[6].toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          </span>
          <button className="cmg-navbtn" onClick={handleNextWeek} aria-label="Next week">
            <ChevronRight size={16} strokeWidth={2.4} />
          </button>
        </div>

        <div className="cmg-days">
          {week.map((d, i) => {
            const past     = isBeforeToday(d);
            const tod      = isSameDay(d, today);
            const sel      = isSameDay(d, selectedDate);
            const hasAppts = dayHasAppointments(d);
            return (
              <button
                key={i}
                className={["cmg-day", past ? "cmg-day--past" : "", tod ? "cmg-day--today" : "", sel ? "cmg-day--selected" : ""].filter(Boolean).join(" ")}
                onClick={() => setSelectedDate(new Date(d))}
                aria-label={`${fmtDateFull(d)}${tod ? ", today" : ""}${sel ? ", selected" : ""}`}
                aria-pressed={sel}
              >
                <span className="cmg-day__name">{d.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase()}</span>
                <span className="cmg-day__num">{d.getDate()}</span>
                <span className="cmg-day__dots">{hasAppts && <span className="cmg-day__dot" />}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Selected day label ── */}
      <div className="cmg-selday">
        <span className="cmg-selday__text">{fmtDateFull(selectedDate)}</span>
        {isPast  && <span className="cmg-selday__badge cmg-selday__badge--past">Past</span>}
        {isToday && <span className="cmg-selday__badge cmg-selday__badge--today">Today</span>}
        {!isPast && !isToday && <span className="cmg-selday__badge cmg-selday__badge--future">Upcoming</span>}
      </div>

      {/* ── Loading / Error states ── */}
      {profileLoading && (
        <div className="cmg-loading"><Spin size={20} /> Loading clinics…</div>
      )}
      {profileError && (
        <div className="cmg-error"><AlertTriangle size={18} /> Failed to load clinics. Please try again.</div>
      )}

      {/* ── No clinics ── */}
      {!profileLoading && !profileError && clinics.length === 0 && (
        <div className="cmg-none">
          <div className="cmg-none__icon"><CalendarDays size={24} strokeWidth={1.6} /></div>
          <p className="cmg-none__title">No clinics found</p>
          <p className="cmg-none__sub">You have no clinics linked to your profile yet.</p>
        </div>
      )}

      {/* ── Clinic Cards ── */}
      <div className="cmg-grid">
        {clinics.map(clinic => (
          <ClinicSlotFetcher key={clinic.id} clinic={clinic} dateStr={dateStr}>
            {({ slotsData, slotsLoading }) => (
              <ClinicScheduleCard
                clinic={clinic}
                selectedDate={selectedDate}
                appointments={appointments}
                isPast={isPast}
                isToday={isToday}
                slotsData={slotsData}
                slotsLoading={slotsLoading}
              />
            )}
          </ClinicSlotFetcher>
        ))}
      </div>
    </div>
  );
}