import { useState } from "react";
import { collection, addDoc, getDocs, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/firebase";
import "./ContactForm.css";
import locationIcon from "../assets/location.png";
import emailIcon    from "../assets/email.png";
import phoneIcon    from "../assets/phonecall.png";

function ContactForm() {
  const [form,      setForm]      = useState({ name: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);
  const [sending,   setSending]   = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const snapshot  = await getDocs(collection(db, "messages"));
      const count     = snapshot.size + 1;
      const messageId = `MSG${String(count).padStart(3, "0")}`;

      await addDoc(collection(db, "messages"), {
        messageId,
        name:    form.name.trim(),
        email:   form.email.trim(),
        message: form.message.trim(),
        date:    serverTimestamp(),
      });

      setSubmitted(true);
      setForm({ name: "", email: "", message: "" });
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="contact-page">
      <div className="contact-main">

        {/* ══ LEFT PANEL ══ */}
        <div className="contact-left">

          {/* Hero text */}
          <div>
            <h1 className="contact-hero-title">Get in Touch</h1>
            <p className="contact-hero-sub">
              We're here to assist you. Contact us through email and social media.
            </p>
          </div>

          {/* Contact info */}
          <div className="contact-info-list">
            <div className="contact-info-item">
              <img src={locationIcon} alt="Location" className="info-icon" />
              <div className="info-content">
                <p className="info-label">Location</p>
                <p className="info-value">
                  Southwestern University PHINMA
                  Urgello Street, Cebu City, 6000
                </p>
              </div>
            </div>

            <div className="contact-info-item">
              <img src={emailIcon} alt="Email" className="info-icon" />
              <div className="info-content">
                <p className="info-label">Email Us</p>
                <p className="info-value">jeeplinkcebu@gmail.com</p>
              </div>
            </div>

            <div className="contact-info-item">
              <img src={phoneIcon} alt="Phone" className="info-icon" />
              <div className="info-content">
                <p className="info-label">Call Us</p>
                <p className="info-value">09326793490</p>
              </div>
            </div>
          </div>

          {/* Social links */}
          <div className="contact-social-block">
            <p className="contact-social-label">
              You can also reach us directly through our social media.
            </p>
            <div className="contact-socials">
              {/* Facebook */}
              <a href="#" className="social-btn" aria-label="Facebook">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
                </svg>
              </a>
              {/* LinkedIn */}
              <a href="#" className="social-btn" aria-label="LinkedIn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z"/>
                  <circle cx="4" cy="4" r="2"/>
                </svg>
              </a>
              {/* X / Twitter */}
              <a href="#" className="social-btn" aria-label="X">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </a>
              {/* Instagram */}
              <a href="#" className="social-btn" aria-label="Instagram">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                  <circle cx="12" cy="12" r="4"/>
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>
                </svg>
              </a>
            </div>
          </div>

        </div>

        {/* ══ RIGHT PANEL — FORM CARD ══ */}
        <div className="contact-form-card">
          <h2 className="form-card-title">Send Us a Message</h2>
          <p className="form-card-sub">
            Fill out the form below and we'll get back to you shortly.
          </p>

          {submitted ? (
            <div className="form-success">
              ✅ Thank you! We'll get back to you soon.
            </div>
          ) : (
            <form className="contact-form" onSubmit={handleSubmit}>

              <div className="cf-field">
                <label htmlFor="cf-name">Name</label>
                <input
                  id="cf-name"
                  name="name"
                  type="text"
                  placeholder="Enter name"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="cf-field">
                <label htmlFor="cf-email">Email Address</label>
                <input
                  id="cf-email"
                  name="email"
                  type="email"
                  placeholder="Enter email address"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="cf-field">
                <label htmlFor="cf-message">Message</label>
                <textarea
                  id="cf-message"
                  name="message"
                  placeholder="Enter message"
                  rows={5}
                  value={form.message}
                  onChange={handleChange}
                  required
                />
              </div>

              <button type="submit" className="cf-submit" disabled={sending}>
                {sending ? "Sending..." : "Submit Now"}
              </button>

            </form>
          )}
        </div>

      </div>
    </div>
  );
}

export default ContactForm;