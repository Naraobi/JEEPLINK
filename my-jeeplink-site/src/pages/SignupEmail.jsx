import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../firebase/firebase";
import { doc, setDoc, getDocs, collection } from "firebase/firestore";
import { useState, useMemo } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Eye, EyeOff } from "lucide-react"
import logo from "../assets/logo.png"
import jeepneyBg from "../assets/jeepney.png"
import rectangle from "../assets/rectangle.png"
import "../components/SignupEmail.css"

function SignupEmail() {
  const [firstName, setFirstName] = useState("")
  const [lastName,  setLastName]  = useState("")
  const [email, setEmail]         = useState("")
  const [password, setPassword]   = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [agreed, setAgreed]       = useState(false)
  const navigate = useNavigate()

  /* ── Password strength checks ── */
  const checks = useMemo(() => ({
    minLength: password.length >= 8,
    hasNumber: /\d/.test(password),
    hasSymbol: /[^a-zA-Z0-9]/.test(password),
  }), [password])

  const strengthScore = Object.values(checks).filter(Boolean).length // 0-3

  const strengthLabel = ["", "Weak", "Fair", "Strong"][strengthScore]
  const strengthClass = ["", "weak", "fair", "strong"][strengthScore]

  /* ── Submit ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!agreed) return;

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Generate readable ID number
      const snapshot = await getDocs(collection(db, "users"));
      const count = snapshot.size + 1;
      const idNumber = `USER_${String(count).padStart(4, "0")}`;
      await setDoc(doc(db, "users", user.uid), {
        idNumber,
        username: `${firstName} ${lastName}`,
        email,
        status: "Inactive",
        createdAt: new Date(),
      });

      navigate("/signup/success");
    } catch (error) {
      console.error(error.message);
      alert(error.message);
    }
  };

  const allValid = checks.minLength && checks.hasNumber && checks.hasSymbol && agreed

  return (
    <div className="signup-email-page">

      {/* ── Left panel (form) ── */}
      <div className="se-left">
        <div className="se-form-wrapper">
          <h2 className="se-title">Create Account</h2>
          <p className="se-subtitle">
            Begin with creating new free account. This helps you keep your
            learning way easier.
          </p>

          <form className="se-form" onSubmit={handleSubmit}>

            {/* First Name + Last Name */}
            <div className="name-row">
              <div className="field-group">
                <label htmlFor="lastName">Last Name</label>
                <input
                  id="lastName"
                  type="text"
                  placeholder="Enter last name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>
              <div className="field-group">
                <label htmlFor="firstName">First Name</label>
                <input
                  id="firstName"
                  type="text"
                  placeholder="Enter first name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div className="field-group">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                placeholder="Enter email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {/* Password */}
            <div className="field-group">
              <label htmlFor="password">Password</label>
              <div className="password-wrapper">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="toggle-pw"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Strength bar — only show when user has started typing */}
              {password.length > 0 && (
                <div className="strength-bar-track">
                  <div className={`strength-bar-fill ${strengthClass}`} />
                </div>
              )}

              {/* Checklist */}
              {password.length > 0 && (
                <ul className="strength-checklist">
                  <li className={checks.minLength ? "pass" : "fail"}>
                    <span className="check-icon">{checks.minLength ? "✓" : "○"}</span>
                    8 characters minimum
                  </li>
                  <li className={checks.hasNumber ? "pass" : "fail"}>
                    <span className="check-icon">{checks.hasNumber ? "✓" : "○"}</span>
                    a number
                  </li>
                  <li className={checks.hasSymbol ? "pass" : "fail"}>
                    <span className="check-icon">{checks.hasSymbol ? "✓" : "○"}</span>
                    a symbol
                  </li>
                </ul>
              )}
            </div>

            {/* Terms — only show when all password checks pass */}
            {checks.minLength && checks.hasNumber && checks.hasSymbol && (
              <label className="terms-label">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                />
                I agree with{" "}
                <Link to="/terms" className="terms-links">Terms and Privacy Policy</Link>
              </label>
            )}

            <button
              type="submit"
              className={`btn-signup ${allValid ? "active" : "disabled"}`}
              disabled={!allValid}
            >
              Sign Up
            </button>

          </form>
        </div>
      </div>

      {/* ── Right panel (layered jeepney images) ── */}
      <div className="se-right">
        <img src={jeepneyBg} alt="" className="right-img-base" aria-hidden="true" />
        <img src={rectangle} alt="" className="right-img-overlay" aria-hidden="true" />

        {/* Brand at top */}
        <Link to="/" style={{ textDecoration: "none" }}>
          <div className="right-brand">
            <img src={logo} alt="JeepLink Logo" className="rights-logo" />
            <span className="right-brands-name">JeepLink</span>
          </div>
        </Link>

        <h1 className="right-headline">Let's Get Started!</h1>
      </div>

    </div>
  )
}

export default SignupEmail