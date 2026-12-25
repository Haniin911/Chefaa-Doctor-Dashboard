import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Loader2,
  CheckCircle2,
  XCircle,
  Stethoscope,
  Eye,
  EyeOff,
  ShieldCheck,
  HeartPulse,
  CalendarCheck,
} from "lucide-react";
import { useDispatch } from "react-redux";
import { setUser, setToken } from "../store/authSlice";
import Header from "../components/Header";
import "../PageCss/Login.css";

/* ECG line: drawn with CSS (stroke-dashoffset). pathLength=100 keeps the animation size-independent */
function Ecg({ className = "" }) {
  return (
    <svg
      className={`ecg ${className}`}
      viewBox="0 0 400 80"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      <path
        pathLength="100"
        d="M0 40H60L72 40L80 20L92 62L102 8L112 40H170L182 40L190 28L198 40H260L272 40L280 20L292 62L302 8L312 40H400"
      />
    </svg>
  );
}

const APPOINTMENTS = [
  { initials: "SA", name: "Sara Ahmed", time: "9:30 AM", tag: "Check-up", state: "done" },
  { initials: "OH", name: "Omar Hassan", time: "10:15 AM", tag: "Follow-up", state: "now" },
  { initials: "MA", name: "Mona Adel", time: "11:00 AM", tag: "New patient", state: "next" },
];

function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ identity: "", password: "" });
  const [status, setStatus] = useState("idle");
  const [popupMessage, setPopupMessage] = useState("");
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "", api: "" }));
  };

  const validateForm = () => {
    let newErrors = {};
    if (!formData.identity.trim()) newErrors.identity = "Enter your email or phone number";
    if (!formData.password.trim()) newErrors.password = "Enter your password";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setStatus("loading");
      const res = await fetch("https://shefaa-backend.vercel.app/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identity: formData.identity, password: formData.password }),
      });
      const data = await res.json();

      if (res.ok) {
        // Only doctors get stored in the session
        if (data.user?.role === "doctor") {
          const token = data.accessToken || data.token;
          localStorage.setItem("token", token);
          dispatch(setUser(data.user));
          dispatch(setToken(token));
          setStatus("success");
          setPopupMessage("Welcome back. Taking you to your dashboard.");
          setTimeout(() => navigate("/Home"), 1500);
        } else {
          setStatus("error");
          setPopupMessage("This portal is for doctors only. Use a doctor account to sign in.");
        }
      } else {
        setStatus("error");
        setPopupMessage(data.message || "Wrong email, phone, or password. Check them and try again.");
      }
    } catch {
      setStatus("error");
      setPopupMessage("Couldn't reach the server. Check your connection and try again.");
    }
  };

  const closePopup = () => {
    setStatus("idle");
    setPopupMessage("");
  };

  return (
    <div className="login-page">
      <Header />

      <main className="login-split">
        {/* ── LEFT: Form ── */}
        <section className="login-split-left">
          <div className="login-form-wrap">
            <div className="login-form-brand">
              <div className="login-form-brand-icon">
                <Stethoscope size={20} />
              </div>
              <span className="login-form-brand-name">Chefaa</span>
            </div>

            <h1 className="login-form-title">Welcome back</h1>
            <p className="login-form-subtitle">Sign in to manage your patients and appointments.</p>

            {/* shown on mobile only, where the right panel is hidden */}
            <Ecg className="login-ecg-mobile" />

            <form onSubmit={handleSubmit} noValidate className="login-form">
              <div>
                <label className="login-field-label" htmlFor="identity">Email or phone</label>
                <div className={`login-input-group ${errors.identity ? "error-state" : ""}`}>
                  <div className="login-input-icon"><Mail size={17} /></div>
                  <input
                    id="identity"
                    type="text"
                    name="identity"
                    placeholder="doctor@email.com"
                    value={formData.identity}
                    onChange={handleChange}
                    autoComplete="username"
                  />
                </div>
                {errors.identity && <p className="login-error-text">{errors.identity}</p>}
              </div>

              <div>
                <label className="login-field-label" htmlFor="password">Password</label>
                <div className={`login-input-group ${errors.password ? "error-state" : ""}`}>
                  <div className="login-input-icon"><Lock size={17} /></div>
                  <input
                    id="password"
                    className="has-eye"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="login-eye-btn"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && <p className="login-error-text">{errors.password}</p>}
              </div>

              <p className="login-forgot">
                <button type="button" onClick={() => navigate("/forgot-password")}>
                  Forgot password?
                </button>
              </p>

              <button type="submit" className="login-submit-btn" disabled={status === "loading"}>
                {status === "loading" ? "Signing in…" : "Sign in"}
              </button>

              <div className="login-divider"><span>or</span></div>

              <button
                type="button"
                className="login-google-btn"
                onClick={() => {
                  window.location.href = "https://shefaa-backend.vercel.app/api/auth/google";
                }}
              >
                <img
                  src="https://www.svgrepo.com/show/475656/google-color.svg"
                  alt=""
                  width={18}
                  height={18}
                />
                Continue with Google
              </button>

              <p className="login-footer-text">
                New to Chefaa?{" "}
                <button type="button" onClick={() => navigate("/signup")}>
                  Create an account
                </button>
              </p>
            </form>
          </div>
        </section>

        {/* ── RIGHT: Healthcare visual panel ── */}
        <aside className="login-split-right" aria-hidden="true">
          <div className="login-panel-inner">
            <div className="login-panel-badge">
              <ShieldCheck size={14} />
              <span>Secure doctor portal</span>
            </div>

            <h2 className="login-panel-title">
              Your day, your patients,
              <br />
              all in one place.
            </h2>
            <p className="login-panel-sub">
              See today's appointments, open patient records, and write notes without switching tools.
            </p>

            {/* Mock dashboard composition */}
            <div className="login-visual">
              <div className="mock-card mock-schedule">
                <div className="mock-head">
                  <span className="mock-head-icon"><CalendarCheck size={16} /></span>
                  <div>
                    <p className="mock-title">Today's schedule</p>
                    <p className="mock-sub">3 appointments</p>
                  </div>
                </div>

                <ul className="mock-list">
                  {APPOINTMENTS.map((a) => (
                    <li key={a.name} className={`mock-row is-${a.state}`}>
                      <span className="mock-avatar">{a.initials}</span>
                      <span className="mock-row-text">
                        <span className="mock-row-name">{a.name}</span>
                        <span className="mock-row-tag">{a.tag}</span>
                      </span>
                      <span className="mock-row-time">{a.time}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mock-card mock-vitals">
                <div className="mock-vitals-top">
                  <span className="mock-vitals-icon"><HeartPulse size={16} /></span>
                  <span className="mock-vitals-label">Heart rate</span>
                </div>
                <p className="mock-vitals-value">72<small> bpm</small></p>
                <Ecg className="ecg-mini" />
              </div>
            </div>

            <div className="login-panel-stats">
              <div className="login-stat">
                <span className="login-stat-num">12K+</span>
                <span className="login-stat-lbl">Doctors</span>
              </div>
              <div className="login-stat">
                <span className="login-stat-num">98%</span>
                <span className="login-stat-lbl">Uptime</span>
              </div>
              <div className="login-stat">
                <span className="login-stat-num">24/7</span>
                <span className="login-stat-lbl">Access</span>
              </div>
            </div>
          </div>

          {/* Full-width ECG line along the bottom of the panel */}
          <Ecg className="ecg-wide" />
        </aside>
      </main>

      {/* ── Popup ── */}
      {(status === "loading" || status === "success" || status === "error") && (
        <div className="login-popup-overlay" role="dialog" aria-live="polite">
          <div className="login-popup-box">
            {status === "loading" && (
              <div className="login-popup-loading">
                <div className="login-popup-icon-wrap">
                  <Loader2 className="animate-spin" size={34} />
                </div>
                <h2 className="login-popup-title">Signing you in…</h2>
                <p className="login-popup-message">This only takes a moment.</p>
              </div>
            )}

            {status === "success" && (
              <div className="login-popup-success">
                <div className="login-popup-icon-wrap"><CheckCircle2 size={34} /></div>
                <h2 className="login-popup-title">You're in</h2>
                <p className="login-popup-message">{popupMessage}</p>
                <button onClick={closePopup} className="login-popup-btn">Continue</button>
              </div>
            )}

            {status === "error" && (
              <div className="login-popup-error">
                <div className="login-popup-icon-wrap"><XCircle size={34} /></div>
                <h2 className="login-popup-title">Couldn't sign you in</h2>
                <p className="login-popup-message">{popupMessage}</p>
                <button onClick={closePopup} className="login-popup-btn">Try again</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Login;