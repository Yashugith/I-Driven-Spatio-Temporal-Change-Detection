// src/pages/Settings.jsx
import React, { useEffect, useState } from "react";

function applyTheme(theme) {
  const body = document.body;
  body.classList.remove("theme-dark", "theme-light");
  const cls = theme === "light" ? "theme-light" : "theme-dark";
  body.classList.add(cls);
  localStorage.setItem("theme", theme === "light" ? "light" : "dark");
}

export default function Settings({ onNavigate }) {
  const [theme, setTheme] = useState("dark");
  const [useLastLocation, setUseLastLocation] = useState(true);
  const [showHelpText, setShowHelpText] = useState(true);

  // Load saved settings on first render
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "dark";
    const savedUseLastLocation = localStorage.getItem("useLastLocation");
    const savedShowHelpText = localStorage.getItem("showHelpText");

    setTheme(savedTheme);
    applyTheme(savedTheme);

    if (savedUseLastLocation !== null) {
      setUseLastLocation(savedUseLastLocation === "true");
    }
    if (savedShowHelpText !== null) {
      setShowHelpText(savedShowHelpText === "true");
    }
  }, []);

  // When theme changes from the UI
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("useLastLocation", String(useLastLocation));
  }, [useLastLocation]);

  useEffect(() => {
    localStorage.setItem("showHelpText", String(showHelpText));
  }, [showHelpText]);

  return (
    <div className="settings-page">
      <div className="settings-card">
        <div className="settings-header">
          <h2>Settings</h2>
          <p>Customize how your dashboard behaves.</p>
        </div>

        {/* THEME SECTION */}
        <section className="settings-section">
          <h3>Theme</h3>
          <p className="settings-description">
            Switch between light and dark mode for the whole app.
          </p>
          <div className="settings-row">
            <label className="settings-radio">
              <input
                type="radio"
                name="theme"
                value="dark"
                checked={theme === "dark"}
                onChange={() => setTheme("dark")}
              />
              <span>Dark mode</span>
            </label>

            <label className="settings-radio">
              <input
                type="radio"
                name="theme"
                value="light"
                checked={theme === "light"}
                onChange={() => setTheme("light")}
              />
              <span>Light mode</span>
            </label>
          </div>
        </section>

        {/* LOCATION SECTION */}
        <section className="settings-section">
          <h3>Location</h3>
          <p className="settings-description">
            These options affect how your map pages behave.
          </p>

          <label className="settings-toggle">
            <input
              type="checkbox"
              checked={useLastLocation}
              onChange={(e) => setUseLastLocation(e.target.checked)}
            />
            <div className="settings-toggle-body">
              <span className="settings-toggle-title">
                Use last selected location
              </span>
              <span className="settings-toggle-sub">
                When you open the dashboard, automatically load the last
                location you clicked on the map.
              </span>
            </div>
          </label>
        </section>

        {/* UI SECTION */}
        <section className="settings-section">
          <h3>Interface</h3>
          <label className="settings-toggle">
            <input
              type="checkbox"
              checked={showHelpText}
              onChange={(e) => setShowHelpText(e.target.checked)}
            />
            <div className="settings-toggle-body">
              <span className="settings-toggle-title">Show helper text</span>
              <span className="settings-toggle-sub">
                Show small instructions / tips on different pages.
              </span>
            </div>
          </label>
        </section>

        <div className="settings-footer">
          <span className="settings-saved">
            Settings are saved automatically ✅
          </span>
          <div className="settings-buttons">
            <button
              className="settings-btn secondary"
              onClick={() => onNavigate && onNavigate("dashboard")}
            >
              Back to Dashboard
            </button>
            <button
              className="settings-btn danger"
              onClick={() => onNavigate && onNavigate("logout")}
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .settings-page {
          min-height: 100vh;
          display: flex;
          justify-content: center;
          align-items: flex-start;
          padding: 40px 16px;
        }
        .settings-card {
          width: 100%;
          max-width: 680px;
          background: rgba(15, 23, 42, 0.9);
          border-radius: 16px;
          padding: 24px;
          box-shadow: 0 20px 40px rgba(15, 23, 42, 0.7);
          backdrop-filter: blur(16px);
        }
        body.theme-light .settings-card {
          background: #ffffff;
          box-shadow: 0 20px 40px rgba(15, 23, 42, 0.1);
        }

        .settings-header h2 {
          font-size: 24px;
          margin-bottom: 4px;
          color: #38bdf8;
        }
        body.theme-light .settings-header h2 {
          color: #2563eb;
        }
        .settings-header p {
          margin: 0;
          font-size: 14px;
          opacity: 0.8;
        }

        .settings-section {
          margin-top: 24px;
          padding-top: 16px;
          border-top: 1px solid rgba(148, 163, 184, 0.4);
        }
        .settings-section h3 {
          margin: 0 0 4px;
          font-size: 18px;
        }
        .settings-description {
          margin: 0 0 12px;
          font-size: 13px;
          opacity: 0.8;
        }

        .settings-row {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
        }

        .settings-radio {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 10px 14px;
          border-radius: 999px;
          border: 1px solid rgba(148, 163, 184, 0.5);
          cursor: pointer;
          font-size: 14px;
        }
        .settings-radio input {
          accent-color: #38bdf8;
        }
        body.theme-light .settings-radio input {
          accent-color: #2563eb;
        }

        .settings-toggle {
          display: flex;
          gap: 12px;
          align-items: flex-start;
          padding: 10px 0;
          cursor: pointer;
        }
        .settings-toggle input {
          margin-top: 3px;
          accent-color: #38bdf8;
        }
        body.theme-light .settings-toggle input {
          accent-color: #2563eb;
        }
        .settings-toggle-body {
          flex: 1;
        }
        .settings-toggle-title {
          display: block;
          font-size: 14px;
          font-weight: 600;
        }
        .settings-toggle-sub {
          display: block;
          font-size: 12px;
          opacity: 0.8;
          margin-top: 2px;
        }

        .settings-footer {
          margin-top: 28px;
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          align-items: center;
          justify-content: space-between;
        }
        .settings-saved {
          font-size: 12px;
          opacity: 0.8;
        }

        .settings-buttons {
          display: flex;
          gap: 10px;
        }
        .settings-btn {
          padding: 8px 14px;
          border-radius: 999px;
          border: none;
          font-size: 14px;
          cursor: pointer;
        }
        .settings-btn.secondary {
          background: transparent;
          border: 1px solid rgba(148, 163, 184, 0.7);
          color: inherit;
        }
        .settings-btn.danger {
          background: #b91c1c;
          color: white;
        }
        body.theme-light .settings-btn.danger {
          background: #dc2626;
        }
      `}</style>
    </div>
  );
}
