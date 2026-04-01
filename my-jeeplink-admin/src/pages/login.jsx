import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "../components/login.css";
import logo from "../assets/logo.png";  // ← add this import

const USERS = {
  Nara: "1234567",
  Ronalyn: "1234567",
  Rochelaine: "1234567",
};

export default function AdminLogin() {
  const [overlayPhase, setOverlayPhase] = useState("visible");
  const [formRevealed, setFormRevealed] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    document.body.classList.add("no-scroll");
    const timer = setTimeout(() => {
      setOverlayPhase("sliding");
      setFormRevealed(true);
    }, 3500);
    return () => {
      clearTimeout(timer);
      document.body.classList.remove("no-scroll");
    };
  }, []);

  const handleOverlayTransitionEnd = (e) => {
    if (e.propertyName && !/transform/.test(e.propertyName)) return;
    if (overlayPhase === "sliding") {
      setOverlayPhase("gone");
      document.body.classList.remove("no-scroll");
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (USERS[trimmed] && USERS[trimmed] === password) {
        sessionStorage.setItem('isLoggedIn', 'true');
      sessionStorage.setItem('username', trimmed);
      // Store login state in sessionStorage
      sessionStorage.setItem('isLoggedIn', 'true');
      sessionStorage.setItem('username', trimmed);
      navigate("/admin/dashboard");
    } else {
      setErrorMsg("Invalid username or password");
    }
  };

  return (
    <div className="al-root">
      {overlayPhase !== "gone" && (
        <div
          className={`al-overlay${overlayPhase === "sliding" ? " slide" : ""}`}
          onTransitionEnd={handleOverlayTransitionEnd}
        >
          <div className="overlay-top" />
          <div className="overlay-bottom" />
          <div className="splash-container">
            <img
              className="splash-logo"
              src={logo}         
              alt="JEEPLINK logo"
            />
            <h1 className="app-name">JEEPLINK</h1>
          </div>
        </div>
      )}

      <div className={`login-form${formRevealed ? " revealed" : ""}`}>
        <form onSubmit={handleSubmit}>
          <img src={logo} alt="JEEPLINK logo" />  {/* ← same here */}
          <h2>Admin Login Access</h2>

          <label>Username</label>
          <input
            type="text"
            name="username"
            required
            value={username}
            onChange={(e) => { setUsername(e.target.value); setErrorMsg(""); }}
          />

          <label>Password</label>
          <input
            type="password"
            name="password"
            required
            value={password}
            onChange={(e) => { setPassword(e.target.value); setErrorMsg(""); }}
          />

          <button type="submit">Submit</button>

          {errorMsg && (
            <div className="login-message">{errorMsg}</div>
          )}
        </form>
      </div>
    </div>
  );
}