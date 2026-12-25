import React, { useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "../PageCss/ClinicInfo.css";
import { useGetClinicQuery } from "../store/api";

const ALL_DAYS   = ["Saturday","Sunday","Monday","Tuesday","Wednesday","Thursday","Friday"];
const SHORT_DAYS = { Saturday:"Sat", Sunday:"Sun", Monday:"Mon", Tuesday:"Tue", Wednesday:"Wed", Thursday:"Thu", Friday:"Fri" };

// ─────────────────────────────────────────────
// TIME HELPERS
// ─────────────────────────────────────────────
function minsToTime(mins) {
  if (mins == null || isNaN(mins)) return null;
  return `${Math.floor(mins/60).toString().padStart(2,"0")}:${(mins%60).toString().padStart(2,"0")}`;
}
function timeToMins(str) {
  if (!str) return 0;
  const [h,m] = str.split(":").map(Number);
  return h*60+(m||0);
}

// ─────────────────────────────────────────────
// MAP API → form
// ─────────────────────────────────────────────
function mapApiToForm(clinic) {
  const days   = clinic.defaultSchedule?.days || [];
  const active = days.filter(d => d.isActive);
  return {
    id:              clinic._id,
    name:            clinic.name || "",
    city:            clinic.city || "",
    address:         clinic.address || "",
    coordinates:     clinic.location?.coordinates || [0,0],
    price:           clinic.price ?? 0,
    status:          clinic.status || "",
    rejectionReason: clinic.rejectionReason || "",
    color:           clinic.color || "#1a56a0",
    slotDuration:    clinic.defaultSchedule?.slotDuration  || 30,
    dailyCapacity:   clinic.defaultSchedule?.dailyCapacity || 12,
    capacityPerSlot: clinic.defaultSchedule?.patientsPerSlot || 1,
    availableDays:   active.map(d => d.day),
    daysOfWeek:      active.map(d => ({
      day:           d.day,
      open:          minsToTime(d.open)  ?? "09:00",
      close:         minsToTime(d.close) ?? "17:00",
      slotDuration:  d.slotDuration  ?? null,
      dailyCapacity: d.dailyCapacity ?? null,
      breaks:        (d.breaks || []).map(b => ({
        start: minsToTime(b.start) ?? "13:00",
        end:   minsToTime(b.end)   ?? "14:00",
      })),
    })),
  };
}

// ─────────────────────────────────────────────
// MAP form → API body
// ─────────────────────────────────────────────
function mapFormToApi(form) {
  return {
    name:    form.name.trim(),
    city:    form.city.trim(),
    address: form.address.trim(),
    location: { coordinates: [parseFloat(form.coordinates[0])||0, parseFloat(form.coordinates[1])||0] },
    price:   parseFloat(form.price),
    schedule: {
      slotDuration:    Number(form.slotDuration),
      dailyCapacity:   Number(form.dailyCapacity),
      patientsPerSlot: Number(form.capacityPerSlot),
      days: ALL_DAYS.map(day => {
        const entry = form.daysOfWeek.find(d => d.day === day);
        return {
          day,
          isActive: !!entry,
          open:  entry ? timeToMins(entry.open)  : 0,
          close: entry ? timeToMins(entry.close) : 1,
          breaks: entry ? entry.breaks.map(b => ({ start:timeToMins(b.start), end:timeToMins(b.end) })) : [],
          slotDuration:  entry?.slotDuration  ?? null,
          dailyCapacity: entry?.dailyCapacity ?? null,
          isDayLocked: false, isBookingLocked: false,
        };
      }),
    },
  };
}

// ─────────────────────────────────────────────
// ICONS
// ─────────────────────────────────────────────
function BackIcon()      { return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>; }
function SaveIcon()      { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>; }
function PlusIcon()      { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>; }
function TrashIcon()     { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>; }
function MapPinIcon()    { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>; }
function ClockIcon()     { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>; }
function DeleteBinIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>; }
function AlertIcon()     { return <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>; }

// ─────────────────────────────────────────────
// UI HELPERS
// ─────────────────────────────────────────────
function Section({ title, icon, children }) {
  return (
    <div className="ci-section">
      <div className="ci-section-label">
        <span className="ci-section-icon">{icon}</span>
        <h2 className="ci-section-title">{title}</h2>
      </div>
      <div className="ci-card">{children}</div>
    </div>
  );
}

function Field({ label, children, hint }) {
  return (
    <div className="ci-field">
      <label className="ci-field-label">{label}</label>
      {children}
      {hint && <span className="ci-field-hint">{hint}</span>}
    </div>
  );
}

// ─────────────────────────────────────────────
// DAY SCHEDULE ROW
// ─────────────────────────────────────────────
function calcSlots(open, close, slotDuration, breaks=[]) {
  const o = timeToMins(open), c = timeToMins(close);
  if (!slotDuration || o >= c) return 0;
  const breakMins = breaks.reduce((acc,b) => acc + Math.max(0, timeToMins(b.end)-timeToMins(b.start)), 0);
  return Math.floor((c-o-breakMins)/slotDuration);
}

function DayRow({ entry, globalSlotDuration, globalDailyCapacity, onUpdate, onRemove }) {
  const effectiveDuration = entry.slotDuration ?? globalSlotDuration;
  const autoSlots = calcSlots(entry.open, entry.close, effectiveDuration, entry.breaks);

  const addBreak    = () => onUpdate({ ...entry, breaks:[...entry.breaks,{start:"13:00",end:"14:00"}] });
  const updateBreak = (i,patch) => onUpdate({ ...entry, breaks:entry.breaks.map((b,idx)=>idx===i?{...b,...patch}:b) });
  const removeBreak = (i) => onUpdate({ ...entry, breaks:entry.breaks.filter((_,idx)=>idx!==i) });

  return (
    <div className="ci-day-row">
      <div className="ci-day-row-top">
        <span className="ci-day-badge">{SHORT_DAYS[entry.day]||entry.day}</span>
        <div className="ci-time-pair">
          <input className="ci-time-input" type="time" value={entry.open}
            onChange={e => onUpdate({...entry,open:e.target.value})}/>
          <span className="ci-time-arrow">→</span>
          <input className="ci-time-input" type="time" value={entry.close}
            onChange={e => onUpdate({...entry,close:e.target.value})}/>
        </div>
        <button className="ci-icon-btn ci-icon-btn--danger" onClick={onRemove} title="Remove day"><TrashIcon/></button>
      </div>

      <div className="ci-day-slot-controls">
        <div className="ci-day-slot-field">
          <label className="ci-day-slot-label">Session (min)</label>
          <input className="ci-input ci-input--sm" type="number" min={5} max={120}
            placeholder={`${globalSlotDuration} (global)`}
            value={entry.slotDuration??""}
            onChange={e => onUpdate({...entry,slotDuration:e.target.value===""?null:+e.target.value})}/>
        </div>
        <div className="ci-day-slot-field">
          <label className="ci-day-slot-label">Max slots/day</label>
          <div style={{display:"flex",gap:4,alignItems:"center"}}>
            <input className="ci-input ci-input--sm" type="number" min={1}
              placeholder={`${globalDailyCapacity} (global)`}
              value={entry.dailyCapacity??""}
              onChange={e => onUpdate({...entry,dailyCapacity:e.target.value===""?null:+e.target.value})}/>
            <button className="ci-autocalc-btn" type="button"
              onClick={() => onUpdate({...entry,dailyCapacity:autoSlots})}
              title={`Auto: ${autoSlots} slots`}>
              ⟳ {autoSlots}
            </button>
          </div>
        </div>
      </div>

      {entry.breaks.map((b,i) => (
        <div key={i} className="ci-break-row">
          <span className="ci-break-label">Break</span>
          <input className="ci-time-input ci-time-input--sm" type="time" value={b.start}
            onChange={e => updateBreak(i,{start:e.target.value})}/>
          <span className="ci-time-arrow">→</span>
          <input className="ci-time-input ci-time-input--sm" type="time" value={b.end}
            onChange={e => updateBreak(i,{end:e.target.value})}/>
          <button className="ci-icon-btn ci-icon-btn--danger" onClick={()=>removeBreak(i)}><TrashIcon/></button>
        </div>
      ))}
      <button className="ci-add-break-btn" onClick={addBreak}><PlusIcon/> Add break</button>
    </div>
  );
}

// ─────────────────────────────────────────────
// DELETE MODAL
// ─────────────────────────────────────────────
function DeleteConfirmModal({ clinicName, loading, onConfirm, onCancel }) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" onClick={e=>e.stopPropagation()}
        style={{maxWidth:420,padding:"32px 28px",textAlign:"center"}}>
        <div style={{marginBottom:16}}><AlertIcon/></div>
        <h2 style={{margin:"0 0 8px",fontSize:"1.15rem",color:"#111"}}>Delete this clinic?</h2>
        <p style={{color:"#64748b",fontSize:"0.88rem",margin:"0 0 24px",lineHeight:1.6}}>
          You're about to permanently delete <strong>"{clinicName}"</strong>.
          This will remove all associated schedule and booking data and <strong>cannot be undone</strong>.
        </p>
        <div style={{display:"flex",gap:10,justifyContent:"center"}}>
          <button className="btn-ghost" onClick={onCancel} disabled={loading} style={{flex:1}}>Cancel</button>
          <button onClick={onConfirm} disabled={loading}
            style={{flex:1,padding:"9px 18px",background:loading?"#fca5a5":"#ef4444",color:"#fff",border:"none",borderRadius:8,fontWeight:600,fontSize:"0.9rem",cursor:loading?"not-allowed":"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:6,transition:"background 0.2s"}}>
            {loading ? <><span className="spinner" style={{borderTopColor:"#fff"}}/> Deleting…</> : <><DeleteBinIcon/> Yes, delete</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────
export default function ClinicInfo() {
  const navigate = useNavigate();
  const { id }   = useParams();

  const {
    data: clinicData,
    isLoading: fetchLoading,
    isError,
    error: fetchErr,
  } = useGetClinicQuery(id);

  const [form,      setForm]      = useState(null);
  const [savedForm, setSavedForm] = useState(null);

  const [initialized, setInitialized] = useState(false);
  React.useEffect(() => {
    if (clinicData && !initialized) {
      const clinic = clinicData.clinic || clinicData;
      const mapped = mapApiToForm(clinic);
      setForm(mapped);
      setSavedForm(JSON.stringify(mapped));
      setInitialized(true);
    }
  }, [clinicData, initialized]);

  const [saveLoading,   setSaveLoading]   = useState(false);
  const [saveState,     setSaveState]     = useState("idle");
  const [saveError,     setSaveError]     = useState("");
  const [showDelete,    setShowDelete]    = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError,   setDeleteError]   = useState("");

  const isDirty = form ? JSON.stringify(form) !== savedForm : false;
  const set = useCallback((k,v) => setForm(f=>({...f,[k]:v})), []);

  // ── Days helpers ──
  const toggleAvailableDay = (day) => {
    const exists = form.daysOfWeek.find(d => d.day === day);
    if (exists) {
      set("availableDays", form.availableDays.filter(d=>d!==day));
      set("daysOfWeek",    form.daysOfWeek.filter(d=>d.day!==day));
    } else {
      set("availableDays", [...form.availableDays, day]);
      set("daysOfWeek",    [...form.daysOfWeek, {day,open:"09:00",close:"17:00",breaks:[]}]);
    }
  };
  const updateDayEntry = (day,patch) => set("daysOfWeek", form.daysOfWeek.map(d=>d.day===day?patch:d));
  const removeDayEntry = (day) => {
    set("availableDays", form.availableDays.filter(d=>d!==day));
    set("daysOfWeek",    form.daysOfWeek.filter(d=>d.day!==day));
  };

  // ── Save (PUT) ──
  const handleSave = async () => {
    const badDay = form.daysOfWeek.find(d => timeToMins(d.open) >= timeToMins(d.close));
    if (badDay) { setSaveError(`${badDay.day}: open time must be before close time.`); setSaveState("error"); return; }

    setSaveLoading(true); setSaveState("idle"); setSaveError("");
    try {
      const token = localStorage.getItem("token");
      const res   = await fetch(`https://shefaa-backend.vercel.app/api/clinic/${id}`, {
        method: "PUT",
        headers: { "Content-Type":"application/json", Authorization:`Bearer ${token}` },
        body: JSON.stringify(mapFormToApi(form)),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || `Error ${res.status}`);
      const updated = mapApiToForm(data?.clinic || data);
      setForm(updated);
      setSavedForm(JSON.stringify(updated));
      setSaveState("saved");
      setTimeout(() => setSaveState("idle"), 2500);
    } catch (err) {
      setSaveError(err.message || "Save failed.");
      setSaveState("error");
    } finally {
      setSaveLoading(false);
    }
  };

  // ── Delete ──
  const handleDelete = async () => {
    setDeleteLoading(true); setDeleteError("");
    try {
      const token = localStorage.getItem("token");
      const res   = await fetch(`https://shefaa-backend.vercel.app/api/clinic/${id}`, {
        method: "DELETE",
        headers: { Authorization:`Bearer ${token}` },
      });
      if (!res.ok) { const data = await res.json(); throw new Error(data?.message||`Error ${res.status}`); }
      navigate("/");
    } catch (err) {
      setDeleteError(err.message || "Delete failed. Please try again.");
      setDeleteLoading(false);
    }
  };

  // ── Loading / Error states ──
  if (fetchLoading || !initialized) {
    return (
      <div className="ci-root" style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100vh"}}>
        <p style={{color:"#64748b"}}>Loading clinic…</p>
      </div>
    );
  }

  if (isError || !form) {
    return (
      <div className="ci-root" style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100vh",gap:12}}>
        <p style={{color:"#ef4444"}}>⚠ {fetchErr?.data?.message || "Clinic not found."}</p>
        <button className="btn-ghost" onClick={()=>navigate(-1)}>← Go back</button>
      </div>
    );
  }

  const saveBtnLabel = saveLoading ? "Saving…" : saveState==="saved" ? "Saved ✓" : saveState==="error" ? "Retry save" : "Save";

  // Status badge — بس لو active أو rejected (مش pending)
  const STATUS_CFG = {
    active:   { bg:"#f0fdf4", text:"#15803d", dot:"#22c55e", label:"Active"   },
    rejected: { bg:"#fef2f2", text:"#b91c1c", dot:"#ef4444", label:"Rejected" },
  };
  const statusCfg = STATUS_CFG[form.status] || null;

  return (
    <div className="ci-root">

      {/* ── Header ── */}
      <div className="ci-header">
        <button className="ci-back-btn" onClick={()=>navigate(-1)}>
          <BackIcon/><span>Back</span>
        </button>
        <div className="ci-header-center">
          <div className="ci-header-name-row">
            <span className="ci-header-dot" style={{background:form.color}}/>
            <h1 className="ci-header-title">{form.name}</h1>
          </div>
          <div className="ci-header-badges">
            {statusCfg && (
              <span className="ci-status-badge" style={{background:statusCfg.bg,color:statusCfg.text}}>
                <span className="ci-status-dot" style={{background:statusCfg.dot}}/>{statusCfg.label}
              </span>
            )}
            <span className="ci-header-city">{form.city}</span>
          </div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          <button onClick={()=>{setDeleteError("");setShowDelete(true);}} title="Delete clinic"
            style={{display:"flex",alignItems:"center",gap:6,padding:"8px 14px",background:"#fef2f2",color:"#ef4444",border:"1.5px solid #fecaca",borderRadius:8,fontWeight:600,fontSize:"0.85rem",cursor:"pointer",whiteSpace:"nowrap"}}>
            <DeleteBinIcon/> Delete
          </button>
          <button
            className={`ci-save-btn${saveState==="saved"?" ci-save-btn--saved":saveState==="error"?" ci-save-btn--error":""}`}
            onClick={handleSave}
            disabled={!isDirty||saveLoading}
            style={{opacity:(!isDirty&&saveState==="idle")?0.45:1,cursor:(!isDirty&&saveState==="idle")?"not-allowed":"pointer"}}>
            {saveLoading?<span className="spinner" style={{width:14,height:14,borderTopColor:"#fff"}}/>:<SaveIcon/>}
            {saveBtnLabel}
          </button>
        </div>
      </div>

      {/* Notices */}
      {form.status==="rejected" && <div className="ci-notice ci-notice--error">❌ <strong>Rejected:</strong> {form.rejectionReason||"Please contact support."}</div>}
      {saveState==="error" && saveError && <div className="ci-notice ci-notice--error">⚠️ {saveError}</div>}

      <div className="ci-body">

        {/* ── Basic Info ── */}
        <Section title="Basic Information" icon={<MapPinIcon/>}>
          <Field label="Clinic name">
            <input className="ci-input" value={form.name} onChange={e=>set("name",e.target.value)} placeholder="Clinic name"/>
          </Field>
          <div className="ci-grid-2">
            <Field label="City">
              <input className="ci-input" value={form.city} onChange={e=>set("city",e.target.value)} placeholder="e.g. Cairo"/>
            </Field>
            <Field label="Consultation price (EGP)">
              <input className="ci-input" type="number" min={0} value={form.price} onChange={e=>set("price",+e.target.value)}/>
            </Field>
          </div>
          <Field label="Address">
            <input className="ci-input" value={form.address} onChange={e=>set("address",e.target.value)} placeholder="Street address"/>
          </Field>
          <div className="ci-grid-2">
            <Field label="Longitude" hint="Map coordinate">
              <input className="ci-input" type="number" step="0.0001" value={form.coordinates[0]}
                onChange={e=>set("coordinates",[+e.target.value,form.coordinates[1]])}/>
            </Field>
            <Field label="Latitude" hint="Map coordinate">
              <input className="ci-input" type="number" step="0.0001" value={form.coordinates[1]}
                onChange={e=>set("coordinates",[form.coordinates[0],+e.target.value])}/>
            </Field>
          </div>
        </Section>

        {/* ── Schedule ── */}
        <Section title="Schedule & Capacity" icon={<ClockIcon/>}>
          <Field label="Working days">
            <div className="ci-day-picker">
              {ALL_DAYS.map(d => (
                <button key={d}
                  className={`ci-day-pick-btn${form.availableDays.includes(d)?" active":""}`}
                  onClick={()=>toggleAvailableDay(d)}>
                  {SHORT_DAYS[d]}
                </button>
              ))}
            </div>
          </Field>
          {form.daysOfWeek.length > 0 && (
            <div className="ci-days-list">
              {form.daysOfWeek.map(entry => (
                <DayRow key={entry.day} entry={entry}
                  globalSlotDuration={form.slotDuration} globalDailyCapacity={form.dailyCapacity}
                  onUpdate={patch=>updateDayEntry(entry.day,patch)}
                  onRemove={()=>removeDayEntry(entry.day)}/>
              ))}
            </div>
          )}
          <div className="ci-grid-3">
            <Field label="Slot duration (min)">
              <input className="ci-input" type="number" min={5} max={120} value={form.slotDuration} onChange={e=>set("slotDuration",+e.target.value)}/>
            </Field>
            <Field label="Daily capacity">
              <input className="ci-input" type="number" min={1} value={form.dailyCapacity} onChange={e=>set("dailyCapacity",+e.target.value)}/>
            </Field>
            <Field label="Patients/slot">
              <input className="ci-input" type="number" min={1} value={form.capacityPerSlot} onChange={e=>set("capacityPerSlot",+e.target.value)}/>
            </Field>
          </div>
          <div className="ci-summary-row">
            <span className="ci-summary-pill" style={{background:form.color+"18",color:form.color}}>
              ~{form.dailyCapacity} slots/day · {form.slotDuration} min/session
            </span>
          </div>
        </Section>

        {/* ── Bottom Save ── */}
        <button
          className={`ci-save-bottom${saveState==="saved"?" ci-save-btn--saved":""}`}
          onClick={handleSave}
          disabled={!isDirty||saveLoading}
          style={{opacity:(!isDirty&&saveState==="idle")?0.45:1,cursor:(!isDirty&&saveState==="idle")?"not-allowed":"pointer"}}>
          {saveLoading?<span className="spinner" style={{width:14,height:14,borderTopColor:"#fff"}}/>:<SaveIcon/>}
          {saveState==="saved"?"Changes saved ✓":"Save clinic information"}
        </button>

        {deleteError && <div className="ci-notice ci-notice--error" style={{marginTop:0}}>⚠️ {deleteError}</div>}
      </div>

      {showDelete && (
        <DeleteConfirmModal
          clinicName={form.name}
          loading={deleteLoading}
          onConfirm={handleDelete}
          onCancel={()=>!deleteLoading&&setShowDelete(false)}/>
      )}
    </div>
  );
}