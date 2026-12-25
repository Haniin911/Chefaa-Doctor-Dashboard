import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  CalendarDays, CalendarClock, CheckCircle2, CheckCheck, AlertCircle, AlertTriangle,
  Ban, X, RefreshCw, Cake, User, UserRound, Droplet, Scale, Ruler, Mail, Phone,
  MapPin, Clock, CreditCard, Banknote, Building2, Pill, FlaskConical, ScanLine,
  ClipboardList, FileText, History, Inbox, Loader2, Pencil, PenLine, Plus, Save,
  Stethoscope, Activity, HeartPulse, ChevronDown, ChevronUp, ArrowLeft,
} from "lucide-react";
import { useGetAppointmentsQuery } from "../store/api";
import "../PageCss/Patient.css";

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function pad2(n) { return String(n).padStart(2, "0"); }
function todayISO() { const d=new Date(); return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`; }
function formatDateLabel(iso) { return new Date(iso).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"}); }
function nameToHue(name) { return name.split("").reduce((a,c)=>a+c.charCodeAt(0),0)%360; }
function getInitials(name) { return (name||"?").split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase(); }
// avatar colours stay inside the teal / green / blue range of the palette
function avatarBg(name) { return `hsl(${160 + (nameToHue(name) % 50)}, 45%, 36%)`; }

function Spin() { return <Loader2 className="pt-spin" size={15} />; }

// ─────────────────────────────────────────────
// ADDRESS HELPER — handles object { location, addressText } or plain string
// ─────────────────────────────────────────────
function resolveAddress(address) {
  if (!address) return null;
  if (typeof address === "object") {
    return address.addressText || address.location || null;
  }
  return address;
}

// ─────────────────────────────────────────────
// MANUAL API HELPERS
// ─────────────────────────────────────────────
const BASE = "https://shefaa-backend.vercel.app/api";
const authHdr = () => ({ "Content-Type":"application/json", Authorization:`Bearer ${localStorage.getItem("token")||""}` });

function buildRxPayload(apptId, { meds, labs, imaging, dx, nextVisit, notes }) {
  return { appointment:apptId, diagnosis:dx, medicines:meds.map(m=>({name:m.name,dosage:m.dose,frequency:m.freq,duration:m.dur})), labTests:labs, imaging, nextVisit, notes };
}
async function savePrescriptionAPI(apptId, data) {
  const res = await fetch(`${BASE}/appointments/prescription`,{ method:"POST", headers:authHdr(), body:JSON.stringify(buildRxPayload(apptId,data)) });
  const json = await res.json(); if(!res.ok) throw new Error(json.message||`HTTP ${res.status}`); return json;
}
async function updatePrescriptionAPI(apptId, data) {
  const res = await fetch(`${BASE}/appointments/${apptId}/updatePrescription`,{ method:"PATCH", headers:authHdr(), body:JSON.stringify(buildRxPayload(apptId,data)) });
  const json = await res.json(); if(!res.ok) throw new Error(json.message||`HTTP ${res.status}`); return json;
}
async function completeAppointmentAPI(apptId) {
  const res = await fetch(`${BASE}/appointments/${apptId}/complete`,{ method:"PATCH", headers:authHdr() });
  const json = await res.json(); if(!res.ok) throw new Error(json.message||`HTTP ${res.status}`); return json;
}
async function fetchPrescriptionAPI(apptId) {
  const res = await fetch(`${BASE}/appointments/${apptId}/getPrescription`,{ headers:authHdr() });
  const json = await res.json(); if(!res.ok) throw new Error(json.message||`HTTP ${res.status}`); return json.data;
}
async function fetchPreviousPrescriptionAPI(apptId) {
  const res = await fetch(`${BASE}/appointments/${apptId}/getPreviousPrescription`,{ headers:authHdr() });
  const json = await res.json(); if(!res.ok) throw new Error(json.message||`HTTP ${res.status}`); return json.data;
}
function normalizePrescription(apiRx) {
  if(!apiRx) return null;
  return { dx:apiRx.diagnosis||"", meds:(apiRx.medicines||[]).map(m=>({name:m.name,dose:m.dosage,freq:m.frequency,dur:m.duration})), labs:apiRx.labTests||[], imaging:apiRx.imaging||[], nextVisit:apiRx.nextVisit||"", notes:apiRx.notes||"" };
}

// ─────────────────────────────────────────────
// FILTER TODAY'S PAID APPOINTMENTS
// ─────────────────────────────────────────────
function filterTodayPaid(appointments = []) {
  const today = todayISO();
  return appointments.filter(a => {
    const isPaid = a.paymentStatus==="paid-at-clinic" || a.paymentStatus==="paid-online";
    return a.date?.slice(0,10)===today && isPaid;
  });
}

// ─────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────
function Toast({ message, type, onClose }) {
  useEffect(() => { const t=setTimeout(onClose,3500); return ()=>clearTimeout(t); }, [onClose]);
  return (
    <div className={`pt-toast pt-toast--${type}`} role="status">
      {type==="success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
      <span style={{flex:1}}>{message}</span>
      <button className="pt-toast__close" onClick={onClose} aria-label="Close"><X size={14} /></button>
    </div>
  );
}

// ─────────────────────────────────────────────
// DAY PROGRESS
// ─────────────────────────────────────────────
function DayProgress({ appointments }) {
  const total = appointments.length;
  const done  = appointments.filter(a=>a._sessionStatus==="completed").length;
  const pct   = total===0?0:Math.round((done/total)*100);
  return (
    <div className="pt-progress">
      <div className="pt-progress__meta">
        <span>{done} of {total} patients seen</span>
        <span className="pt-progress__pct">{pct}%</span>
      </div>
      <div className="pt-progress__track">
        <div className="pt-progress__fill" style={{width:`${pct}%`}}/>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// STATUS CONFIG
// ─────────────────────────────────────────────
const STATUS_LABEL = { completed:"Done", current:"In session", upcoming:"Waiting" };

// ─────────────────────────────────────────────
// APPOINTMENT ROW
// ─────────────────────────────────────────────
function AppointmentRow({ appt, isActive, onClick }) {
  const patient = appt.patient?.userId;
  const name    = patient?.name||"Unknown";
  const status  = STATUS_LABEL[appt._sessionStatus] ? appt._sessionStatus : "upcoming";
  return (
    <div className={`pt-row${isActive?" pt-row--active":""}${appt._sessionStatus==="completed"?" pt-row--done":""}`} onClick={onClick}>
      <div className="pt-avatar" style={{background:avatarBg(name)}}>
        {getInitials(name)}
        {appt.isFollowUp && <span className="pt-avatar__badge"><RefreshCw size={9} strokeWidth={2.6} /></span>}
      </div>
      <div className="pt-row__info">
        <div className="pt-row__name">{name}</div>
        <div className="pt-row__meta">
          <span className={`pt-tag ${appt.isFollowUp?"pt-tag--warn":"pt-tag--mint"}`}>{appt.isFollowUp?"Follow-up":"New"}</span>
          <span className="pt-row__demo">{[appt.patient?.age&&`${appt.patient.age}y`,appt.patient?.gender].filter(Boolean).join(" · ")}</span>
        </div>
      </div>
      <div className="pt-row__right">
        <div className="pt-row__time">{appt.timeChosed||appt.slotStart}</div>
        <span className={`pt-status pt-status--${status}`}>{STATUS_LABEL[status]}</span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ALERT BANNERS
// ─────────────────────────────────────────────
function Alert({ tone, Icon, title, items }) {
  const f=(items||[]).filter(c=>c&&c!=="None");
  if(!f.length) return null;
  return (
    <div className={`pt-alert pt-alert--${tone}`}>
      <Icon className="pt-alert__icon" size={18} strokeWidth={1.9} />
      <div>
        <div className="pt-alert__title">{title}</div>
        <div className="pt-tags">{f.map((c,i)=><span key={i} className={`pt-tag pt-tag--${tone}`}>{c}</span>)}</div>
      </div>
    </div>
  );
}
const ChronicAlert   = ({ conditions }) => <Alert tone="warn"   Icon={AlertTriangle} title="Chronic Conditions" items={conditions} />;
const AllergiesAlert = ({ allergies })  => <Alert tone="danger" Icon={Ban}           title="Allergies"          items={allergies} />;

// ─────────────────────────────────────────────
// VITALS BAR
// ─────────────────────────────────────────────
function VitalsBar({ patient }) {
  const pills=[
    patient?.age      &&{Icon:Cake,    label:"Age",   val:`${patient.age}y`},
    patient?.gender   &&{Icon:User,    label:"Gender",val:patient.gender},
    patient?.bloodType&&{Icon:Droplet, label:"Blood", val:patient.bloodType},
    patient?.weight   &&{Icon:Scale,   label:"Weight",val:`${patient.weight} kg`},
    patient?.height   &&{Icon:Ruler,   label:"Height",val:`${patient.height} cm`},
  ].filter(Boolean);
  if(!pills.length) return null;
  return (
    <div className="pt-vitals">
      {pills.map(({Icon,label,val},i)=>(
        <div key={i} className="pt-vital">
          <Icon size={14} strokeWidth={1.9} />
          <span className="pt-vital__label">{label}</span>
          <span className="pt-vital__val">{val}</span>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// RX SUMMARY (read-only)
// ─────────────────────────────────────────────
function Label({ Icon, children }) {
  return <div className="pt-label"><Icon size={14} strokeWidth={1.9} /> {children}</div>;
}

function RxSummary({ rx }) {
  if(!rx) return <div className="pt-state"><ClipboardList size={30} strokeWidth={1.5} /><p className="pt-state__title">No prescription saved</p></div>;
  return (
    <div className="pt-rx">
      {rx.dx&&<div className="pt-rx__dx"><div className="pt-rx__dx-label">Diagnosis</div><div className="pt-rx__dx-val">{rx.dx}</div></div>}
      {rx.meds?.length>0&&<div><Label Icon={Pill}>Medications</Label>{rx.meds.map((m,i)=><div key={i} className="pt-med"><div><div className="pt-med__name">{m.name}</div><div className="pt-med__dose">{[m.dose,m.freq].filter(Boolean).join(" · ")}</div></div>{m.dur&&<span className="pt-med__dur">{m.dur}</span>}</div>)}</div>}
      {rx.labs?.length>0&&<div><Label Icon={FlaskConical}>Lab Tests</Label><div className="pt-tags">{rx.labs.map((l,i)=><span key={i} className="pt-tag pt-tag--mint">{l}</span>)}</div></div>}
      {rx.imaging?.length>0&&<div><Label Icon={ScanLine}>Imaging</Label><div className="pt-tags">{rx.imaging.map((l,i)=><span key={i} className="pt-tag pt-tag--warn">{l}</span>)}</div></div>}
      {rx.nextVisit&&<div className="pt-next"><span className="pt-next__icon"><CalendarClock size={18} /></span><div><div className="pt-next__label">Next Visit</div><div className="pt-next__val">{rx.nextVisit}</div></div></div>}
      {rx.notes&&<div><Label Icon={FileText}>Notes</Label><p className="pt-rx__notes">{rx.notes}</p></div>}
    </div>
  );
}

// ─────────────────────────────────────────────
// PATIENT INFO PANEL
// ─────────────────────────────────────────────
function InfoBox({ Icon, title, children }) {
  return (
    <div className="pt-box">
      <div className="pt-box__head"><Icon size={15} strokeWidth={1.9} /> {title}</div>
      {children}
    </div>
  );
}

function PatientInfoPanel({ appt }) {
  const patient=appt.patient?.userId, pd=appt.patient||{};

  // address may be an object { location, addressText } — extract text safely
  const addressVal = resolveAddress(pd.address);

  const bioFields=[{Icon:Cake,label:"Age",value:pd.age?`${pd.age}y`:null},{Icon:User,label:"Gender",value:pd.gender||null},{Icon:Droplet,label:"Blood",value:pd.bloodType||null,highlight:true},{Icon:Scale,label:"Weight",value:pd.weight?`${pd.weight} kg`:null},{Icon:Ruler,label:"Height",value:pd.height?`${pd.height} cm`:null}];
  const contactFields=[{Icon:User,label:"Name",value:patient?.name},{Icon:Mail,label:"Email",value:patient?.email},{Icon:Phone,label:"Phone",value:patient?.phoneNumber},{Icon:MapPin,label:"Address",value:addressVal}];
  const chronic=(pd.chronicConditions||[]).filter(c=>c&&c!=="None");
  const allergies=(pd.allergies||[]).filter(a=>a&&a!=="None");
  const apptFields=[{Icon:CalendarDays,label:"Date",value:new Date(appt.date).toLocaleDateString("en-GB")},{Icon:Clock,label:"Time",value:`${appt.slotStart}${appt.slotEnd?` – ${appt.slotEnd}`:""}`},{Icon:CreditCard,label:"Payment",value:appt.paymentStatus},{Icon:Banknote,label:"Method",value:appt.paymentOption},appt.clinic?.name&&{Icon:Building2,label:"Clinic",value:appt.clinic.name}].filter(Boolean);
  return (
    <div className="pt-info">
      <InfoBox Icon={UserRound} title="Contact & Identity">
        <div className="pt-grid">{contactFields.map(({Icon,label,value},i)=><div key={i} className="pt-grid__item"><Icon className="pt-grid__icon" size={16} strokeWidth={1.8} /><div><div className="pt-grid__label">{label}</div>{value?<div className="pt-grid__val">{value}</div>:<div className="pt-grid__empty">—</div>}</div></div>)}</div>
      </InfoBox>
      <InfoBox Icon={Activity} title="Bio Metrics">
        <div className="pt-bio">{bioFields.map(({Icon,label,value,highlight},i)=><div key={i} className={`pt-bio__item${highlight&&value?" pt-bio__item--hl":""}`}><Icon size={17} strokeWidth={1.8} /><span className="pt-bio__label">{label}</span>{value?<span className="pt-bio__val">{value}</span>:<span className="pt-grid__empty">—</span>}</div>)}</div>
      </InfoBox>
      <InfoBox Icon={HeartPulse} title="Medical History">
        <div className="pt-med-sec"><Label Icon={AlertTriangle}>Chronic Conditions</Label>{chronic.length>0?<div className="pt-tags">{chronic.map((c,i)=><span key={i} className="pt-tag pt-tag--warn">{c}</span>)}</div>:<span className="pt-none">None reported</span>}</div>
        <div className="pt-divider"/>
        <div className="pt-med-sec"><Label Icon={Ban}>Allergies</Label>{allergies.length>0?<div className="pt-tags">{allergies.map((a,i)=><span key={i} className="pt-tag pt-tag--danger">{a}</span>)}</div>:<span className="pt-none">None reported</span>}</div>
      </InfoBox>
      <InfoBox Icon={ClipboardList} title="Appointment Details">
        <div className="pt-grid">{apptFields.map(({Icon,label,value},i)=><div key={i} className="pt-grid__item"><Icon className="pt-grid__icon" size={16} strokeWidth={1.8} /><div><div className="pt-grid__label">{label}</div><div className="pt-grid__val" style={{textTransform:"capitalize"}}>{value}</div></div></div>)}</div>
      </InfoBox>
    </div>
  );
}

// ─────────────────────────────────────────────
// PREVIOUS RX PANEL
// ─────────────────────────────────────────────
function PreviousRxPanel({ apptId }) {
  const [prevRx,setPrevRx]=useState(null);
  const [loading,setLoading]=useState(true);
  const [expanded,setExpanded]=useState(false);
  useEffect(()=>{
    if(!apptId) return;
    setLoading(true);
    fetchPreviousPrescriptionAPI(apptId).then(d=>setPrevRx(normalizePrescription(d))).catch(()=>setPrevRx(null)).finally(()=>setLoading(false));
  },[apptId]);
  if(loading) return <div className="pt-prev"><div className="pt-prev__head"><History size={16} /><span>Previous Prescription</span><span className="pt-prev__hint">Loading…</span></div></div>;
  if(!prevRx)  return <div className="pt-prev"><div className="pt-prev__head"><Inbox size={16} /><span>Previous Prescription</span><span className="pt-prev__hint">None found</span></div></div>;
  return (
    <div className="pt-prev">
      <div className="pt-prev__head pt-prev__head--link" onClick={()=>setExpanded(v=>!v)}>
        <History size={16} /><span>Previous Prescription</span>
        {prevRx.dx&&<span className="pt-prev__dx">{prevRx.dx}</span>}
        <span className="pt-prev__chev">{expanded?<ChevronUp size={16} />:<ChevronDown size={16} />}</span>
      </div>
      {expanded&&<div className="pt-prev__body"><RxSummary rx={prevRx}/></div>}
    </div>
  );
}

// ─────────────────────────────────────────────
// SESSION VIEW
// ─────────────────────────────────────────────
function SessionView({ appt, prescriptions, onOpenPrescription, onComplete, isCompleting, isCompleted }) {
  const patient=appt.patient?.userId, pd=appt.patient||{};
  const name=patient?.name||"Unknown";
  const rx=prescriptions[appt._id];
  const tabs=[["rx","Prescription",Pill],["info","Patient Info",UserRound],...(appt.isFollowUp?[["prev","Previous Rx",History]]:[])];
  const [tab,setTab]=useState("rx");
  return (
    <div className="pt-session">
      <div className="pt-session__hdr">
        <div className="pt-session__avatar" style={{background:avatarBg(name)}}>{getInitials(name)}</div>
        <div className="pt-session__who">
          <div className="pt-session__name">{name}</div>
          <div className="pt-session__sub">{[pd.age&&`${pd.age}y`,pd.gender,appt.timeChosed||appt.slotStart,appt.clinic?.name].filter(Boolean).join(" · ")}</div>
          {patient?.phoneNumber&&<div className="pt-session__phone"><Phone size={12} /> {patient.phoneNumber}</div>}
          <div className="pt-badges">
            {isCompleted&&<span className="pt-badge pt-badge--done"><CheckCheck size={12} /> Completed</span>}
            {appt.isFollowUp&&<span className="pt-badge pt-badge--follow"><RefreshCw size={11} /> Follow-up</span>}
          </div>
        </div>
      </div>
      {(pd.chronicConditions?.filter(c=>c&&c!=="None").length>0||pd.allergies?.filter(a=>a&&a!=="None").length>0)&&(
        <div className="pt-alerts"><ChronicAlert conditions={pd.chronicConditions}/><AllergiesAlert allergies={pd.allergies}/></div>
      )}
      <VitalsBar patient={pd}/>
      <div className="pt-pills">{tabs.map(([id,label,Icon])=><button key={id} className={`pt-pill${tab===id?" pt-pill--active":""}`} onClick={()=>setTab(id)}><Icon size={15} strokeWidth={1.9} /> {label}</button>)}</div>
      <div className="pt-body">
        {tab==="rx"&&(
          <>
            {rx?(
              <><div className="pt-saved"><span><CheckCircle2 size={16} /> Prescription saved</span><button className="pt-btn pt-btn--link" onClick={onOpenPrescription}><Pencil size={13} /> Edit</button></div><RxSummary rx={rx}/></>
            ):(
              <div className="pt-state pt-state--lg"><span className="pt-state__ring"><ClipboardList size={28} strokeWidth={1.6} /></span><p className="pt-state__title">No prescription written yet</p><button className="pt-btn pt-btn--primary" onClick={onOpenPrescription}><PenLine size={16} /> Write Prescription</button></div>
            )}
            {!isCompleted&&<div className="pt-complete"><button className="pt-btn pt-btn--complete" onClick={onComplete} disabled={isCompleting}>{isCompleting?<><Spin /> Completing…</>:<><CheckCircle2 size={17} /> Mark as Completed</>}</button><p className="pt-complete__hint">Marks this appointment as done and moves it to completed.</p></div>}
          </>
        )}
        {tab==="info"&&<PatientInfoPanel appt={appt}/>}
        {tab==="prev"&&appt.isFollowUp&&<PreviousRxPanel apptId={appt._id}/>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// PRESCRIPTION MODAL
// ─────────────────────────────────────────────
function PrescriptionModal({ appt, saved, onSave, onClose, isSaving, isCompleted }) {
  const pd=appt.patient||{}, patient=appt.patient?.userId, name=patient?.name||"Unknown";
  const overlayRef=useRef();
  const [meds,setMeds]=useState(saved?.meds||[]);
  const [labs,setLabs]=useState(saved?.labs||[]);
  const [imaging,setImaging]=useState(saved?.imaging||[]);
  const [dx,setDx]=useState(saved?.dx||"");
  const [nextVisit,setNextVisit]=useState(saved?.nextVisit||"");
  const [notes,setNotes]=useState(saved?.notes||"");
  const [newMed,setNewMed]=useState({name:"",dose:"",freq:"",dur:""});
  const [newLab,setNewLab]=useState("");
  const [newImg,setNewImg]=useState("");
  const addMed=()=>{ if(!newMed.name.trim()) return; setMeds(m=>[...m,{...newMed}]); setNewMed({name:"",dose:"",freq:"",dur:""}); };
  const addLab=()=>{ if(!newLab.trim()) return; setLabs(l=>[...l,newLab.trim()]); setNewLab(""); };
  const addImg=()=>{ if(!newImg.trim()) return; setImaging(l=>[...l,newImg.trim()]); setNewImg(""); };
  return (
    <div className="pt-overlay" ref={overlayRef} onClick={e=>e.target===overlayRef.current&&onClose()}>
      <div className="pt-modal" role="dialog" aria-modal="true">
        <div className="pt-modal__head">
          <div className="pt-modal__who">
            <div className="pt-avatar pt-avatar--lg" style={{background:avatarBg(name)}}>{getInitials(name)}</div>
            <div>
              <div className="pt-modal__title">{isCompleted?"Edit Prescription":"New Prescription"}</div>
              <div className="pt-modal__sub">{name} · {appt.timeChosed||appt.slotStart}</div>
            </div>
          </div>
          <button className="pt-modal__close" onClick={onClose} aria-label="Close"><X size={17} /></button>
        </div>

        <div className="pt-modal__body">
          <ChronicAlert conditions={pd.chronicConditions}/>
          <AllergiesAlert allergies={pd.allergies}/>
          {appt.clinic?.name&&<div className="pt-strip"><Building2 size={16} /><strong>{appt.clinic.name}</strong>{appt.clinic.address&&<span>· {resolveAddress(appt.clinic.address)}</span>}</div>}

          <div><Label Icon={Stethoscope}>Diagnosis</Label><input className="pt-input" placeholder="Enter diagnosis…" value={dx} onChange={e=>setDx(e.target.value)}/></div>

          <div>
            <Label Icon={Pill}>Medications</Label>
            {meds.map((m,i)=>(
              <div key={i} className="pt-saved-med">
                <div><div className="pt-med__name">{m.name}</div><div className="pt-med__dose">{[m.dose,m.freq,m.dur].filter(Boolean).join(" · ")}</div></div>
                <button className="pt-btn pt-btn--icon" aria-label="Remove" onClick={()=>setMeds(p=>p.filter((_,j)=>j!==i))}><X size={14} /></button>
              </div>
            ))}
            <div className="pt-med-grid">
              <input className="pt-input" placeholder="Drug name *" value={newMed.name} onChange={e=>setNewMed(p=>({...p,name:e.target.value}))}/>
              <input className="pt-input" placeholder="Dose" value={newMed.dose} onChange={e=>setNewMed(p=>({...p,dose:e.target.value}))}/>
              <input className="pt-input" placeholder="Frequency" value={newMed.freq} onChange={e=>setNewMed(p=>({...p,freq:e.target.value}))}/>
              <input className="pt-input" placeholder="Duration" value={newMed.dur} onChange={e=>setNewMed(p=>({...p,dur:e.target.value}))}/>
              <button className="pt-btn pt-btn--soft" onClick={addMed}><Plus size={15} /> Add</button>
            </div>
          </div>

          <div>
            <Label Icon={FlaskConical}>Lab Tests</Label>
            {labs.length>0&&<div className="pt-tags pt-tags--mb">{labs.map((l,i)=><span key={i} className="pt-tag pt-tag--mint">{l}<button className="pt-tag__x" aria-label="Remove" onClick={()=>setLabs(a=>a.filter((_,j)=>j!==i))}><X size={12} /></button></span>)}</div>}
            <div className="pt-inline"><input className="pt-input" placeholder="e.g. CBC, HbA1c…" value={newLab} onChange={e=>setNewLab(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addLab()}/><button className="pt-btn pt-btn--soft" onClick={addLab}>Add</button></div>
          </div>

          <div>
            <Label Icon={ScanLine}>Imaging / Radiology</Label>
            {imaging.length>0&&<div className="pt-tags pt-tags--mb">{imaging.map((l,i)=><span key={i} className="pt-tag pt-tag--warn">{l}<button className="pt-tag__x" aria-label="Remove" onClick={()=>setImaging(a=>a.filter((_,j)=>j!==i))}><X size={12} /></button></span>)}</div>}
            <div className="pt-inline"><input className="pt-input" placeholder="e.g. Chest X-ray…" value={newImg} onChange={e=>setNewImg(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addImg()}/><button className="pt-btn pt-btn--soft" onClick={addImg}>Add</button></div>
          </div>

          <div><Label Icon={CalendarClock}>Next Visit</Label><input className="pt-input" placeholder="e.g. 2 weeks, 1 month…" value={nextVisit} onChange={e=>setNextVisit(e.target.value)}/></div>
          <div><Label Icon={FileText}>Doctor Notes</Label><textarea className="pt-input pt-textarea" placeholder="Additional notes…" value={notes} onChange={e=>setNotes(e.target.value)}/></div>
        </div>

        <div className="pt-modal__foot">
          <button className="pt-btn pt-btn--ghost" onClick={onClose}>Cancel</button>
          <button className="pt-btn pt-btn--primary" onClick={()=>onSave({meds,labs,imaging,dx,nextVisit,notes})} disabled={isSaving}>
            {isSaving?<><Spin /> Saving…</>:<><Save size={16} /> {isCompleted?"Update":"Save Prescription"}</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────
export default function PatientsPage() {
  const { data: apptData, isLoading, isError, refetch } = useGetAppointmentsQuery();
  const rawAppointments = apptData?.data || [];

  const [sessionMap, setSessionMap] = useState({});

  const appointments = filterTodayPaid(rawAppointments).map(a => ({
    ...a,
    _sessionStatus: sessionMap[a._id] ?? a.status ?? "upcoming",
  }));

  const [activeApptId,  setActiveApptId]  = useState(null);
  const [prescriptions, setPrescriptions] = useState({});
  const [isSaving,      setIsSaving]      = useState(false);
  const [isCompleting,  setIsCompleting]  = useState(false);
  const [modalApptId,   setModalApptId]   = useState(null);
  const [leftTab,       setLeftTab]       = useState("upcoming");
  const [toast,         setToast]         = useState(null);
  const [isMobile,      setIsMobile]      = useState(window.innerWidth<=900);

  useEffect(()=>{ const fn=()=>setIsMobile(window.innerWidth<=900); window.addEventListener("resize",fn); return ()=>window.removeEventListener("resize",fn); },[]);

  const showToast = (message, type="success") => setToast({message,type});

  const upcoming  = appointments.filter(a=>a._sessionStatus!=="completed");
  const completed = appointments.filter(a=>a._sessionStatus==="completed");
  const activeAppt = appointments.find(a=>a._id===activeApptId)||null;
  const modalAppt  = modalApptId ? appointments.find(a=>a._id===modalApptId) : null;

  const handleSelectAppointment = useCallback(async (appt) => {
    setActiveApptId(appt._id);
    if(appt._sessionStatus==="completed" && !prescriptions[appt._id]) {
      try { const rx=await fetchPrescriptionAPI(appt._id); setPrescriptions(p=>({...p,[appt._id]:normalizePrescription(rx)})); } catch(_){}
    }
  },[prescriptions]);

  const handleSavePrescription = async (apptId, data) => {
    setIsSaving(true);
    try { await savePrescriptionAPI(apptId,data); setPrescriptions(p=>({...p,[apptId]:data})); setModalApptId(null); showToast("Prescription saved!"); }
    catch(err){ showToast(err.message,"error"); }
    finally{ setIsSaving(false); }
  };

  const handleUpdatePrescription = async (apptId, data) => {
    setIsSaving(true);
    try { await updatePrescriptionAPI(apptId,data); setPrescriptions(p=>({...p,[apptId]:data})); setModalApptId(null); showToast("Prescription updated!"); }
    catch(err){ showToast(err.message,"error"); }
    finally{ setIsSaving(false); }
  };

  const handleCompleteAppointment = async (apptId) => {
    setIsCompleting(true);
    try {
      await completeAppointmentAPI(apptId);
      try { const rx=await fetchPrescriptionAPI(apptId); setPrescriptions(p=>({...p,[apptId]:normalizePrescription(rx)})); } catch(_){}
      setSessionMap(prev=>({...prev,[apptId]:"completed"}));
      setActiveApptId(null);
      setLeftTab("completed");
      showToast("Appointment completed!");
    } catch(err){ showToast(err.message,"error"); }
    finally{ setIsCompleting(false); }
  };

  const isCompletedModal = modalAppt?._sessionStatus==="completed";
  const showLeft  = !isMobile||!activeApptId;
  const showRight = !isMobile||!!activeApptId;
  const listToShow = leftTab==="upcoming" ? upcoming : completed;

  return (
    <div className="pt-page">
      {toast&&<Toast message={toast.message} type={toast.type} onClose={()=>setToast(null)}/>}

      {modalAppt&&(
        <PrescriptionModal
          appt={modalAppt} saved={prescriptions[modalAppt._id]}
          onSave={data=>isCompletedModal?handleUpdatePrescription(modalAppt._id,data):handleSavePrescription(modalAppt._id,data)}
          onClose={()=>setModalApptId(null)} isSaving={isSaving} isCompleted={isCompletedModal}
        />
      )}

      <div className="pt-header">
        <div>
          <h1 className="pt-header__title">Today's Patients</h1>
          <div className="pt-header__date"><CalendarDays size={15} /> {formatDateLabel(new Date().toISOString())}</div>
        </div>
        <div className="pt-header__stats">
          <div className="pt-header__stat"><span className="pt-dot pt-dot--wait"/>{upcoming.length} upcoming</div>
          <div className="pt-header__stat"><span className="pt-dot pt-dot--done"/>{completed.length} done</div>
        </div>
      </div>

      <div className="pt-layout">
        {showLeft&&(
          <div className="pt-left">
            <div className="pt-tabs">
              <button className={`pt-tab${leftTab==="upcoming"?" pt-tab--active":""}`} onClick={()=>setLeftTab("upcoming")}>Upcoming<span className="pt-tab__count">{upcoming.length}</span></button>
              <button className={`pt-tab${leftTab==="completed"?" pt-tab--active":""}`} onClick={()=>setLeftTab("completed")}>Completed<span className="pt-tab__count">{completed.length}</span></button>
            </div>
            {appointments.length>0&&<DayProgress appointments={appointments}/>}
            <div className="pt-list">
              {isLoading?(
                <div className="pt-state"><Spin /><p className="pt-state__title">Loading appointments…</p></div>
              ):isError?(
                <div className="pt-state"><AlertTriangle size={28} strokeWidth={1.6} /><p className="pt-state__title">Failed to load</p><button className="pt-btn pt-btn--ghost pt-btn--sm" onClick={refetch}>Retry</button></div>
              ):listToShow.length===0?(
                <div className="pt-state">{leftTab==="upcoming"?<Inbox size={28} strokeWidth={1.6} />:<CheckCircle2 size={28} strokeWidth={1.6} />}<p className="pt-state__title">{leftTab==="upcoming"?"No upcoming appointments":"No completed appointments yet"}</p></div>
              ):(
                listToShow.map(appt=><AppointmentRow key={appt._id} appt={appt} isActive={activeApptId===appt._id} onClick={()=>handleSelectAppointment(appt)}/>)
              )}
            </div>
          </div>
        )}

        {showRight&&(
          <div className="pt-right">
            {isMobile&&activeApptId&&<button className="pt-back" onClick={()=>setActiveApptId(null)}><ArrowLeft size={16} /> Back to list</button>}
            {activeAppt?(
              <SessionView
                appt={activeAppt} prescriptions={prescriptions}
                onOpenPrescription={()=>setModalApptId(activeAppt._id)}
                onComplete={()=>handleCompleteAppointment(activeAppt._id)}
                isCompleting={isCompleting}
                isCompleted={activeAppt._sessionStatus==="completed"}
              />
            ):!isMobile&&(
              <div className="pt-empty">
                <span className="pt-empty__ring"><Stethoscope size={32} strokeWidth={1.6} /></span>
                <p className="pt-empty__title">Select a patient to begin</p>
                <p className="pt-empty__sub">{leftTab==="completed"?"View completed sessions and their prescriptions":"Showing today's paid appointments"}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}