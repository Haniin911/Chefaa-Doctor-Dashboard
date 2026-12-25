import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  User,
  AtSign,
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Stethoscope,
  ChevronDown,
  Upload,
  CheckCircle2,
  Loader2,
  XCircle,
  ShieldCheck,
  HeartPulse,
  ClipboardCheck,
  UserPlus,
  FileText,
} from "lucide-react";
import Header from "../components/Header";
// SignUp reuses the Login design system, so Login.css must be loaded first
import "../PageCss/Login.css";
import "../PageCss/SignUp.css";


/* Same ECG line used on the Login page */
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

const SETUP_STEPS = [
  { icon: <UserPlus size={15} />, name: "Create your account", tag: "Name, email, password", time: "Step 1", state: "done" },
  { icon: <FileText size={15} />, name: "Upload membership card", tag: "PDF or image", time: "Step 2", state: "now" },
  { icon: <CheckCircle2 size={15} />, name: "Account activated", tag: "After verification", time: "Step 3", state: "next" },
];

/* Defined outside SignUp so inputs keep focus while typing */
function Field({
  id,
  label,
  icon,
  name,
  type = "text",
  placeholder,
  value,
  onChange,
  error,
  autoComplete,
}) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="su-field">
      <label className="login-field-label" htmlFor={id}>{label}</label>
      <div className={`login-input-group ${error ? "error-state" : ""}`}>
        <div className="login-input-icon">{icon}</div>
        <input
          id={id}
          className={isPassword ? "has-eye" : undefined}
          type={isPassword && show ? "text" : type}
          name={name}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
        />
        {isPassword && (
          <button
            type="button"
            className="login-eye-btn"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>
      {error && <p className="login-error-text">{error}</p>}
    </div>
  );
}

function SignUp() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    phoneNumber: "",
    specialization: "",
    membership: null,
    role: "doctor",
  });

  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [status, setStatus] = useState("idle");
  const [popupMessage, setPopupMessage] = useState("");
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "", api: "" }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData((prev) => ({ ...prev, membership: file }));
      setErrors((prev) => ({ ...prev, membership: "" }));
    }
  };

  const validateForm = () => {
    let newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Name required";
    if (!formData.username.trim()) newErrors.username = "Username required";
    if (!formData.email.trim()) newErrors.email = "Email required";
    if (!formData.phoneNumber.trim()) newErrors.phoneNumber = "Phone required";
    if (!formData.password.trim()) newErrors.password = "Password required";
    if (!formData.specialization.trim()) newErrors.specialization = "Specialization required";
    if (!formData.membership) newErrors.membership = "Membership file required";
    if (formData.password !== formData.confirmPassword)
      newErrors.confirmPassword = "Passwords do not match";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (!agreedToTerms) return;

    try {
      setStatus("verifying");
      const sendData = new FormData();
      sendData.append("name", formData.name);
      sendData.append("username", formData.username);
      sendData.append("email", formData.email);
      sendData.append("role", "doctor");
      sendData.append("password", formData.password);
      sendData.append("phoneNumber", formData.phoneNumber);
      sendData.append("specialization", formData.specialization);
      sendData.append("membership", formData.membership);

      const res = await fetch("https://shefaa-backend.vercel.app/api/auth/register", {
        method: "POST",
        body: sendData,
      });

      await res.json();

      if (res.ok) {
        setStatus("success");
        setPopupMessage("Your account has been created. We'll email you once it's activated.");
      } else {
        setStatus("error");
        setPopupMessage("Registration failed. An account with these details may already exist.");
      }
    } catch (error) {
      setStatus("error");
      setPopupMessage("Couldn't reach the server. Check your connection and try again.");
    }
  };

  const closePopup = () => {
    setStatus("idle");
    setPopupMessage("");
  };

  return (
    <div className="login-page su-page">
      <Header />

      <main className="login-split">
        {/* ── LEFT: Form ── */}
        <section className="login-split-left">
          <div className="su-wrap">
            <h1 className="login-form-title">Create your account</h1>
            <p className="login-form-subtitle">Set up your doctor account in a few minutes.</p>

            {/* shown on mobile only, where the right panel is hidden */}
            <Ecg className="login-ecg-mobile" />

            <form onSubmit={handleSubmit} noValidate className="login-form">
              <div className="su-row">
                <Field
                  id="name"
                  label="Full name"
                  icon={<User size={17} />}
                  name="name"
                  placeholder="Dr. Ahmed Ali"
                  value={formData.name}
                  onChange={handleChange}
                  error={errors.name}
                  autoComplete="name"
                />
                <Field
                  id="username"
                  label="Username"
                  icon={<AtSign size={17} />}
                  name="username"
                  placeholder="dr.ahmed"
                  value={formData.username}
                  onChange={handleChange}
                  error={errors.username}
                  autoComplete="username"
                />
              </div>

              <div className="su-row">
                <Field
                  id="phoneNumber"
                  label="Phone"
                  icon={<Phone size={17} />}
                  name="phoneNumber"
                  type="tel"
                  placeholder="01XXXXXXXXX"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  error={errors.phoneNumber}
                  autoComplete="tel"
                />
                <Field
                  id="email"
                  label="Email"
                  icon={<Mail size={17} />}
                  name="email"
                  type="email"
                  placeholder="doctor@email.com"
                  value={formData.email}
                  onChange={handleChange}
                  error={errors.email}
                  autoComplete="email"
                />
              </div>

              <div className="su-row">
                <Field
                  id="password"
                  label="Password"
                  icon={<Lock size={17} />}
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  error={errors.password}
                  autoComplete="new-password"
                />
                <Field
                  id="confirmPassword"
                  label="Confirm password"
                  icon={<Lock size={17} />}
                  name="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  error={errors.confirmPassword}
                  autoComplete="new-password"
                />
              </div>

              <div className="su-field">
                <label className="login-field-label" htmlFor="specialization">Specialization</label>
                <div className={`login-input-group ${errors.specialization ? "error-state" : ""}`}>
                  <div className="login-input-icon"><Stethoscope size={17} /></div>
                  <select
                    id="specialization"
                    name="specialization"
                    value={formData.specialization}
                    onChange={handleChange}
                    className={formData.specialization ? "" : "is-empty"}
                  >
                    <option value="">Select your specialization</option>
                    <option value="Urology">Urology</option>
                    <option value="Internal Medicine">Internal Medicine</option>
                    <option value="Pediatrics">Pediatrics</option>
                  </select>
                  <ChevronDown size={16} className="su-chevron" aria-hidden="true" />
                </div>
                {errors.specialization && <p className="login-error-text">{errors.specialization}</p>}
              </div>

              <div className="su-field">
                <label className={`su-upload ${errors.membership ? "error-state" : ""}`}>
                  <span className="su-upload-icon">
                    {formData.membership ? <CheckCircle2 size={18} /> : <Upload size={18} />}
                  </span>
                  <span className="su-upload-text">
                    <span className="su-upload-title">
                      {formData.membership ? (
                        formData.membership.name
                      ) : (
                        <>
                          <strong>Click to upload</strong> your membership card
                        </>
                      )}
                    </span>
                    <span className="su-upload-hint">PDF, JPG or PNG, max 5 MB</span>
                  </span>
                  <input
                    type="file"
                    className="su-file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileChange}
                  />
                </label>
                {errors.membership && <p className="login-error-text">{errors.membership}</p>}
              </div>

              <div className="su-terms">
                <input
                  type="checkbox"
                  id="terms"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                />
                <label htmlFor="terms">
                  I agree to the{" "}
                  <Link to="/terms" target="_blank" rel="noopener noreferrer">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link to="/privacy" target="_blank" rel="noopener noreferrer">
                    Privacy Policy
                  </Link>
                </label>
              </div>

              <button
                type="submit"
                className="login-submit-btn"
                disabled={!agreedToTerms || status === "verifying"}
              >
                {status === "verifying" ? "Submitting…" : "Submit for verification"}
              </button>

              <p className="login-footer-text">
                Already have an account?{" "}
                <button type="button" onClick={() => navigate("/login")}>
                  Sign in
                </button>
              </p>
            </form>
          </div>
        </section>

        {/* ── RIGHT: Healthcare visual panel (same as Login) ── */}
        <aside className="login-split-right" aria-hidden="true">
          <div className="login-panel-inner">
            <div className="login-panel-badge">
              <ShieldCheck size={14} />
              <span>Verified doctors only</span>
            </div>

            <h2 className="login-panel-title">
              Set up your clinic
              <br />
              in minutes.
            </h2>
            <p className="login-panel-sub">
              Create your account, upload your membership card, and we'll activate it after verification.
            </p>

            <div className="login-visual">
              <div className="mock-card mock-schedule">
                <div className="mock-head">
                  <span className="mock-head-icon"><ClipboardCheck size={16} /></span>
                  <div>
                    <p className="mock-title">Your setup</p>
                    <p className="mock-sub">3 simple steps</p>
                  </div>
                </div>

                <ul className="mock-list">
                  {SETUP_STEPS.map((s) => (
                    <li key={s.name} className={`mock-row is-${s.state}`}>
                      <span className="mock-avatar">{s.icon}</span>
                      <span className="mock-row-text">
                        <span className="mock-row-name">{s.name}</span>
                        <span className="mock-row-tag">{s.tag}</span>
                      </span>
                      <span className="mock-row-time">{s.time}</span>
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

          <Ecg className="ecg-wide" />
        </aside>
      </main>

      {/* ── Popup ── */}
      {(status === "success" || status === "error" || status === "verifying") && (
        <div className="login-popup-overlay" role="dialog" aria-live="polite">
          <div className="login-popup-box">
            {status === "verifying" && (
              <div className="login-popup-loading">
                <div className="login-popup-icon-wrap">
                  <Loader2 className="animate-spin" size={34} />
                </div>
                <h2 className="login-popup-title">Submitting…</h2>
                <p className="login-popup-message">Please wait while we send your details.</p>
              </div>
            )}

            {status === "success" && (
              <div className="login-popup-success">
                <div className="login-popup-icon-wrap"><CheckCircle2 size={34} /></div>
                <h2 className="login-popup-title">Account created</h2>
                <p className="login-popup-message">{popupMessage}</p>
                <button onClick={closePopup} className="login-popup-btn">OK</button>
              </div>
            )}

            {status === "error" && (
              <div className="login-popup-error">
                <div className="login-popup-icon-wrap"><XCircle size={34} /></div>
                <h2 className="login-popup-title">Couldn't create account</h2>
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

export default SignUp;