import React, { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Plus, Minus, Trash2, Camera, Save, FileText, ExternalLink,
  AlertTriangle, Check, Loader2,
} from "lucide-react";
import { useGetDoctorProfileQuery, useUpdateDoctorProfileMutation } from "../store/api";
import "../PageCss/Tokens.css";
import "../PageCss/EditProfile.css";

// ─────────────────────────────────────────────
// SECTION WRAPPER
// ─────────────────────────────────────────────
function Section({ title, children }) {
  return (
    <div className="epg-section">
      <h2 className="epg-section__title">{title}</h2>
      <div className="epg-card">{children}</div>
    </div>
  );
}

// ─────────────────────────────────────────────
// FORM FIELD
// ─────────────────────────────────────────────
function Field({ label, children, hint }) {
  return (
    <div className="epg-field">
      <label className="epg-field__label">{label}</label>
      {children}
      {hint && <span className="epg-field__hint">{hint}</span>}
    </div>
  );
}

// ─────────────────────────────────────────────
// PAGE HEADER
// ─────────────────────────────────────────────
function PageHeader({ sub, onBack }) {
  return (
    <div className="epg-header">
      <button className="epg-back" onClick={onBack} aria-label="Back">
        <ArrowLeft size={18} />
      </button>
      <div>
        <h1 className="epg-title">Edit Profile</h1>
        <p className="epg-sub">{sub}</p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// SKELETON LOADER
// ─────────────────────────────────────────────
function SkeletonLoader() {
  return (
    <div className="epg-skel-wrap">
      <div className="epg-skel epg-skel--avatar" />
      <div className="epg-skel epg-skel--line epg-skel--long" />
      <div className="epg-skel epg-skel--line epg-skel--short" />
      <div className="epg-skel epg-skel--line epg-skel--long" />
      <div className="epg-skel epg-skel--line epg-skel--medium" />
      <div className="epg-skel epg-skel--line epg-skel--long" />
      <div className="epg-skel epg-skel--line epg-skel--short" />
    </div>
  );
}

// ─────────────────────────────────────────────
// MAP API RESPONSE → form shape
// ─────────────────────────────────────────────
function mapProfileToForm(data) {
  const user = data.userId || {};
  return {
    name:                   user.name               || data.name               || "",
    email:                  user.email              || data.email              || "",
    specialization:         data.specialization     || "",
    gender:                 data.gender             || "",
    age:                    data.age                || "",
    yearsOfExperience:      data.yearsOfExperience  || 0,
    about:                  data.about              || "",
    degrees:                data.degrees            || [],
    videoConsultationPrice: data.videoConsultationPrice  || 0,
    clinicConsultationPrice:data.clinicConsultationPrice || 0,
    paymentOption:          data.paymentOption      || "in_clinic",
    prePaymentNumbers:      data.prePaymentNumbers  || [],
    contactNumber:          data.contactNumber      || "",
    image:                  data.image              || "",
    // imageFile is never in Redux — always starts null
    imageFile:              null,
  };
}

// ─────────────────────────────────────────────
// EDIT PROFILE PAGE
// ─────────────────────────────────────────────
export default function EditProfile() {
  const navigate = useNavigate();

  // GET — RTK Query. بيتعمل fetch تلقائي أول ما الكومبوننت يركب،
  // وبيتعمل cache، ومفيش useEffect يدوي ولا dispatch.
  const { data: profileData } = useGetDoctorProfileQuery();

  // UPDATE — mutation hook. بيرجع [trigger, { isLoading, error }]
  const [
    updateDoctorProfile,
    { isLoading: updateLoading, error: updateErrorObj },
  ] = useUpdateDoctorProfileMutation();

  // رسالة الخطأ كنص بسيط (نفس شكل updateError القديم)
  const updateError = updateErrorObj
    ? updateErrorObj.data?.message || updateErrorObj.error || "Something went wrong"
    : null;

  // membershipPdf كان جاي من user/doctor/data في الريدكس القديم
  const membershipPdf =
    profileData?.membershipPdf ||
    profileData?.doctor?.membershipPdf ||
    profileData?.data?.membershipPdf ||
    "";

  const [form,      setForm]      = useState(null);   // null = not loaded yet
  const [isDirty,   setIsDirty]   = useState(false);  // unsaved changes flag
  const [saved,     setSaved]     = useState(false);
  const [newDegree, setNewDegree] = useState("");
  const [newPhone,  setNewPhone]  = useState("");
  const [imagePreview, setImagePreview] = useState(null); // local blob URL for preview
  const fileRef = useRef(null);

  // ── Sync form when server data arrives / updates ──
  //    لكن من غير ما نمسح أي تعديلات محلية لسه متحفظتش (isDirty)
  useEffect(() => {
    if (!profileData) return;
    if (!form || !isDirty) {
      setForm(mapProfileToForm(profileData));
      setImagePreview(null); // reset preview when fresh data arrives
    }
  }, [profileData]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─────────────────────────────────────────────
  // Helpers
  // ─────────────────────────────────────────────
  const set = useCallback((key, val) => {
    setForm(f => ({ ...f, [key]: val }));
    setIsDirty(true);
  }, []);

  // Image selection — store the File object + create a local preview URL
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    // Revoke previous blob URL to avoid memory leaks
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    const preview = URL.createObjectURL(file);
    setImagePreview(preview);
    setForm(f => ({ ...f, imageFile: file }));
    setIsDirty(true);
  };

  // Clean up blob URL on unmount
  useEffect(() => {
    return () => { if (imagePreview) URL.revokeObjectURL(imagePreview); };
  }, [imagePreview]);

  // Degrees
  const addDegree = () => {
    if (!newDegree.trim()) return;
    set("degrees", [...form.degrees, newDegree.trim()]);
    setNewDegree("");
  };
  const removeDegree = (i) =>
    set("degrees", form.degrees.filter((_, idx) => idx !== i));

  // Pre-payment numbers
  const addPhone = () => {
    if (!newPhone.trim()) return;
    set("prePaymentNumbers", [...form.prePaymentNumbers, newPhone.trim()]);
    setNewPhone("");
  };
  const removePhone = (i) =>
    set("prePaymentNumbers", form.prePaymentNumbers.filter((_, idx) => idx !== i));

  // ── Save ──
  const handleSave = async () => {
    // Build a FormData so we can send the image file if one was selected
    const formData = new FormData();

    // Text fields
    formData.append("name",                    form.name);
    formData.append("specialization",          form.specialization);
    formData.append("yearsOfExperience",       form.yearsOfExperience);
    formData.append("about",                   form.about);
    formData.append("age",                     form.age);
    formData.append("paymentOption",           form.paymentOption);
    formData.append("gender",                  form.gender);
    formData.append("contactNumber",           form.contactNumber);
    formData.append("videoConsultationPrice",  form.videoConsultationPrice);
    formData.append("clinicConsultationPrice", form.clinicConsultationPrice);

    // Arrays — send as JSON strings (parse on backend) or repeat keys
    form.degrees.forEach(d => formData.append("degrees[]", d));
    form.prePaymentNumbers.forEach(p => formData.append("prePaymentNumbers[]", p));

    // Image file — only append if user picked a new one
    if (form.imageFile) {
      formData.append("image", form.imageFile);
    }

    try {
      await updateDoctorProfile(formData).unwrap();
      setIsDirty(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      // الخطأ هيظهر تلقائي عبر updateError (مأخوذ من updateErrorObj)
      // مفيش حاجة تانية مطلوبة هنا
    }
  };

  // ── Warn before leaving with unsaved changes ──
  useEffect(() => {
    const handler = (e) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  // ── Loading state ──
  if (!form) return (
    <div className="epg-page">
      <PageHeader sub="Loading your information…" onBack={() => navigate(-1)} />
      <div className="epg-body"><SkeletonLoader /></div>
    </div>
  );

  // The image to show: local preview takes priority, then server URL, then nothing
  const displayImage = imagePreview || form.image || null;

  // ─────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────
  return (
    <div className="epg-page">
      <PageHeader sub="Update the information patients see" onBack={() => navigate(-1)} />

      {updateError && (
        <div className="epg-banner" role="alert">
          <AlertTriangle size={18} /> {updateError} — your changes were not saved.
        </div>
      )}

      <div className="epg-body">

        {/* ── Avatar ── */}
        <div className="epg-avatar-card">
          <div className="epg-avatar">
            {displayImage ? (
              <img src={displayImage} alt="avatar" className="epg-avatar__img" />
            ) : (
              <svg viewBox="0 0 80 80" fill="none" className="epg-avatar__img">
                <circle cx="40" cy="40" r="40" fill="#0b6f62" />
                <circle cx="40" cy="28" r="13" fill="#fff" />
                <ellipse cx="40" cy="62" rx="20" ry="14" fill="#fff" />
              </svg>
            )}
            <button className="epg-avatar__camera" aria-label="Change photo" onClick={() => fileRef.current?.click()}>
              <Camera size={15} />
            </button>
            <input ref={fileRef} type="file" accept="image/*"
              style={{ display: "none" }} onChange={handleImageChange} />
          </div>
          <div className="epg-avatar__info">
            <p className="epg-avatar__name">{form.name}</p>
            <p className="epg-avatar__spec">{form.specialization}</p>
            <button className="epg-avatar__change" onClick={() => fileRef.current?.click()}>
              Change photo
            </button>
          </div>
        </div>

        {/* ── Basic Info ── */}
        <Section title="Basic Information">
          <div className="epg-grid2">
            <Field label="Full name">
              <input className="epg-input" value={form.name}
                onChange={e => set("name", e.target.value)} placeholder="Dr. Full Name" />
            </Field>
            <Field label="Specialization">
              <input className="epg-input" value={form.specialization}
                onChange={e => set("specialization", e.target.value)} placeholder="e.g. Cardiology" />
            </Field>
          </div>

          <div className="epg-grid2">
            <Field label="Gender">
              <div className="epg-radios">
                {["male", "female"].map(g => (
                  <label key={g} className={`epg-radio${form.gender === g ? " epg-radio--active" : ""}`}>
                    <input type="radio" name="gender" value={g}
                      checked={form.gender === g}
                      onChange={() => set("gender", g)} />
                    {g.charAt(0).toUpperCase() + g.slice(1)}
                  </label>
                ))}
              </div>
            </Field>
            <Field label="Age">
              <input className="epg-input" type="number" min={24} max={100}
                value={form.age}
                onChange={e => set("age", +e.target.value)} />
            </Field>
          </div>

          <div className="epg-grid2">
            <Field label="Years of experience">
              <div className="epg-stepper">
                <button className="epg-step-btn" aria-label="Decrease"
                  onClick={() => set("yearsOfExperience", Math.max(0, form.yearsOfExperience - 1))}>
                  <Minus size={16} />
                </button>
                <span className="epg-step-val">{form.yearsOfExperience} yrs</span>
                <button className="epg-step-btn" aria-label="Increase"
                  onClick={() => set("yearsOfExperience", form.yearsOfExperience + 1)}>
                  <Plus size={16} />
                </button>
              </div>
            </Field>
            <Field label="Contact number">
              <input className="epg-input" type="tel"
                value={form.contactNumber}
                onChange={e => set("contactNumber", e.target.value)}
                placeholder="+20 1xx xxx xxxx" />
            </Field>
          </div>

          <Field label="About / Bio">
            <textarea className="epg-textarea" rows={4}
              value={form.about}
              onChange={e => set("about", e.target.value)}
              placeholder="Describe your background, focus areas, approach to care…" />
          </Field>
        </Section>

        {/* ── Degrees ── */}
        <Section title="Degrees & Qualifications">
          {form.degrees.length > 0 && (
            <div className="epg-tags">
              {form.degrees.map((d, i) => (
                <div key={i} className="epg-tag">
                  <span>{d}</span>
                  <button className="epg-tag__x" aria-label="Remove" onClick={() => removeDegree(i)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="epg-addrow">
            <input className="epg-input epg-input--grow"
              value={newDegree}
              onChange={e => setNewDegree(e.target.value)}
              onKeyDown={e => e.key === "Enter" && addDegree()}
              placeholder="e.g. MD – Cairo University" />
            <button className="epg-btn-add" onClick={addDegree}>
              <Plus size={15} /> Add
            </button>
          </div>
        </Section>

        {/* ── Consultation Settings ── */}
        <Section title="Consultation Settings">
          <div className="epg-grid2">
            <Field label="Clinic consultation price (EGP)">
              <input className="epg-input" type="number" min={0}
                value={form.clinicConsultationPrice}
                onChange={e => set("clinicConsultationPrice", +e.target.value)} />
            </Field>
          </div>

          <div className="epg-divider" />

          <Field label="Payment option">
            <div className="epg-radios epg-radios--wrap">
              {[
                { val: "in_clinic",   label: "Pay at clinic" },
                { val: "pre_payment", label: "Pre-payment only" },
                { val: "both",        label: "Both options" },
              ].map(opt => (
                <label key={opt.val}
                  className={`epg-radio${form.paymentOption === opt.val ? " epg-radio--active" : ""}`}>
                  <input type="radio" name="paymentOption" value={opt.val}
                    checked={form.paymentOption === opt.val}
                    onChange={() => set("paymentOption", opt.val)} />
                  {opt.label}
                </label>
              ))}
            </div>
          </Field>

          {(form.paymentOption === "pre_payment" || form.paymentOption === "both") && (
            <>
              <div className="epg-divider" />
              <Field label="Pre-payment phone numbers"
                hint="Patients will send payment to these numbers">
                {form.prePaymentNumbers.length > 0 && (
                  <div className="epg-tags">
                    {form.prePaymentNumbers.map((p, i) => (
                      <div key={i} className="epg-tag epg-tag--phone">
                        <span>{p}</span>
                        <button className="epg-tag__x" aria-label="Remove" onClick={() => removePhone(i)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="epg-addrow">
                  <input className="epg-input epg-input--grow"
                    value={newPhone}
                    onChange={e => setNewPhone(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && addPhone()}
                    placeholder="+20 1xx xxx xxxx" />
                  <button className="epg-btn-add" onClick={addPhone}>
                    <Plus size={15} /> Add
                  </button>
                </div>
              </Field>
            </>
          )}
        </Section>

        {/* ── Membership PDF ── */}
        <Section title="Membership & License">
          <Field label="Membership certificate"
            hint="To update your certificate, please contact support">
            {membershipPdf ? (
              <a href={membershipPdf} target="_blank" rel="noreferrer" className="epg-pdf">
                <span className="epg-pdf__icon"><FileText size={20} strokeWidth={1.8} /></span>
                <span className="epg-pdf__info">
                  <span className="epg-pdf__label">Medical syndicate certificate</span>
                  <span className="epg-pdf__sub">Click to open in new tab</span>
                </span>
                <ExternalLink className="epg-pdf__open" size={16} />
              </a>
            ) : (
              <div className="epg-pdf epg-pdf--empty">
                <span className="epg-pdf__icon"><FileText size={20} strokeWidth={1.8} /></span>
                <span>No certificate on file</span>
              </div>
            )}
          </Field>
        </Section>

        {/* ── Save button (bottom, sticky) ── */}
        <button
          className={`epg-save${saved ? " epg-save--saved" : ""}`}
          onClick={handleSave}
          disabled={updateLoading || !isDirty}>
          {updateLoading
            ? <><Loader2 className="epg-spin" size={18} /> Saving…</>
            : saved
              ? <><Check size={18} strokeWidth={2.6} /> Saved</>
              : <><Save size={18} /> Save changes</>}
        </button>

      </div>
    </div>
  );
}