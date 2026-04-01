import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import logo from "../assets/logo.png";
import jeepneyBg from "../assets/jeepney.png";
import rectangle from "../assets/rectangle.png";
import "../components/signupsuccess.css";

function AccountSuccess() {
  const [wrapperVisible, setWrapperVisible] = useState(false);
  const [checkVisible, setCheckVisible] = useState(false);
  const [textVisible, setTextVisible] = useState(false);
  const [btnVisible, setBtnVisible] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setWrapperVisible(true), 100);
    const t2 = setTimeout(() => setCheckVisible(true), 400);
    const t3 = setTimeout(() => setTextVisible(true), 700);
    const t4 = setTimeout(() => setBtnVisible(true), 950);
    return () => [t1, t2, t3, t4].forEach(clearTimeout);
  }, []);

  return (
    <div className="signup-page">

      {/* ── Left panel (success content) ── */}
      <div className="signup-left">
        <div className={`success-form-wrapper ${wrapperVisible ? "visible" : ""}`}>

          {/* Animated check icon with pulse ring */}
          <div className={`icon-relative ${checkVisible ? "visible" : ""}`}>
            <div className="pulse-ring" />
            <div className="success-icon-wrap">
              <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M10 24L20 34L38 14"
                  stroke="#1652f0"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          <h2 className={`success-title ${textVisible ? "visible" : ""}`}>
            Your account was<br />successfully created!
          </h2>

          <p className={`success-subtitle ${textVisible ? "visible" : ""}`}>
            Only one click to explore JeepLink
          </p>

          <Link to="/login" className={`btn-login-success ${btnVisible ? "visible" : ""}`}>
            Log in
          </Link>

        </div>
      </div>

      {/* ── Right panel (layered jeepney images) ── */}
      <div className="signup-right">
        <img src={jeepneyBg} alt="" className="right-img-base" aria-hidden="true" />
        <img src={rectangle} alt="" className="right-img-overlay" aria-hidden="true" />

        <Link to="/" style={{ textDecoration: "none" }}>
          <div className="right-brand">
            <img src={logo} alt="JeepLink Logo" className="right-logo" />
            <span className="right-brand-name">JeepLink</span>
          </div>
        </Link>

        <h1 className="right-headline">Let's Get Started!</h1>
      </div>

    </div>
  );
}

export default AccountSuccess;