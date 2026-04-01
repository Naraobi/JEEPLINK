import React from "react";
import { Link } from "react-router-dom";
import privacyImage from "../assets/privacy.png";
import ldIcon from "../assets/LD.png";
import deviceIcon from "../assets/Device.png";
import adIcon from "../assets/AD.png";
import "../components/Privacy.css";

const Privacy = () => {
  return (
    <div className="privacy-page">

      {/* ── Hero ── */}
      <section className="privacy-hero">
        <img src={privacyImage} alt="Privacy Policy" className="privacy-hero-img" />
        <h1 className="privacy-title">
          Privacy <span className="privacy-title-accent">Policy</span>
        </h1>
        <p className="privacy-subtitle">
          We are committed to transparency in how JeepLink handles your data.
          Our kinetic concierge system is built on trust, ensuring your journey
          remains secure and private.
        </p>
      </section>

      {/* ── Body ── */}
      <div className="privacy-body">

        {/* 1. Data Collection */}
        <section className="privacy-section">
          <h2 className="privacy-section-title">1. Data Collection</h2>
          <div className="privacy-collection-box">
            <p className="privacy-text">
              To provide a high-end transportation experience, JeepLink collects specific information
              required to manage and optimize your fleet operations.
            </p>
            <div className="privacy-data-cards">
              <div className="privacy-data-card">
                <img src={ldIcon} alt="Location Data" className="privacy-data-icon" />
                <h4 className="privacy-data-card-title">Location Data</h4>
                <p className="privacy-data-card-text">
                  We may access your GPS data only to provide "Get Directions" and find the nearest Jeepney routes.
                </p>
              </div>
              <div className="privacy-data-card">
                <img src={deviceIcon} alt="Device Info" className="privacy-data-icon" />
                <h4 className="privacy-data-card-title">Device Info</h4>
                <p className="privacy-data-card-text">
                  Browser type, IP addresses, and mobile device identifiers.
                </p>
              </div>
              <div className="privacy-data-card">
                <img src={adIcon} alt="Account Details" className="privacy-data-icon" />
                <h4 className="privacy-data-card-title">Account Details</h4>
                <p className="privacy-data-card-text">
                  Full names, corporate email addresses, and contact numbers.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Use of Data */}
        <section className="privacy-section">
          <h2 className="privacy-section-title">2. Use of Data</h2>
          <ul className="privacy-check-list">
            <li>
              <span className="privacy-check-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                  stroke="#735C00" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="9 12 11 14 15 10" />
                </svg>
              </span>
             <strong>To calculate accurate fares from your specific origin to destination.</strong> 
            </li>
            <li>
              <span className="privacy-check-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                  stroke="#735C00" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="9 12 11 14 15 10" />
                </svg>
              </span>
             <strong>To improve system reliability by analyzing "Error Rates" and "Binary Success" in our usability tasks.</strong> 
            </li>
            <li>
              <span className="privacy-check-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                  stroke="#735C00" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="9 12 11 14 15 10" />
                </svg>
              </span>
            <strong> To respond to inquiries submitted through our feedback system.</strong> 
            </li>
          </ul>
        </section>

        {/* 3. Data Security */}
        <section className="privacy-section">
          <h2 className="privacy-section-title">3. Data Security</h2>
          <p className="privacy-text">
            We implement security measures to protect your account, including encrypted password verification.
          </p>
          <div className="privacy-security-cards">
            <div className="privacy-security-card">
              <h4 className="privacy-security-card-title">Third-Party Sharing</h4>
              <p className="privacy-security-card-text">
                We do not sell your personal data. We may share anonymized "Feedback Trends" with urban
                planners to improve Davao's transit system.
              </p>
            </div>
            <div className="privacy-security-card">
              <h4 className="privacy-security-card-title">Secure Password Hashing</h4>
              <p className="privacy-security-card-text">
                You may request to view, edit, or delete your account data at any time by contacting us at
                jeeplinkbus@gmail.com.
              </p>
            </div>
          </div>
        </section>

        {/* 5. Your Digital Rights */}
        <section className="privacy-section">
          <h2 className="privacy-section-title">4. Your Digital Rights</h2>
          <p className="privacy-text">
            JeepLink empowers you with full control over your personal data. You have the right to access,
            rectify, or request deletion of your information at any time.
          </p>
          <div className="privacy-rights-cards">
            <div className="privacy-rights-card">
              <h4 className="privacy-rights-card-title">Request Data Access</h4>
              <p className="privacy-rights-card-text">
                Request a copy of all information stored in your JeepLink account.
              </p>
            </div>
            <div className="privacy-rights-card">
              <h4 className="privacy-rights-card-title">Delete Account</h4>
              <p className="privacy-rights-card-text">
                Permanently remove your account and all associated personal records.
              </p>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
};

export default Privacy;