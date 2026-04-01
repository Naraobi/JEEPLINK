import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth, db } from "../firebase/firebase";
import { doc, setDoc, getDoc, getDocs, collection } from "firebase/firestore";
import { Link, useNavigate } from "react-router-dom"
import logo from "../assets/logo.png"
import jeepneyBg from "../assets/jeepney.png"
import rectangle from "../assets/rectangle.png"
import"../components/signup.css"

function Signup() {
  const navigate = useNavigate()

  const handleEmailSignup = () => {
    // TODO: navigate to email registration form
     navigate("/signup/email")
  }
  const handleGoogleSignup = async () => {
    const provider = new GoogleAuthProvider();

    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      // Only create profile if first login
      if (!userSnap.exists()) {

        // Generate readable ID number
        const snapshot = await getDocs(collection(db, "users"));
        const count = snapshot.size + 1;
        const idNumber = `USER_${String(count).padStart(4, "0")}`;

        await setDoc(userRef, {
          idNumber,
          username: user.displayName,
          email: user.email,
          status: "Inactive",
          createdAt: new Date(),
        });
      }

      navigate("/signup/success");
    } catch (error) {
      console.error(error.message);
    }
  };

  return (
    <div className="signup-page">

      {/* ── Left panel (form side) ── */}
      <div className="signup-left">
        <div className="signup-form-wrapper">
          <h2 className="signup-title">Create Account</h2>
          <p className="signup-subtitle">
            Begin with creating new free account. This helps you keep your
            learning way easier.
          </p>

          <div className="signup-actions">
            <button className="btn-email" onClick={handleEmailSignup}>
              Continue with email
            </button>

            <div className="divider"><span>or</span></div>

            <button className="btn-google" onClick={handleGoogleSignup}>
              <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                <path fill="none" d="M0 0h48v48H0z"/>
              </svg>
              Continue with Google
            </button>

            <p className="login-prompt">
              Already have an account?{" "}
              <Link to="/login" className="login-link">Login</Link>
            </p>
          </div>
        </div>
      </div>

      {/* ── Right panel (layered jeepney image) ── */}
      <div className="signup-right">
        {/* Layer 1: raw jeepney photo */}
        <img src={jeepneyBg} alt="" className="right-img-base" aria-hidden="true" />
        {/* Layer 2: blue rectangle tint */}
        <img src={rectangle} alt="" className="right-img-overlay" aria-hidden="true" />

        {/* Brand at top */}
      <Link to="/" style={{ textDecoration: "none" }}>
        <div className="right-brand">
          <img src={logo} alt="JeepLink Logo" className="righting-logo" />
          <span className="rights-brand-name">JeepLink</span>
        </div>
      </Link>

        {/* Headline at bottom */}
        <h1 className="right-headline">Let's Get Started!</h1>
      </div>

    </div>
  )
}

export default Signup