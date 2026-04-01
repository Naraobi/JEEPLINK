import React, { useState } from 'react';
import logo from '../assets/logo.png';
import icondiscount from '../assets/discount.png'
import iconcash from '../assets/cash.png'
import './sidebar2.css';

// ── Government fare constants ────────────────────────────────────────────────
const BASE_KM          = 4.0;
const TRADITIONAL_BASE = 14.0;
const MODERN_BASE      = 17.0;
const TRADITIONAL_RATE = 2.00;   // per km after base coverage
const MODERN_RATE      = 2.40;   // per km after base coverage
const DISCOUNT_RATE    = 0.80;   // 20% off for students/PWD

// Mirrors the Kotlin calculateFare() exactly:
//   base fare covers first 4km
//   extra km charged at per-km rate
//   discount applied to the total (not just the extra)
//   result truncated to whole peso (Int cast)
function calculateFare(distanceKm, jeepneyType, isDiscounted) {
  const baseFare  = jeepneyType === 'traditional' ? TRADITIONAL_BASE : MODERN_BASE;
  const ratePerKm = jeepneyType === 'traditional' ? TRADITIONAL_RATE : MODERN_RATE;

  const raw = distanceKm <= BASE_KM
    ? baseFare
    : baseFare + (distanceKm - BASE_KM) * ratePerKm;

  const final = isDiscounted ? raw * DISCOUNT_RATE : raw;

  return Math.floor(final); // same as Kotlin .toInt() — truncates, not rounds
}

// ── Icons ─────────────────────────────────────────────────────────────────────
const IconBack = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 12H5M12 5l-7 7 7 7"/>
  </svg>
);

const IconPin = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
    <circle cx="12" cy="9" r="2.5" fill="white" stroke="currentColor" strokeWidth="2"/>
  </svg>
);

const IconBusTrad = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="5" width="20" height="14" rx="2"/>
    <path d="M2 10h20M7 5V3M17 5V3"/>
    <circle cx="7" cy="19" r="1.5" fill="currentColor" stroke="none"/>
    <circle cx="17" cy="19" r="1.5" fill="currentColor" stroke="none"/>
  </svg>
);

const IconBusModern = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="20" height="14" rx="4"/>
    <path d="M2 10h20"/>
    <circle cx="7" cy="18" r="1.5" fill="currentColor" stroke="none"/>
    <circle cx="17" cy="18" r="1.5" fill="currentColor" stroke="none"/>
  </svg>
);

const IconDiscount = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2L2 7l10 5 10-5-10-5z"/>
    <path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>
  </svg>
);

// ── Main Component ────────────────────────────────────────────────────────────
export default function RouteDetailPanel({ route, originStop, destStop, onClose }) {
  const [jeepneyType,  setJeepneyType]  = useState('traditional');
  const [isDiscounted, setIsDiscounted] = useState(false);

  if (!route) return null;

  const originKm = parseFloat(originStop?.cumulativeKm ?? 0);
  const destKm   = parseFloat(destStop?.cumulativeKm   ?? parseFloat(route.totalDistance ?? 0));
  const tripKm   = Math.abs(destKm - originKm) || parseFloat(route.totalDistance ?? 0);
  const fare     = calculateFare(tripKm, jeepneyType, isDiscounted);

  const stops     = route.stops ?? [];
  const originIdx = originStop ? stops.findIndex(s => s.name === originStop.name) : 0;
  const destIdx   = destStop   ? stops.findIndex(s => s.name === destStop.name)   : stops.length - 1;
  const start     = Math.min(originIdx < 0 ? 0 : originIdx, destIdx < 0 ? stops.length - 1 : destIdx);
  const end       = Math.max(originIdx < 0 ? 0 : originIdx, destIdx < 0 ? stops.length - 1 : destIdx);
  const tripStops = stops.slice(start, end + 1);

  return (
    <div className="s2-wrap">

      {/* ── Top bar — same style as sidebar 1 ── */}
      <div className="s2-topbar">
        <button className="s2-back" onClick={onClose} aria-label="Back">
          <IconBack />
        </button>
        <img src={logo} alt="JeepLink" className="s2logo" onError={e => e.target.style.display = 'none'} />
        <span className="s2-brand">JeepLink</span>
      </div>

      {/* ── Scrollable content ── */}
      <div className="s2-body">

        {/* Route title block */}
        <div className="s2-title-block">
          <h2 className="s2-route-name">Route {route.code}</h2>
          <div className="s2-route-desc">
            <IconPin />
            <span>{route.description || route.name}</span>
          </div>
        </div>

        {/* Route details card */}
        <div className="s2-card">
          <div className="s2-card-title">Route Details</div>

          {/* Fare */}
          <div className="s2-fare-block">
            <div className="s2-fare-label"> Estimated Fare</div>
            <div className="s2-fare-row">
              <div className="s2-fare-amount">
                <span className="s2-peso">₱</span>{fare}
              </div>
              <div className="s2-fare-icon">
                <img src={iconcash} alt="Cash" className="s2-cash-icon img" />
              </div>
            </div>
            {tripKm > 0 && (
              <div className="s2-fare-distance">{tripKm.toFixed(2)} km trip</div>
            )}
          </div>

          <div className="s2-divider" />

          {/* Jeepney type */}
          <div className="s2-section-label">Type of Jeepney</div>
          <div className="s2-type-row">
            <button
              className={`s2-type-btn ${jeepneyType === 'traditional' ? 'active' : ''}`}
              onClick={() => setJeepneyType('traditional')}
            >
              <IconBusTrad /> Traditional
            </button>
            <button
              className={`s2-type-btn ${jeepneyType === 'modern' ? 'active' : ''}`}
              onClick={() => setJeepneyType('modern')}
            >
              <IconBusModern /> Modern
            </button>
          </div>

          <div className="s2-divider" />

          {/* Discount toggle */}
          <div className="s2-discount-row">
            <div className="s2-discount-left">
              <div className="s2-discount-icon">
                <img src={icondiscount} alt="Discount" className="s2-discount-icon img">
                </img>
              </div>
              <div>
                <div className="s2-discount-title">Student/PWD Discount</div>
                <div className="s2-discount-sub">−20% applied</div>
              </div>
            </div>
            <button
              className={`s2-toggle ${isDiscounted ? 'on' : ''}`}
              onClick={() => setIsDiscounted(v => !v)}
            >
              <span className="s2-toggle-thumb" />
            </button>
          </div>

          {/* Fare breakdown — only shown if extra km applies */}
          {tripKm > BASE_KM && (
            <>
              <div className="s2-divider" />
              <div className="s2-breakdown">
                <div className="s2-breakdown-row">
                  <span>Base fare ({BASE_KM}km)</span>
                  <span>₱{jeepneyType === 'traditional' ? TRADITIONAL_BASE : MODERN_BASE}</span>
                </div>
                <div className="s2-breakdown-row">
                  <span>+{(tripKm - BASE_KM).toFixed(2)}km @ ₱{jeepneyType === 'traditional' ? TRADITIONAL_RATE : MODERN_RATE}/km</span>
                  <span>₱{((tripKm - BASE_KM) * (jeepneyType === 'traditional' ? TRADITIONAL_RATE : MODERN_RATE)).toFixed(2)}</span>
                </div>
                {isDiscounted && (
                  <div className="s2-breakdown-row">
                    <span>Student/PWD discount (−20%)</span>
                    <span>−₱{((jeepneyType === 'traditional' ? TRADITIONAL_BASE : MODERN_BASE) + (tripKm - BASE_KM) * (jeepneyType === 'traditional' ? TRADITIONAL_RATE : MODERN_RATE)) * 0.20 |0}</span>
                  </div>
                )}
                <div className="s2-breakdown-row total">
                  <span>Total</span>
                  <span>₱{fare}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Major Stops */}
        {tripStops.length > 0 && (
          <div className="s2-stops-section">
            <div className="s2-stops-header">
              <span className="s2-stops-title">Major Stops</span>
              <span className="s2-stops-badge">{tripStops.length}</span>
            </div>
            <div className="s2-stops-list">
              {tripStops.map((stop, i) => {
                const isFirst = i === 0;
                const isLast  = i === tripStops.length - 1;
                return (
                  <div key={i} className="s2-stop">
                    <div className="s2-stop-track">
                      <div className={`s2-stop-dot ${isFirst ? 'first' : isLast ? 'last' : ''}`} />
                      {!isLast && <div className="s2-stop-line" />}
                    </div>
                    <div className="s2-stop-content">
                      <div className={`s2-stop-name ${isFirst || isLast ? 'bold' : ''}`}>{stop.name}</div>
                      <div className="s2-stop-km">{stop.cumulativeKm} km</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}