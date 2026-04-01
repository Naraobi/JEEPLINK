import { useState, useEffect } from "react"
import { Link, useNavigate } from "react-router-dom"
import { signInWithEmailAndPassword, onAuthStateChanged,
GoogleAuthProvider, signInWithPopup } from "firebase/auth"
import { doc, updateDoc } from "firebase/firestore"       // ← add this
import { auth, db } from "../firebase/firebase"           // ← add db
import { Eye, EyeOff } from "lucide-react"
import logo from "../assets/logo.png"
import jeepneyBg from "../assets/jeepney.png"
import rectangle from "../assets/rectangle.png"
import "../components/Login.css"

function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [remember, setRemember] = useState(false)
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // ← Set status to Active on sign in
      await updateDoc(doc(db, "users", user.uid), {
        status: "Active",
      });

      if (remember) {
        localStorage.setItem("user", JSON.stringify(user));
      }

      navigate("/");
    } catch (error) {
      console.error("Login error:", error.message);
      alert(error.message);
    }
  };

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // ← Set status to Active on Google sign in
      await updateDoc(doc(db, "users", user.uid), {
        status: "Active",
      });

      if (remember) {
        localStorage.setItem("user", JSON.stringify(user));
      }

      navigate("/");
    } catch (error) {
      console.error("Google login error:", error.message);
      alert(error.message);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        console.log("User logged in:", user.email);
      } else {
        console.log("No user logged in");
      }
    });
    return () => unsubscribe();
  }, []);
  return (
    <div className="login-page">
      {/* ── Left panel ── */}
      <div className="login-left">
        {/* Layer 1: vivid jeepney photo — fills the entire panel */}
        <img src={jeepneyBg} alt="" className="left-img-base" aria-hidden="true" />
        {/* Layer 2: blue rectangle image sits on top with mix-blend */}
        <img src={rectangle} alt="" className="left-img-overlay" aria-hidden="true" />

    {/* Brand — sits above both images */}
    <Link to="/" style={{ textDecoration: "none" }}>
      <div className="left-brand">
        <img src={logo} alt="JeepLink Logo" className="left-logo" />
        <span className="left-brand-name">JeepLink</span>
      </div>
    </Link>

        {/* Headline at bottom */}
        <h1 className="left-headline">Welcome Back!</h1>
      </div>

      {/* ── Right panel ── */}
      <div className="login-right">
        <div className="login-form-wrapper">
          <h2 className="form-title">Login</h2>
          <p className="form-subtitle">Welcome back! Please login to your account.</p>

          <form className="login-form" onSubmit={handleLogin}>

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
            </div>

            {/* Remember me + Forgot */}
            <div className="form-meta">
              <label className="remember-label">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                Remember me
              </label>
              <Link to="/forgot-password" className="forgot-link">Forgot password?</Link>
            </div>

            <button type="submit" className="btn-login">Login</button>

            <p className="signup-prompt">
              Don't have an account?{" "}
              <Link to="/signup" className="signup-link">Sign up</Link>
            </p>

            <div className="divider"><span>or</span></div>

            <button type="button" className="btn-google" onClick={handleGoogleLogin}>
              <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                <path fill="none" d="M0 0h48v48H0z"/>
              </svg>
              Continue with Google
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Login