import React from "react";
import { Link } from "react-router-dom";
import termsImage from "../assets/terms.png";
import accountIcon from "../assets/account.png";
import conductIcon from "../assets/conduct.png";
import "./Terms.css";

const Terms = () => {
  return (
    <div className="terms-page">
      {/* ── Hero ── */}
      <section className="terms-hero">
        <img src={termsImage} alt="Terms and Conditions" className="terms-hero-img" />
        <h1 className="terms-title">
          Terms and <span className="terms-title-accent">Conditions</span>
        </h1>
        <p className="terms-subtitle">
          Welcome to JeepLink. These terms govern your use of our premium transport ecosystem.
          By accessing our services, you agree to a standard of kinetic motion and mutual respect.
        </p>
      </section>

      {/* ── Body ── */}
      <div className="terms-body">

        {/* 1. Introduction */}
        <section className="terms-section">
          <h2 className="terms-section-title">1. Introduction</h2>
          <p className="terms-text">
            This document constitutes a legally binding agreement between you and JeepLink Transport
            System. These terms apply to all visitors, users, and others who access or use the Service.
          </p>
        </section>

        {/* 2. User Responsibilities */}
        <section className="terms-section">
          <h2 className="terms-section-title">2. User Responsibilities</h2>
          <div className="terms-cards">
            <div className="terms-card">
              <div className="terms-card-icon">
                <img src={accountIcon} alt="Account Security" className="terms-card-icon-img" />
              </div>
              <h3 className="terms-card-title">Account Security</h3>
              <p className="terms-card-text">
                Users are responsible for maintaining the confidentiality of their login credentials
                and for all activities that occur under their account.
              </p>
            </div>

            <div className="terms-card">
              <div className="terms-card-icon">
                <img src={conductIcon} alt="Conduct" className="terms-card-icon-img" />
              </div>
              <h3 className="terms-card-title">Conduct</h3>
              <p className="terms-card-text">
                We require professional behavior. Any form of harassment, disruption of service, or
                abuse of the system will result in immediate termination of access.
              </p>
            </div>
          </div>
        </section>

        {/* 3. Fare Policies */}
        <section className="terms-section">
          <h2 className="terms-section-title">3. Fare Policies</h2>
          <div className="terms-fare-box">
            <p className="terms-text">
              JeepLink operates on a dynamic pricing model to ensure maximum efficiency during peak hours.
              All fares are calculated based on distance, time, and service tier.
            </p>
            <ul className="terms-list">
              <li>
                <strong>Standard Fare:</strong> Base rate + dynamic fare applied at the start of the journey.
              </li>
              <li>
                <strong>Taxes:</strong> All listed prices are inclusive of applicable local transport tolls and taxes.
              </li>
            </ul>
          </div>
        </section>

        {/* 4. Privacy Policy */}
        <section className="terms-section">
          <h2 className="terms-section-title">4. Privacy Policy</h2>
          <p className="terms-text">
            Your privacy is our priority. Our data collection and usage practices are governed by our
            Global Privacy Standard. We use your location data solely to provide real-time route
            optimization and estimated arrival times.
          </p>
          <a href="/privacy" className="terms-link">
            View Full Privacy Policy
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </a>
        </section>

        {/* 5. Contact Information */}
        <section className="terms-section">
          <h2 className="terms-section-title">5. Contact Information</h2>
          <p className="terms-text">
            Questions regarding these terms or the JeepLink system should be directed to our legal department.
          </p>
          <Link to="/contact" className="terms-contact-btn">
            Contact Us
          </Link>
        </section>

      </div>

    </div>
  );
};

export default Terms;