import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";  // ← add this
import "./About.css";
import photo1 from '../assets/carsabout.png';
import photo2 from '../assets/boycar.png';

import { auth, db } from "../firebase/firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection, addDoc, getDocs,
  doc, getDoc, serverTimestamp,
} from "firebase/firestore";

export default function About() {
  const [mounted,    setMounted]    = useState(false);
  const [rating,     setRating]     = useState(0);
  const [hover,      setHover]      = useState(0);
  const [comment,    setComment]    = useState("");
  const [user,       setUser]       = useState(null);
  const [username,   setUsername]   = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted,  setSubmitted]  = useState(false);
  const navigate = useNavigate();  // ← add this

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
        if (userDoc.exists()) {
          setUsername(userDoc.data().username || firebaseUser.email);
        } else {
          setUsername(firebaseUser.displayName || firebaseUser.email);
        }
      } else {
        setUser(null);
        setUsername("");
      }
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async () => {
    // ── Redirect to login if not logged in ──────────────────────────
    if (!user) {
      navigate("/login");
      return;
    }
    if (rating === 0) {
      alert("Please select a star rating.");
      return;
    }
    if (comment.trim() === "") {
      alert("Please add a comment.");
      return;
    }

    setSubmitting(true);
    try {
      const snapshot = await getDocs(collection(db, "reviews"));
      const count    = snapshot.size + 1;
      const reviewId = `REV${String(count).padStart(3, "0")}`;
      await addDoc(collection(db, "reviews"), {
        reviewId,
        userId:   user.uid,
        username,
        rating,
        comment:  comment.trim(),
        date:     serverTimestamp(),
      });

      setRating(0);
      setComment("");
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 4000);
    } catch (error) {
      console.error("Error submitting review:", error);
      alert("Failed to submit review. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ opacity: mounted ? 1 : 0, transition: "opacity .4s" }}>

      {/* ── HERO ── */}
      <section className="hero">
        <div className="jl-wrap">
          <div className="hero-inner">
            <div className="hero-text">
              <h1 className="hero-title">
                Making Jeepney Commuting Smarter and Easier
              </h1>
              <p className="hero-desc">
                JeepLink is a route and fare estimation platform designed to
                help commuters in Cebu navigate jeepney routes with confidence.
                We simplify route discovery, fare calculation, and discount
                application in one place.
              </p>
            </div>
            <img src={photo1} alt="About illustration" className="faq-illustration" />
          </div>
        </div>
      </section>

      {/* ── MISSION ── */}
      <section className="mission">
        <div className="jl-wrap">
          <div className="mission-inner">
            <div className="mission-text">
              <h1 className="mission-title">Our Mission</h1>
              <p className="mission-desc">
                To provide commuters with clear, reliable, and accessible
                jeepney route information powered by LTFRB fare data and
                practical commuting insights.
              </p>
              <ul className="mission-list">
                <li>Simplify route discovery</li>
                <li>Provide accurate fare estimates</li>
                <li>Support student, senior, and PWD discounts</li>
                <li>Helps commuters prepare exact fare amounts</li>
              </ul>
            </div>
            <img src={photo2} alt="Mission illustration" className="mission-visual" />
          </div>
        </div>
      </section>

      {/* ── WHY ── */}
      <section className="why">
        <div className="jl-wrap">
          <div className="why-head">
            <h2 className="section-title">Why JeepLink?</h2>
          </div>
          <div className="cards-grid">
            <div className="feature-card">
              <div className="fc-title">Clear Route Information</div>
              <p className="fc-desc">
                Search by destination or route code and view major stops instantly.
              </p>
            </div>
            <div className="feature-card">
              <div className="fc-title">LTFRB-Based Fare System</div>
              <p className="fc-desc">
                Computed using official base fares with realistic rounding rules.
              </p>
            </div>
            <div className="feature-card">
              <div className="fc-title">Built-In Discounts</div>
              <p className="fc-desc">
                Easily apply student, senior, and PWD discounts when calculating fares.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── FEEDBACK ── */}
      <section className="feedback">
        <div className="jl-wrap">
          <div className="feedback-card">
            <h2 className="feedback-title">How was your experience?</h2>
            <p className="feedback-desc">
              We would like your feedback to improve our website.
            </p>

            {/* ── Not logged in: show warning instead of form ── */}
            {!user ? (
              <div className="feedback-locked">
                <p className="feedback-locked-msg">
                  ⚠ You must be logged in to leave a review.
                </p>
                <button
                  className="feedback-login-btn"
                  onClick={() => navigate("/login")}
                >
                  Log in to Review
                </button>
              </div>
            ) : (
              /* ── Logged in: show the full form ── */
              <>
                {/* Star rating */}
                <div className="star-row">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      className={`star ${(hover || rating) >= star ? "star--active" : ""}`}
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHover(star)}
                      onMouseLeave={() => setHover(0)}
                    >
                      <svg width="50" height="50" viewBox="0 0 51 48" fill="currentColor">
                        <path
                          strokeLinejoin="round"
                          strokeWidth="3"
                          d="M25.5 2l6.2 12.6 13.9 2-10 9.8 2.4 13.8-12.5-6.6L13 40.2l2.4-13.8-10-9.8 13.9-2z"
                        />
                      </svg>
                    </span>
                  ))}
                </div>

                <textarea
                  className="feedback-textarea"
                  placeholder="Add a comment... (max 300 characters)"
                  value={comment}
                  maxLength={300}
                  onChange={(e) => setComment(e.target.value)}
                />
                <div className="feedback-counter" style={{
                  textAlign: "right",
                  fontSize: "13px",
                  color: comment.length >= 280 ? "#ef4444" : "#9ca3af",
                  marginTop: "6px",
                }}>
                  {comment.length}/300
                </div>

                {submitted && (
                  <p className="feedback-success">
                    ✅ Thank you! Your review has been submitted.
                  </p>
                )}

                <button
                  className="feedback-btn"
                  onClick={handleSubmit}
                  disabled={submitting}
                >
                  {submitting ? "Submitting..." : "Submit Now"}
                </button>
              </>
            )}

          </div>
        </div>
      </section>

    </div>
  );
}