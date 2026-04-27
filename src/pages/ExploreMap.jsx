// src/pages/ExploreMap.jsx
import React, { useState } from "react";
import DashboardMap from "../components/DashboardMap";

export default function ExploreMap({ onNavigate }) {
  const [picked, setPicked] = useState(null);

  const handleLocationPicked = ({ latitude, longitude }) => {
    setPicked({
      lat: Number(latitude),
      lon: Number(longitude),
    });
  };

  return (
    <div className="explore-map-root">
      <header className="explore-map-header">
        <button
          className="explore-back-btn"
          onClick={() => onNavigate && onNavigate("welcome")}
        >
          ← Back
        </button>
        <div className="explore-title">Explore India Map</div>
        <div className="explore-spacer" />
      </header>

      <main className="explore-main">
        <div className="explore-map-card">
          <DashboardMap
            initialCenter={{ lat: 21.0, lon: 78.0 }}  
            picked={picked}
            onLocationPicked={handleLocationPicked}
          />
        </div>

        <div className="explore-info">
          {!picked ? (
            <span>Click anywhere on the map to see the coordinates.</span>
          ) : (
            <span>
              Selected • Lat: <strong>{picked.lat.toFixed(4)}</strong> · Lon:{" "}
              <strong>{picked.lon.toFixed(4)}</strong>
            </span>
          )}
        </div>
      </main>

      <style>{`
        .explore-map-root {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: radial-gradient(circle at top, #020617, #020617 55%, #020617 100%);
          color: #e5e7eb;
        }
        .explore-map-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 14px 22px;
        }
        .explore-back-btn {
          border: none;
          border-radius: 999px;
          padding: 8px 14px;
          background: rgba(15,23,42,0.95);
          color: #e5e7eb;
          cursor: pointer;
          font-size: 13px;
        }
        .explore-title {
          font-weight: 600;
          font-size: 16px;
          color: #38bdf8;
        }
        .explore-spacer {
          width: 80px;
        }
        .explore-main {
          flex: 1;
          padding: 10px 20px 20px;
          display:flex;
          flex-direction:column;
          gap:12px;
        }
        .explore-map-card {
          flex:1;
          min-height: 420px;
          background: #020617;
          border-radius: 18px;
          overflow: hidden;
          box-shadow: 0 20px 40px rgba(0,0,0,0.6);
        }
        .explore-info {
          font-size: 13px;
          color: #9ca3af;
          padding: 8px 4px 4px;
        }
        @media (max-width: 640px) {
          .explore-main { padding: 8px 12px 14px; }
        }
      `}</style>
    </div>
  );
}
