import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Mail,
    Loader2,
    CheckCircle2,
    XCircle,
} from "lucide-react";

import Header from "../components/Header";
import "../PageCss/Login.css"; // نفس ستايل اللوجين

function ForgotPassword() {
    const navigate = useNavigate();

    const [identity, setIdentity] = useState("");
    const [status, setStatus] = useState("idle");
    const [popupMessage, setPopupMessage] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!identity.trim()) {
            setError("Email or Phone required");
            return;
        }

        try {
            setStatus("loading");

            const res = await fetch(
                "https://shefaa-backend.vercel.app/api/auth/forgot-password",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ identity }),
                }
            );

            const data = await res.json();

            if (res.ok) {
                setStatus("success");
                setPopupMessage(
                    "Reset code sent successfully 📩 Check your email or phone"
                );
            } else {
                setStatus("error");
                setPopupMessage(data.message || "Something went wrong");
            }
        } catch (err) {
            setStatus("error");
            setPopupMessage("Server error. Try again later.");
        }
    };

    const closePopup = () => {
        setStatus("idle");
        setPopupMessage("");

        if (status === "success") {
            navigate("/reset-password"); // تودي المستخدم للخطوة الجاية
        }
    };

    return (
        <div className="login-page">
            <Header />

            <form onSubmit={handleSubmit} className="login-form">

                <h2 style={{ textAlign: "center", marginBottom: "10px" }}>
                    Forgot Password
                </h2>

                <div className={`input-group ${error ? "error-state" : ""}`}>
                    <div className="input-icon">
                        <Mail size={18} />
                    </div>

                    <input
                        type="text"
                        placeholder="Enter Email or Phone"
                        value={identity}
                        onChange={(e) => {
                            setIdentity(e.target.value);
                            setError("");
                        }}
                    />

                    {error && <p className="error-text">{error}</p>}
                </div>

                <button
                    type="submit"
                    className="submit-btn"
                    disabled={status === "loading"}
                >
                    {status === "loading" ? "Sending..." : "Send Reset Code"}
                </button>

                <p className="login-text">
                    Remember your password?{" "}
                    <span onClick={() => navigate("/login")}>
                        Login
                    </span>
                </p>

            </form>

            {/* 🔥 Popup */}
            {(status === "loading" || status === "success" || status === "error") && (
                <div className="popup-overlay">
                    <div className="popup-box">

                        {status === "loading" && (
                            <div className="popup-loading">
                                <div className="popup-icon-wrap">
                                    <Loader2 className="animate-spin" />
                                </div>
                                <h2 className="popup-title">Sending...</h2>
                                <p className="popup-message">
                                    Please wait
                                </p>
                            </div>
                        )}

                        {status === "success" && (
                            <div className="popup-success">
                                <div className="popup-icon-wrap">
                                    <CheckCircle2 />
                                </div>
                                <h2 className="popup-title">Success</h2>
                                <p className="popup-message">
                                    {popupMessage}
                                </p>
                                <button onClick={closePopup} className="popup-btn">
                                    Continue
                                </button>
                            </div>
                        )}

                        {status === "error" && (
                            <div className="popup-error">
                                <div className="popup-icon-wrap">
                                    <XCircle />
                                </div>
                                <h2 className="popup-title">Error</h2>
                                <p className="popup-message">
                                    {popupMessage}
                                </p>
                                <button onClick={closePopup} className="popup-btn">
                                    Try Again
                                </button>
                            </div>
                        )}

                    </div>
                </div>
            )}
        </div>
    );
}

export default ForgotPassword;