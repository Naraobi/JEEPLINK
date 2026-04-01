import { useState, useEffect, useRef } from "react"
import { Link, NavLink, useNavigate } from "react-router-dom"
import { onAuthStateChanged, signOut } from "firebase/auth"
import { doc, setDoc } from "firebase/firestore"
import { auth, db } from "../firebase/firebase"
import logo from "../assets/logo.png"
import "./Navbar.css"

function Navbar() {
  const [user, setUser] = useState(null)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)
  const navigate = useNavigate()

  // Listen to Firebase auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser)
    })
    return () => unsubscribe()
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleLogout = async () => {
    try {
      // ── Set Inactive BEFORE signing out ──────────────────────────────
      if (auth.currentUser) {
        await setDoc(
          doc(db, "users", auth.currentUser.uid),
          { status: "Inactive" },
          { merge: true }        // ← creates doc if missing, updates if exists
        )
      }
      await signOut(auth)
      setUser(null)
      setDropdownOpen(false)
      navigate("/")
    } catch (error) {
      console.error("Logout error:", error.message)
    }
  }

  // Get first letter — prefer displayName, fall back to email
  const getInitial = () => {
    if (user?.displayName) return user.displayName.charAt(0).toUpperCase()
    if (user?.email) return user.email.charAt(0).toUpperCase()
    return "?"
  }

  return (
    <nav className="navbar">
      <div className="logo">
        <Link to="/" className="logo-link">
          <img src={logo} alt="JeepLink Logo" />
          <p>JeepLink</p>
        </Link>
      </div>

      <div className="nav-links">
        <NavLink to="/"         className={({ isActive }) => isActive ? "active" : ""}>Home</NavLink>
        <NavLink to="/features" className={({ isActive }) => isActive ? "active" : ""}>Features</NavLink>
        <NavLink to="/faqs"     className={({ isActive }) => isActive ? "active" : ""}>FAQs</NavLink>
        <NavLink to="/about"    className={({ isActive }) => isActive ? "active" : ""}>About Us</NavLink>
      </div>

      <div className="nav-auth">
        {user ? (
          // ── Logged in: avatar + dropdown ────────────────────────────
          <div className="avatar-wrapper" ref={dropdownRef}>
            <button
              className="avatar-btn"
              onClick={() => setDropdownOpen((prev) => !prev)}
              aria-label="Account menu"
            >
              {getInitial()}
            </button>

            {dropdownOpen && (
              <div className="avatar-dropdown">
                <div className="avatar-dropdown-name">
                  {user.displayName || user.email}
                </div>
                <hr className="avatar-dropdown-divider" />
                <button className="avatar-dropdown-logout" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          // ── Logged out: Sign Up + Login buttons ─────────────────────
          <>
            <Link to="/signup" className="signup-btn">Sign Up</Link>
            <Link to="/login"  className="login-btn">Login</Link>
          </>
        )}
      </div>
    </nav>
  )
}

export default Navbar