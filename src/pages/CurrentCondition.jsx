// src/pages/CurrentCondition.jsx
import React, { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import axios from "axios";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer
} from "recharts";

/* Fix Leaflet icons for Vite/Esm */
const iconRetinaUrl = new URL("leaflet/dist/images/marker-icon-2x.png", import.meta.url).href;
const iconUrl = new URL("leaflet/dist/images/marker-icon.png", import.meta.url).href;
const shadowUrl = new URL("leaflet/dist/images/marker-shadow.png", import.meta.url).href;
L.Icon.Default.mergeOptions({ iconRetinaUrl, iconUrl, shadowUrl });

/* ---------- helpers ---------- */
function hashStringToInt(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h) + s.charCodeAt(i);
    h = h & 0xffffffff;
  }
  return Math.abs(h);
}
function seededNoise(seed, x) {
  const a = (seed % 1009) / 1009.0;
  return Math.sin((x * 0.37 + a * 7.13) * (1 + (seed % 7) * 0.03)) * (0.5 + (seed % 5) * 0.1);
}
function ndColor(v) {
  if (v > 0.45) return "#2ff2d6";
  if (v > 0.25) return "#9be78f";
  return "#f5a524";
}

/* ---------- synthetic snapshot generator (deterministic) ---------- */
function generateCurrentSnapshot(lat = 12.97, lon = 77.59) {
  const seed = hashStringToInt(`${lat.toFixed(6)},${lon.toFixed(6)}`);
  const latBand = Math.floor((lat + 90) / 10);
  const forest = Math.max(5, 30 + (latBand % 6) * 2 + (seed % 7) - 3 + seededNoise(seed, 1) * 4);
  const water = Math.max(1, 3 + (Math.abs(Math.sin(lat * 0.05)) * 4) + seededNoise(seed, 2));
  const cropland = Math.max(5, 20 + ((seed >> 3) % 10) + seededNoise(seed, 3) * 5);
  const built = Math.max(2, 10 + ((seed >> 6) % 15) + Math.abs(seededNoise(seed, 4)) * 6);

  const total = forest + water + cropland + built;
  const scale = 100 / total;
  const forestPct = Math.round(forest * scale);
  const waterPct = Math.round(water * scale);
  const croplandPct = Math.round(cropland * scale);
  const builtPct = Math.max(1, 100 - (forestPct + waterPct + croplandPct));

  const ndvi = Math.min(0.9, Math.max(0.02, 0.12 + 0.008 * forestPct + 0.004 * croplandPct + 0.02 * seededNoise(seed, 10)));

  const dense = Math.round(builtPct * (0.45 + (seed % 10) / 50));
  const moderate = Math.round(builtPct * (0.35 + ((seed >> 4) % 8) / 80));
  const sparse = Math.max(0, builtPct - dense - moderate);

  const rows = 8, cols = 8;
  const heat = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      const v = Math.min(1, Math.max(0, 0.15 + 0.8 * Math.exp(-((r - rows / 2) ** 2 + (c - cols / 2) ** 2) / 10) + 0.15 * seededNoise(seed, r * 7 + c)));
      return Math.round(v * 1000) / 1000;
    })
  );

  const coastBase = ((seed % 11) - 5) / 10;
  const coastScore = Math.min(1, Math.max(0, 0.5 + coastBase + seededNoise(seed, 99) * 0.3));
  const hazard = coastScore > 0.7 ? "High" : coastScore > 0.4 ? "Medium" : "Low";

  const summary = `Current snapshot (NDVI=${ndvi.toFixed(2)}; built-up ${builtPct}%).`;
  const insights = [];
  if (ndvi < 0.2) insights.push("Targeted green infrastructure where NDVI is low.");
  else insights.push("Maintain existing vegetation; consider conservation measures.");
  if (builtPct > 25) insights.push("Urban densification & green roofs to reduce sprawl.");
  else insights.push("Plan for sustainable growth; preserve agricultural & forest patches.");
  if (hazard === "High") insights.push("Coastal hazard high — immediate monitoring & soft engineering recommended.");
  else if (hazard === "Medium") insights.push("Coastal hazard moderate — local monitoring advised.");

  return {
    landcover: [
      { name: "Forest", value: forestPct, color: "#34c759" },
      { name: "Water", value: waterPct, color: "#2bb3ff" },
      { name: "Cropland", value: croplandPct, color: "#f4a261" },
      { name: "Built", value: builtPct, color: "#ef476f" },
    ],
    ndvi,
    urbanDonut: [
      { name: "Dense", value: dense },
      { name: "Moderate", value: moderate },
      { name: "Sparse", value: sparse },
    ],
    urbanHeatmap: { rows, cols, data: heat },
    coastline: { hazard, score: coastScore },
    summary,
    insights
  };
}

/* ---------- safe renderer for heat grid ---------- */
function renderHeatGrid(hm) {
  if (!hm || !Array.isArray(hm.data)) {
    return <div style={{ color: "#cfe9ff" }}>No heatmap</div>;
  }
  return hm.data.map((row, rIdx) => (
    <div key={rIdx} style={{ display: "flex" }}>
      {Array.isArray(row) ? row.map((val, cIdx) => {
        const intensity = Math.min(1, Math.max(0, Number(val) || 0));
        const r = Math.round(200 * intensity + 40);
        const g = Math.round(40 * (1 - intensity));
        const b = Math.round(40 * (1 - intensity));
        return <div key={cIdx} title={String(val)} style={{ width: 16, height: 16, margin: 2, background: `rgb(${r},${g},${b})`, borderRadius: 3 }} />;
      }) : null}
    </div>
  ));
}

/* ---------- Error boundary ---------- */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasErr: false, err: null };
  }
  static getDerivedStateFromError(err) {
    return { hasErr: true, err };
  }
  componentDidCatch(err) {
    console.error("ErrorBoundary caught:", err);
  }
  render() {
    if (this.state.hasErr) {
      return (
        <div style={{ padding: 18 }}>
          <h2>Something went wrong rendering this panel.</h2>
          <pre style={{ whiteSpace: "pre-wrap" }}>{String(this.state.err)}</pre>
          <button onClick={() => window.location.reload()}>Reload</button>
        </div>
      );
    }
    return this.props.children;
  }
}

/* ---------- normalize location shapes ---------- */
function normalizeSelectedLocation(raw) {
  if (!raw) return null;
  const o = { ...raw };
  // possible shapes: { latitude, longitude }, { lat, lon }, { latlng: [lat,lon] }, { geometry: { coordinates: [lon,lat] } }
  if (!o.latitude) {
    if (o.lat) o.latitude = o.lat;
    else if (Array.isArray(o.latlng)) o.latitude = o.latlng[0];
    else if (o.geometry && Array.isArray(o.geometry.coordinates)) o.latitude = o.geometry.coordinates[1];
  }
  if (!o.longitude) {
    if (o.lon) o.longitude = o.lon;
    else if (Array.isArray(o.latlng)) o.longitude = o.latlng[1];
    else if (o.geometry && Array.isArray(o.geometry.coordinates)) o.longitude = o.geometry.coordinates[0];
  }
  if (!o.display_name) {
    o.display_name = o.display_name || o.name || o.city || o.town || o.village || o.state || o.county || null;
  }
  return o;
}

/* ---------- reverse geocode using Nominatim (browser fetch) ---------- */
async function reverseGeocode(lat, lon) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=10&addressdetails=1`;
    const resp = await fetch(url, { headers: { "Accept": "application/json" } });
    if (!resp.ok) return null;
    const data = await resp.json();
    // prefer: city/town/village + state
    const address = data && data.address ? data.address : null;
    if (!address) return data && data.display_name ? data.display_name : null;
    const city = address.city || address.town || address.village || address.hamlet || address.county || null;
    const state = address.state || address.region || address.state_district || null;
    return city && state ? `${city}, ${state}` : (data.display_name || city || state || null);
  } catch (e) {
    console.warn("Reverse geocode failed", e && e.message ? e.message : e);
    return null;
  }
}

/* ========== Main component ========== */
export default function CurrentCondition({ location: propLocation, onBack }) {
  // load location from prop or localStorage
  const [selectedLocation, setSelectedLocation] = useState(() => {
    try {
      if (propLocation) return normalizeSelectedLocation(propLocation);
      const raw = localStorage.getItem("selectedLocation");
      if (raw) return normalizeSelectedLocation(JSON.parse(raw));
    } catch (e) { /* ignore */ }
    return propLocation ? normalizeSelectedLocation(propLocation) : null;
  });

  useEffect(() => {
    if (propLocation) {
      const norm = normalizeSelectedLocation(propLocation);
      localStorage.setItem("selectedLocation", JSON.stringify(norm));
      setSelectedLocation(norm);
    }
  }, [propLocation]);

  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(false);
  const [displayName, setDisplayName] = useState(null);

  // whenever selectedLocation changes: set display name (reverse geocode if needed) and fetch snapshot
  useEffect(() => {
    if (!selectedLocation) return;

    // normalize numbers
    const lat = Number(selectedLocation.latitude || selectedLocation.lat || (selectedLocation.latlng && selectedLocation.latlng[0]) || 12.97);
    const lon = Number(selectedLocation.longitude || selectedLocation.lon || (selectedLocation.latlng && selectedLocation.latlng[1]) || 77.59);

    // pre-generate synthetic snapshot so UI never sees undefined arrays
    const fallback = generateCurrentSnapshot(lat, lon);
    setSnapshot(fallback);

    // set a friendly display name immediately if available
    if (selectedLocation.display_name) {
      setDisplayName(selectedLocation.display_name);
    } else {
      setDisplayName("Fetching location...");
      // try reverse geocode (non-blocking)
      (async () => {
        const rev = await reverseGeocode(lat, lon);
        if (rev) {
          setDisplayName(rev);
          // persist it
          const updated = { ...selectedLocation, display_name: rev, latitude: lat, longitude: lon };
          localStorage.setItem("selectedLocation", JSON.stringify(updated));
          setSelectedLocation(normalizeSelectedLocation(updated));
        } else {
          setDisplayName(null);
        }
      })();
    }

    // try backend snapshot (optional) — but keep fallback if it fails
    setLoading(true);
    (async () => {
      try {
        const resp = await axios.get(`/api/current-analysis`, { params: { lat, lon }, timeout: 8000 });
        if (resp && resp.status === 200 && resp.data) {
          const srv = resp.data;
          // minimal sanity check
          if (Array.isArray(srv.landcover) && typeof srv.ndvi === "number") {
            setSnapshot(srv);
          } else {
            console.warn("Server snapshot malformed, using synthetic fallback.");
          }
        }
      } catch (e) {
        // server not available — continue with synthetic fallback
        console.warn("Server snapshot unavailable — using synthetic fallback.");
      } finally {
        setLoading(false);
      }
    })();
  }, [selectedLocation]);

  if (!selectedLocation) {
    return (
      <div style={{ padding: 20 }}>
        <button onClick={() => onBack && onBack()}>← Back</button>
        <h2>No location selected</h2>
        <p>Please pick a location on the Dashboard map first.</p>
      </div>
    );
  }

  // ensure safe snapshot (defensive)
  const safeSnapshot = snapshot && Array.isArray(snapshot.landcover) ? snapshot : generateCurrentSnapshot(
    Number(selectedLocation.latitude || 12.97),
    Number(selectedLocation.longitude || 77.59)
  );

  const latNum = Number(selectedLocation.latitude || selectedLocation.lat || (selectedLocation.latlng && selectedLocation.latlng[0]) || 12.97);
  const lonNum = Number(selectedLocation.longitude || selectedLocation.lon || (selectedLocation.latlng && selectedLocation.latlng[1]) || 77.59);
  const center = [isFinite(latNum) ? latNum : 12.97, isFinite(lonNum) ? lonNum : 77.59];
  const niceName = displayName || selectedLocation.display_name || selectedLocation.name || selectedLocation.city || "Unknown";

  return (
    <ErrorBoundary>
      <div style={{ padding: 26 }}>
        <button onClick={() => onBack && onBack()} style={{ marginBottom: 12 }}>← Back</button>
        <h1 style={{ color: "#2bb0ff", marginTop: 0 }}>Current Condition — Snapshot</h1>
        <p style={{ color: "#cfe9ff", marginTop: 6 }}>
          Showing current snapshot for <strong>{niceName}</strong> ({center[0].toFixed(6)}, {center[1].toFixed(6)})
        </p>

        {loading && <div style={{ color: "#cfe9ff", marginTop: 6 }}>Refreshing latest snapshot (backend)…</div>}

        <div style={{ display: "flex", gap: 18, flexWrap: "wrap", marginTop: 20 }}>
          {/* Land cover + Map */}
          <div style={{ flex: "1 1 720px", background: "#07121a", padding: 18, borderRadius: 12 }}>
            <h3 style={{ color: "#2bb0ff", marginTop: 0 }}>1) Current Land Cover — Breakdown</h3>
            <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ flex: "1 1 480px", height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={safeSnapshot.landcover}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={0}
                      outerRadius={100}
                      label
                    >
                      {(safeSnapshot.landcover || []).map((entry, idx) => (
                        <Cell key={idx} fill={entry.color || ["#34c759","#2bb3ff","#f4a261","#ef476f"][idx%4]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div style={{ width: 360, background: "#061017", padding: 10, borderRadius: 8 }}>
                <h4 style={{ color: "#2bb0ff", marginTop: 4 }}>Current Land Cover Map</h4>
                <div style={{ height: 220, borderRadius: 8, overflow: "hidden", marginTop: 6 }}>
                  <MapContainer center={center} zoom={10} style={{ height: "100%", width: "100%" }} scrollWheelZoom={false}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OSM" />
                    <Marker position={center} />
                  </MapContainer>
                </div>
                <div style={{ marginTop: 8, color: "#cfe9ff", fontSize: 13 }}>
                  Note: replace map tiles with Earth Engine tiles (tile URL) for authoritative landcover.
                </div>
              </div>
            </div>
            <div style={{ marginTop: 10, color: "#cfe9ff" }}>
              <small>Legend: percentages approximate.</small>
            </div>
          </div>

          {/* NDVI + Urban */}
          <div style={{ width: 380, display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ background: "#07121a", padding: 14, borderRadius: 12 }}>
              <h3 style={{ color: "#2bb0ff", marginTop: 0 }}>2) Vegetation (NDVI)</h3>
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: 36, color: ndColor(safeSnapshot.ndvi), fontWeight: 700 }}>{(safeSnapshot.ndvi || 0).toFixed(2)} NDVI</div>
                <div style={{ marginTop: 8, color: "#cfe9ff", fontSize: 13 }}>
                  Last update: {new Date().toLocaleString()}
                </div>
                <div style={{ marginTop: 10, color: "#f5a524" }}>
                  Indicator: {safeSnapshot.ndvi > 0.45 ? "Healthy" : safeSnapshot.ndvi > 0.25 ? "Moderate" : "Low"}
                </div>
              </div>
            </div>

            <div style={{ background: "#07121a", padding: 14, borderRadius: 12 }}>
              <h3 style={{ color: "#2bb0ff", marginTop: 0 }}>3) Urban — Donut + Heatmap</h3>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <div style={{ width: 160, height: 150 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={safeSnapshot.urbanDonut} dataKey="value" nameKey="name" innerRadius={40} outerRadius={70}>
                        {(safeSnapshot.urbanDonut || []).map((d, i) => (
                          <Cell key={i} fill={["#2b8cff", "#ff7f50", "#ef476f"][i%3]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div style={{ background: "#021216", padding: 8, borderRadius: 8 }}>
                  <strong style={{ color: "#a6f0ff" }}>Urban Heatmap (grid)</strong>
                  <div style={{ marginTop: 8 }}>{renderHeatGrid(safeSnapshot.urbanHeatmap)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* bottom row: coastline + report */}
        <div style={{ display: "flex", gap: 18, marginTop: 20, flexWrap: "wrap" }}>
          <div style={{ flex: "0 0 520px", background: "#07121a", padding: 14, borderRadius: 12 }}>
            <h3 style={{ color: "#2bb0ff", marginTop: 0 }}>4) Coastline — Map & Hazard Indicator</h3>
            <div style={{ height: 160, borderRadius: 8, overflow: "hidden", background: "#0b1a1f" }}>
              <MapContainer center={center} zoom={6} style={{ height: "100%", width: "100%" }} scrollWheelZoom={false}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Marker position={center} />
              </MapContainer>
            </div>
            <div style={{ marginTop: 8 }}>
              <div style={{ color: safeSnapshot.coastline && safeSnapshot.coastline.hazard === "High" ? "#ff6b6b" : (safeSnapshot.coastline && safeSnapshot.coastline.hazard === "Medium" ? "#ffb664" : "#9be7a1"), fontWeight: 700 }}>
                Coastal Hazard Indicator — Risk level: {safeSnapshot.coastline ? safeSnapshot.coastline.hazard : "Unknown"}
              </div>
              <div style={{ color: "#cfe9ff", marginTop: 6, fontSize: 13 }}>Distance trend (recent samples) — see past analysis for long-term trend.</div>
            </div>
          </div>

          <div style={{ flex: "1 1 360px", background: "#07121a", padding: 14, borderRadius: 12 }}>
            <h3 style={{ color: "#2bb0ff", marginTop: 0 }}>Human-readable report</h3>
            <div style={{ color: "#dbeafe", fontSize: 15 }}>{(safeSnapshot.summary || "").toString()}</div>

            <h4 style={{ color: "#2bb0ff", marginTop: 12 }}>Policy insights</h4>
            <ul style={{ color: "#cfe9ff" }}>
              {(safeSnapshot.insights || []).map((ins, i) => <li key={i}>{ins}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}
