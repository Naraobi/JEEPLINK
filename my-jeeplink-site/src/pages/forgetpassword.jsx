import React, { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";
import "../components/forgetpassword.css";

// ── Firebase ──────────────────────────────────────────────
// Replace with your own firebase app instance:
// import { auth, functions } from "../firebase";
import { auth, functions } from "../firebase/firebase";
import { signInWithCustomToken, updatePassword } from "firebase/auth";
import { httpsCallable } from "firebase/functions";
const sendOTP = httpsCallable(functions, "sendOTP");
const verifyOTP = httpsCallable(functions, "verifyOTP");

// ── Password strength helpers ─────────────────────────────
const checkPassword = (pw) => ({
  hasLength: pw.length >= 8,
  hasNumber: /\d/.test(pw),
  hasSymbol: /[^a-zA-Z0-9]/.test(pw),
});
const strengthScore = (c) => Object.values(c).filter(Boolean).length;
const strengthColor = (s) => ["#e5e7eb", "#ef4444", "#f59e0b", "#16a34a"][s];

// ── Check icon ────────────────────────────────────────────
const CheckIcon = ({ done }) =>
  done ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><polyline points="9 12 11 14 15 10" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="#d1d5db" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
    </svg>
  );

// ── Stepper ───────────────────────────────────────────────
const Stepper = ({ step }) => (
  <div className="fp-stepper">
    {[1, 2, 3].map((n, i) => (
      <React.Fragment key={n}>
        <div className="fp-step">
          <div className={`fp-step-circle ${step === n ? "active" : step > n ? "done" : ""}`}>
            {step > n ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2.8"
                strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : `0${n}`}
          </div>
          <span className={`fp-step-label ${step >= n ? "active" : ""}`}>
            0{n} {["IDENTIFY", "VERIFY", "SECURITY"][i]}
          </span>
        </div>
        {i < 2 && <div className="fp-step-line" />}
      </React.Fragment>
    ))}
  </div>
);

// ── Main component ────────────────────────────────────────
const ForgotPassword = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [customToken, setCustomToken] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resendMsg, setResendMsg] = useState("");

  const otpRefs = [useRef(), useRef(), useRef(), useRef()];
  const pwChecks = checkPassword(newPassword);
  const score = strengthScore(pwChecks);

  // ── Step 1: Send OTP ──────────────────────────────────
  const handleSendEmail = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await sendOTP({ email });
      setStep(2);
    } catch (err) {
      setError(err.message || "Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: OTP input handling ────────────────────────
  const handleOtpChange = (val, idx) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp];
    next[idx] = val;
    setOtp(next);
    if (val && idx < 3) otpRefs[idx + 1].current?.focus();
  };

  const handleOtpKeyDown = (e, idx) => {
    if (e.key === "Backspace" && !otp[idx] && idx > 0)
      otpRefs[idx - 1].current?.focus();
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    const code = otp.join("");
    if (code.length < 4) {
      setError("Please enter the full 4-digit code.");
      return;
    }
    setLoading(true);
    try {
      const result = await verifyOTP({ email, otp: code });
      // Store the custom token so we can sign in on step 3
      setCustomToken(result.data.customToken);
      setStep(3);
    } catch (err) {
      setError(err.message || "Invalid or expired OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResendMsg("");
    setOtp(["", "", "", ""]);
    try {
      await sendOTP({ email });
      setResendMsg("A new code has been sent!");
    } catch {
      setResendMsg("Failed to resend. Please try again.");
    }
  };

  // ── Step 3: Set new password ──────────────────────────
  const handleSetPassword = async (e) => {
    e.preventDefault();
    setError("");
    if (!pwChecks.hasLength || !pwChecks.hasNumber || !pwChecks.hasSymbol) {
      setError("Password does not meet all requirements.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      // Sign in with the custom token returned after OTP verification
      const userCredential = await signInWithCustomToken(auth, customToken);
      // Now update the password
      await updatePassword(userCredential.user, newPassword);
      navigate("/login");
    } catch (err) {
      setError(err.message || "Failed to update password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fp-page">
      <Stepper step={step} />

      <div className="fp-card-wrapper">
        <div className="fp-logo">
          <img src={logo} alt="JeepLink" className="fp-logo-img" />
          <span className="fp-logo-text">JeepLink</span>
        </div>

        <div className="fp-card">

          {/* ── Step 1: Identify ── */}
          {step === 1 && (
            <>
              <h1 className="fp-card-title">Forgot Password?</h1>
              <p className="fp-card-subtitle">
                Enter your registered email address to receive a code.
              </p>
              <form onSubmit={handleSendEmail} className="fp-form">
                <div className="fp-field">
                  <label className="fp-label">EMAIL ADDRESS</label>
                  <div className="fp-input-wrapper">
                    <svg className="fp-input-icon" width="18" height="18" viewBox="0 0 24 24"
                      fill="none" stroke="#747685" strokeWidth="1.8"
                      strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <polyline points="2,4 12,13 22,4" />
                    </svg>
                    <input
                      type="email"
                      className="fp-input"
                      placeholder="name@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>
                {error && <p className="fp-error">{error}</p>}
                <button type="submit" className="fp-btn" disabled={loading}>
                  {loading ? "Sending…" : "Send"}
                </button>
              </form>
              <Link to="/login" className="fp-back">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.2"
                  strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="12" x2="5" y2="12" />
                  <polyline points="12 19 5 12 12 5" />
                </svg>
                Back
              </Link>
            </>
          )}

          {/* ── Step 2: Verify OTP ── */}
          {step === 2 && (
            <>
              <h1 className="fp-card-title">Verification</h1>
              <p className="fp-card-subtitle">
                We've sent a 4-digit code to <strong>{email}</strong>.<br />
                Please enter it below to secure your session.
              </p>
              <form onSubmit={handleVerify} className="fp-form">
                <div className="fp-otp-row">
                  {otp.map((digit, i) => (
                    <input
                      key={i}
                      ref={otpRefs[i]}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      className="fp-otp-box"
                      value={digit}
                      onChange={(e) => handleOtpChange(e.target.value, i)}
                      onKeyDown={(e) => handleOtpKeyDown(e, i)}
                    />
                  ))}
                </div>
                {error && <p className="fp-error">{error}</p>}
                <button type="submit" className="fp-btn" disabled={loading}>
                  {loading ? "Verifying…" : "Send"}
                </button>
              </form>
              <p className="fp-resend-row">
                Didn't receive the code?{" "}
                <button className="fp-resend-btn" type="button" onClick={handleResend}>
                  Resend
                </button>
              </p>
              {resendMsg && <p className="fp-resend-msg">{resendMsg}</p>}
              <button type="button" className="fp-back" onClick={() => setStep(1)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.2"
                  strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="12" x2="5" y2="12" />
                  <polyline points="12 19 5 12 12 5" />
                </svg>
                Back
              </button>
            </>
          )}

          {/* ── Step 3: New Password ── */}
          {step === 3 && (
            <>
              <h1 className="fp-card-title">New Password</h1>
              <p className="fp-card-subtitle">
                Protect your account with a high-entropy password.
              </p>
              <form onSubmit={handleSetPassword} className="fp-form">
                <div className="fp-field">
                  <label className="fp-label">New Password</label>
                  <input
                    type="password"
                    className="fp-input fp-input-plain"
                    placeholder="Create password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </div>

                {newPassword.length > 0 && (
                  <div className="fp-strength">
                    <div className="fp-strength-bar-track">
                      <div
                        className="fp-strength-bar-fill"
                        style={{
                          width: `${(score / 3) * 100}%`,
                          backgroundColor: strengthColor(score),
                        }}
                      />
                    </div>
                    <div className="fp-strength-checks">
                      <div className="fp-check-item">
                        <CheckIcon done={pwChecks.hasLength} />
                        <span>8 characters minimum</span>
                      </div>
                      <div className="fp-check-item">
                        <CheckIcon done={pwChecks.hasNumber} />
                        <span>a number</span>
                      </div>
                      <div className="fp-check-item">
                        <CheckIcon done={pwChecks.hasSymbol} />
                        <span>a symbol</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="fp-field">
                  <label className="fp-label">Confirm Password</label>
                  <input
                    type="password"
                    className="fp-input fp-input-plain"
                    placeholder="Create password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>

                {error && <p className="fp-error">{error}</p>}
                <button type="submit" className="fp-btn" disabled={loading}>
                  {loading ? "Saving…" : "Send"}
                </button>
              </form>
            </>
          )}

        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;