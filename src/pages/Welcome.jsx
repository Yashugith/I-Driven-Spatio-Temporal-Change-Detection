// src/pages/Welcome.jsx
import React from "react";

export default function Welcome({ onNavigate = () => {} }) {
  return (
    <div className="welcome-root">
      {/* Top bar */}
      <header className="welcome-header">
        <div /> {/* left side empty for now */}
        <div className="header-right">Demo</div>
      </header>

      {/* Hero section */}
      <main className="hero">
        <div className="hero-inner">
          <h1 className="hero-title">
            AI-Driven Spatio-Temporal Change Detection in India
          </h1>

          <p className="hero-sub">
            Explore past, present &amp; future land-use changes powered by AI,
            Google Earth Engine &amp; Deep Learning.
          </p>

          <div className="hero-actions">
            {/* Opens the interactive map page */}
            <button
              className="btn-primary"
              onClick={() => onNavigate("map")}
            >
              Map
            </button>

            {/* Takes user to registration flow */}
            <button
              className="btn-secondary"
              onClick={() => onNavigate("register")}
            >
              Register
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="welcome-footer">
        Built for demo · Step 1 — Welcome Page
      </footer>
    </div>
  );
}
