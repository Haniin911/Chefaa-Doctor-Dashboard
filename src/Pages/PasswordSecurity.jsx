import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../PageCss/PasswordSecurity.css";

import { useDispatch, useSelector } from "react-redux";
import { fetchDoctorProfile } from "../store/authSlice";
// ─────────────────────────────────────────────
// CONFIG  –  adjust base URL to match your API
// ─────────────────────────────────────────────
const API = import.meta.env.VITE_API_URL || "https://shefaa-backend.vercel.app/api/auth";


// ─────────────────────────────────────────────
// ICONS
// ─────────────────────────────────────────────
function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}
function EyeIcon({ off }) {
  return off ? (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
function LockIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}
function ShieldIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}
function DeviceIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
    </svg>
  );
}
function DesktopIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function SaveIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
    </svg>
  );
}
function SpinnerIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
      style={{ animation: "ps-spin 0.8s linear infinite" }}>
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}


// ─────────────────────────────────────────────
// PASSWORD STRENGTH
// ─────────────────────────────────────────────
function getStrength(pwd) {
  if (!pwd) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pwd.length >= 8) score++;
  if (pwd.length >= 12) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  if (score <= 1) return { score, label: "Weak", color: "#ef4444" };
  if (score <= 3) return { score, label: "Medium", color: "#f59e0b" };
  return { score, label: "Strong", color: "#22c55e" };
}

function StrengthBar({ password }) {
  const { score, label, color } = getStrength(password);
  if (!password) return null;
  return (
    <div className="ps-strength">
      <div className="ps-strength-bars">
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="ps-strength-seg"
            style={{ background: i <= score ? color : "#e2e8f0" }} />
        ))}
      </div>
      <span className="ps-strength-label" style={{ color }}>{label}</span>
    </div>
  );
}

function Toggle({ checked, onChange, disabled }) {
  return (
    <button role="switch" aria-checked={checked} disabled={disabled}
      className={`ps-toggle${checked ? " ps-toggle--on" : ""}`}
      onClick={onChange}>
      <span className="ps-toggle__knob" />
    </button>
  );
}

function PwdField({ label, value, onChange, showStrength, placeholder }) {
  const [show, setShow] = useState(false);
  return (
    <div className="ps-field">
      <label className="ps-field-label">{label}</label>
      <div className="ps-input-wrap">
        <LockIcon />
        <input
          className="ps-input"
          type={show ? "text" : "password"}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder || "••••••••••"}
          autoComplete="new-password"
        />
        <button className="ps-eye-btn" onClick={() => setShow(v => !v)} type="button">
          <EyeIcon off={show} />
        </button>
      </div>
      {showStrength && <StrengthBar password={value} />}
    </div>
  );
}

function SectionCard({ icon, title, subtitle, children }) {
  return (
    <div className="ps-card">
      <div className="ps-card-header">
        <div className="ps-card-icon">{icon}</div>
        <div>
          <h2 className="ps-card-title">{title}</h2>
          {subtitle && <p className="ps-card-sub">{subtitle}</p>}
        </div>
      </div>
      <div className="ps-card-body">{children}</div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────
export default function PasswordSecurity() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  // ── Change password state ──
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [pwdSuccess, setPwdSuccess] = useState("");
  const [pwdLoading, setPwdLoading] = useState(false);

  // ── 2FA state ──
  const [twoFA, setTwoFA] = useState(false);
  const [twoFAMethod, setTwoFAMethod] = useState("email");
  const [twoFALoading, setTwoFALoading] = useState(false);
  const [twoFAMsg, setTwoFAMsg] = useState("");

  // ── Sessions state ──
const [sessions, setSessions] = useState([]);
const [sessionsLoading, setSessionsLoading] = useState(true);
const [currentSessionId, setCurrentSessionId] = useState(null);

  const { token } = useSelector((state) => state.auth);
// ── Fetch real sessions ──
useEffect(() => {
  if (!token) return;
  (async () => {
    try {
      const res = await fetch(`${API}/sessions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setSessions(data.sessions);
        // the first one is marked current by the backend
        const cur = data.sessions.find(s => s.current);
        if (cur) setCurrentSessionId(cur.id);
      }
    } catch { }
    finally { setSessionsLoading(false); }
  })();
}, [token]);

// ── Revoke one ──
const revokeSession = async (id) => {
  try {
    await fetch(`${API}/sessions/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    setSessions(s => s.filter(sess => sess.id !== id));
  } catch { }
};

// ── Revoke all others ──
const revokeAll = async () => {
  try {
    await fetch(`${API}/sessions`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentSessionId }),
    });
    setSessions(s => s.filter(sess => sess.current));
  } catch { }
};

  // ── Load current 2FA settings on mount ──
  useEffect(() => {
    dispatch(fetchDoctorProfile());
  }, [dispatch]);

  // ✅ جلب بيانات 2FA بعد توفر التوكن
  useEffect(() => {
    if (!token) return;

    (async () => {
      try {
        const res = await fetch(`${API}/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) return;

        const data = await res.json();
        if (data.user?.twoFA) {
          setTwoFA(data.user.twoFA.enabled ?? false);
          setTwoFAMethod(data.user.twoFA.method ?? "email");
        }
      } catch { }
    })();
  }, [token]);

  // change password
  const handleChangePwd = async () => {
    setPwdError("");
    setPwdSuccess("");

    if (!currentPwd || !newPwd || !confirmPwd) {
      return setPwdError("Fill all fields");
    }

    if (newPwd !== confirmPwd) {
      return setPwdError("Passwords don't match");
    }

    setPwdLoading(true);

    try {
      const res = await fetch(`${API}/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: currentPwd,
          newPassword: newPwd,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setPwdError(data.message);
      } else {
        setPwdSuccess("Password updated");
        setTimeout(() => navigate("/login"), 2000);
      }
    } catch {
      setPwdError("Network error");
    } finally {
      setPwdLoading(false);
    }
  };

  const handleToggle2FA = async () => {
    const next = !twoFA;
    setTwoFALoading(true);
    setTwoFAMsg("");
    try {
      const res = await fetch(`${API}/2fa/toggle`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ enabled: next, method: twoFAMethod }),
      });

      if (res.ok) {
        setTwoFA(next);
        setTwoFAMsg(next ? "Two-factor authentication enabled." : "Two-factor authentication disabled.");
      } else {
        const data = await res.json();
        setTwoFAMsg(data.message || "Failed to update 2FA.");
      }
    } catch {
      setTwoFAMsg("Network error. Please try again.");
    } finally {
      setTwoFALoading(false);
    }
  };

  // ── Handle method change (auto-saves) ───────
  const handleMethodChange = async (method) => {
    setTwoFAMethod(method);
    if (!twoFA) return; // only persist if 2FA is already on
    try {
      await fetch(`${API}/2fa/toggle`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ enabled: true, method }),
      });
    } catch (_) { /* silent */ }
  };



  return (
    <div className="ps-root">

      {/* ── Header ── */}
      <div className="ps-header">
        <button className="ps-back-btn" onClick={() => navigate(-1)}>
          <BackIcon /><span>Back</span>
        </button>
        <div className="ps-header-center">
          <h1 className="ps-header-title">Password &amp; Security</h1>
          <p className="ps-header-sub">Manage your login credentials and active sessions</p>
        </div>
        <div style={{ width: 90 }} />
      </div>

      <div className="ps-body">

        {/* ── Notice ── */}
        <div className="ps-notice">
          <ShieldIcon />
          <span>Password last changed <strong>3 months ago</strong>. We recommend updating it regularly.</span>
        </div>

        {/* ── Change Password ── */}
        <SectionCard
          icon={<LockIcon />}
          title="Change Password"
          subtitle="Use a strong password you don't use elsewhere"
        >
          <PwdField label="Current password" value={currentPwd}
            onChange={setCurrentPwd} placeholder="Enter current password" />

          <div className="ps-divider" />

          <PwdField label="New password" value={newPwd}
            onChange={setNewPwd} showStrength placeholder="Enter new password" />

          <PwdField label="Confirm new password" value={confirmPwd}
            onChange={setConfirmPwd} placeholder="Repeat new password" />

          {/* Requirements */}
          <div className="ps-requirements">
            {[
              { test: newPwd.length >= 8, label: "At least 8 characters" },
              { test: /[A-Z]/.test(newPwd), label: "One uppercase letter" },
              { test: /[0-9]/.test(newPwd), label: "One number" },
              { test: /[^A-Za-z0-9]/.test(newPwd), label: "One special character" },
            ].map((req, i) => (
              <div key={i} className={`ps-req${req.test ? " ps-req--met" : ""}`}>
                <CheckIcon />
                <span>{req.label}</span>
              </div>
            ))}
          </div>

          {pwdError && <div className="ps-error">{pwdError}</div>}
          {pwdSuccess && <div className="ps-success">✓ {pwdSuccess} Redirecting to login…</div>}

          <button className="ps-save-btn" onClick={handleChangePwd} disabled={pwdLoading}>
            {pwdLoading ? <SpinnerIcon /> : <SaveIcon />}
            {pwdLoading ? "Updating…" : "Update password"}
          </button>
        </SectionCard>

        {/* ── Two-Factor Auth ── */}
        <SectionCard
          icon={<ShieldIcon />}
          title="Two-Factor Authentication"
          subtitle="Add an extra layer of security to your account"
        >
          <div className="ps-2fa-toggle-row">
            <div>
              <p className="ps-2fa-label">
                {twoFA ? "2FA is enabled" : "2FA is disabled"}
              </p>
              <p className="ps-2fa-sub">
                {twoFA
                  ? "Your account has extra protection."
                  : "Enable to require a code when signing in."}
              </p>
            </div>
            <Toggle checked={twoFA} onChange={handleToggle2FA} disabled={twoFALoading} />
          </div>

          {twoFAMsg && (
            <div className={twoFAMsg.toLowerCase().includes("fail") || twoFAMsg.toLowerCase().includes("error")
              ? "ps-error" : "ps-success"}>
              {twoFAMsg}
            </div>
          )}

          {twoFA && (
            <>
              <div className="ps-divider" />
              <p className="ps-field-label">Verification method</p>
              <div className="ps-2fa-methods">
                {[
                  { val: "sms", label: "SMS", sub: "Code via text message" },
                  { val: "email", label: "Email", sub: "Code via email" },
                ].map(m => (
                  <label key={m.val}
                    className={`ps-method-card${twoFAMethod === m.val ? " active" : ""}`}>
                    <input type="radio" name="2fa" value={m.val}
                      checked={twoFAMethod === m.val}
                      onChange={() => handleMethodChange(m.val)} />
                    <div className="ps-method-radio" />
                    <div>
                      <span className="ps-method-label">{m.label}</span>
                      <span className="ps-method-sub">{m.sub}</span>
                    </div>
                  </label>
                ))}
              </div>
            </>
          )}
        </SectionCard>

        {/* ── Active Sessions ── */}
        <SectionCard
          icon={<DeviceIcon />}
          title="Active Sessions"
          subtitle={`${sessions.length} device${sessions.length !== 1 ? "s" : ""} currently signed in`}
        >
          <div className="ps-sessions">
            {sessionsLoading ? (
              <div style={{ textAlign: "center", padding: "1rem" }}><SpinnerIcon /></div>
            ) : (
              <div className="ps-sessions">
                {sessions.map(sess => (
                  <div key={sess.id} className={`ps-session${sess.current ? " ps-session--current" : ""}`}>
                    <div className="ps-session-icon">
                      {/iPhone|Android/.test(sess.deviceInfo) ? <DeviceIcon /> : <DesktopIcon />}
                    </div>
                    <div className="ps-session-info">
                      <span className="ps-session-device">{sess.deviceInfo}</span>
                      <span className="ps-session-meta">
                        {sess.ipAddress}
                        {sess.location ? ` · ${sess.location}` : ""}
                        {" · "}
                        {new Date(sess.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {sess.current ? (
                      <span className="ps-session-current-badge">This device</span>
                    ) : (
                      <button className="ps-revoke-btn" onClick={() => revokeSession(sess.id)}>
                        Revoke
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {sessions.length > 1 && (
            <button className="ps-revoke-all-btn" onClick={revokeAll}>
              Sign out all other devices
            </button>
          )}
        </SectionCard>

      </div>

      {/* spinner keyframe – injected inline so no CSS file edit is needed */}
      <style>{`@keyframes ps-spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}