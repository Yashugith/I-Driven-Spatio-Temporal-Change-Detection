// src/pages/Dashboard.jsx
import React, { useRef, useState, useEffect } from "react";
import DashboardMap from "../components/DashboardMap";
import config from "../config"; // keep your config if used elsewhere
import axios from "axios";

export default function Dashboard({ onNavigate }) {
  const infoRef = useRef(null);

  // local state for picked location (numeric + display)
  const [location, setLocation] = useState(null);
  const [loadingGeo, setLoadingGeo] = useState(false);

  // if there is a saved location in localStorage (user came back), show it
  useEffect(() => {
    try {
      const raw = localStorage.getItem("selectedLocation");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.lat && parsed.lon) {
          setLocation({
            lat: Number(parsed.lat),
            lon: Number(parsed.lon),
            latStr: Number(parsed.lat).toFixed(6),
            lonStr: Number(parsed.lon).toFixed(6),
            state: parsed.state || "Unknown",
            city: parsed.city || "Unknown",
            place: parsed.place || "",
          });
        }
      }
    } catch (e) {
      // ignore parse errors
    }
  }, []);

  // called by DashboardMap when user clicks
  const handleLocationPicked = async ({ latitude, longitude }) => {
    const lat = Number(latitude);
    const lon = Number(longitude);

    // immediate UI feedback
    setLocation({
      lat,
      lon,
      latStr: lat.toFixed(6),
      lonStr: lon.toFixed(6),
      state: "Fetching...",
      city: "Fetching...",
      place: "",
    });

    // persist for other pages
    localStorage.setItem("selectedLocation", JSON.stringify({ lat, lon }));

    // scroll to info panel so user sees selection
    setTimeout(() => infoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);

    // try backend reverse-geocode (optional)
    try {
      setLoadingGeo(true);
      const resp = await axios.get(`${config.BACKEND_URL || ""}/api/location-info`, {
        params: { lat, lon },
        timeout: 7000,
      });
      const data = resp.data || {};
      const stateName = data.state || "Unknown";
      const cityName = data.city || "Unknown";
      const place = data.place || `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
      setLocation((prev) => ({ ...prev, state: stateName, city: cityName, place }));
      // persist resolved names
      localStorage.setItem("selectedLocation", JSON.stringify({ lat, lon, state: stateName, city: cityName, place }));
    } catch (err) {
      // fallback: keep Unknown, but keep coords
      setLocation((prev) => ({ ...prev, state: "Unknown", city: "Unknown", place: `${lat.toFixed(6)}, ${lon.toFixed(6)}` }));
    } finally {
      setLoadingGeo(false);
    }
  };

  // navigation helper (ensures numeric coords passed)
  const navigateTo = (route) => {
    if (!onNavigate) return;
    if (!location) {
      alert("Please click on the map to pick a location first.");
      return;
    }
    onNavigate(route, { location: { latitude: Number(location.lat), longitude: Number(location.lon) } });
  };

  return (
    <div style={{ display: "flex", gap: 20, padding: 20 }}>
      <aside style={{ width: 240 }}>
        <h2 style={{ color: "#20b3ff" }}>Dashboard</h2>
        <div style={{ marginTop: 20 }}>
          <button className="sidebar-btn" onClick={() => navigateTo("past")}>Past Analysis</button>
          <button className="sidebar-btn" onClick={() => navigateTo("current")}>Current Condition</button>
          <button className="sidebar-btn" onClick={() => navigateTo("future")}>Future Prediction</button>
          <button className="sidebar-btn" onClick={() => onNavigate && onNavigate("settings")}>Settings</button>
        </div>
        <div style={{ marginTop: 30 }}>
          <button className="logout-btn" onClick={() => onNavigate && onNavigate("logout")}>Logout</button>
        </div>
      </aside>

      <div style={{ flex: 1 }}>
        <div style={{ borderRadius: 8, overflow: "hidden", background: "#111827", padding: 8 }}>
          <DashboardMap
            initialCenter={location ? { lat: location.lat, lon: location.lon } : { lat: 20.0, lon: 78.0 }}
            picked={location ? { lat: location.lat, lon: location.lon } : null}
            onLocationPicked={handleLocationPicked}
          />
        </div>

        <div ref={infoRef} style={{ marginTop: 24, background: "#082032", color: "#dbeafe", padding: 24, borderRadius: 10 }}>
          <h3 style={{ color: "#2bb0ff" }}>Selected Location</h3>

          {!location ? (
            <p>Click on the map to select a location.</p>
          ) : (
            <div>
              <p><strong>Latitude:</strong> {location.latStr}</p>
              <p><strong>Longitude:</strong> {location.lonStr}</p>
              <p><strong>State:</strong> {location.state}</p>
              <p><strong>City:</strong> {location.city}</p>
              <p><strong>Place:</strong> {location.place}</p>

              <div style={{ marginTop: 12, display: "flex", gap: 12 }}>
                <button onClick={() => navigateTo("past")} className="cta">Past Analysis</button>
                <button onClick={() => navigateTo("current")} className="cta outline">Current Condition</button>
                <button onClick={() => navigateTo("future")} className="cta outline">Future Prediction</button>
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        .sidebar-btn {
          display:block;
          width:100%;
          margin-bottom:12px;
          background:#0b1220;
          color:#cbd5e1;
          border:none;
          padding:12px;
          border-radius:10px;
          text-align:left;
          cursor:pointer;
        }
        .logout-btn { display:block; width:100%; background:#7f1d1d; color:#fff; border:none; padding:12px; border-radius:8px; cursor:pointer; }
        .cta { background:#2b8cff; color:white; padding:10px 16px; border-radius:8px; border:none; cursor:pointer; }
        .cta.outline { background:transparent; border:1px solid rgba(255,255,255,0.08); color:#cfe9ff; }
      `}</style>
    </div>
  );
}
