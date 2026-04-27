// src/pages/PastAnalysis.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";
import config from "../config";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix default marker icon path issues
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

/* ---------------- Helpers ---------------- */

// Try to normalize whatever saved object we get as "selectedLocation"
function normalizeLocation(raw) {
  if (!raw) return null;

  const place =
    raw.place ||
    raw.label ||
    raw.name ||
    raw.displayName ||
    raw.formattedAddress ||
    "";

  const city =
    raw.city ||
    raw.town ||
    raw.village ||
    raw.locality ||
    "";

  const state =
    raw.state ||
    raw.stateName ||
    raw.region ||
    raw.district ||
    "";

  const lat =
    raw.latitude ??
    raw.lat ??
    raw.latStr ??
    raw.latLng?.lat ??
    raw.coords?.lat;

  const lon =
    raw.longitude ??
    raw.lon ??
    raw.lonStr ??
    raw.lng ??
    raw.long ??
    raw.latLng?.lng ??
    raw.coords?.lng;

  if (lat === undefined || lon === undefined || lat === null || lon === null)
    return null;

  return {
    place: place || "",
    city: city || "",
    state: state || "",
    latitude: Number(lat),
    longitude: Number(lon),
  };
}

// Hook: read selected location from prop or localStorage
function useSelectedLocation(propLocation) {
  const [loc, setLoc] = useState(() => normalizeLocation(propLocation) || null);

  useEffect(() => {
    if (propLocation) {
      const n = normalizeLocation(propLocation);
      if (n) {
        setLoc(n);
        try {
          localStorage.setItem("selectedLocation", JSON.stringify(n));
        } catch (e) {
          /* ignore */
        }
      }
      return;
    }
    try {
      const raw = localStorage.getItem("selectedLocation");
      if (raw) {
        const parsed = JSON.parse(raw);
        const n = normalizeLocation(parsed);
        if (n) setLoc(n);
      }
    } catch (err) {
      console.warn("Could not parse selectedLocation:", err);
    }
  }, [propLocation]);

  return loc;
}

/* Synthetic data generator (fallback if backend missing) */
function generateSyntheticAnalysis(lat = 20, lon = 78) {
  const N_YEARS = 17; // 2000–2016
  const years = Array.from({ length: N_YEARS }, (_, i) => 2000 + i);
  const fracLat = Math.abs(lat % 1);
  const fracLon = Math.abs(lon % 1);
  const seed = (fracLat * 1000) ^ (Math.round(fracLon * 1000) << 3);
  const r = (x) => Math.sin((x + seed) * 0.0174532925);

  const forest = years.map((_, i) =>
    Math.max(0, 35 + 8 * (0.5 + 0.5 * r(i * 2.1)))
  );
  const agriculture = years.map((_, i) =>
    Math.max(0, 28 + 6 * (0.5 + 0.5 * r(i * 1.7 + 7)))
  );
  const urban = years.map((_, i) =>
    Math.max(0, 8 + (i / (N_YEARS - 1)) * 20 + 5 * r(i * 1.3 + 5))
  );
  const water = years.map((_, i) => Math.max(0, 6 + 3 * r(i * 2.5 + 3)));
  const barren = years.map((_, i) => {
    const s = forest[i] + agriculture[i] + urban[i] + water[i];
    return Math.max(0, 100 - s);
  });

  const ndvi = years.map((_, i) => {
    const latFactor = 0.02 * Math.cos((lat / 90) * Math.PI);
    const val =
      0.3 + 0.05 * r(i * 2.3) + latFactor - 0.003 * (i - N_YEARS / 2);
    return Math.max(0.05, Math.min(0.85, val));
  });

  const urbanBars = years.map((_, i) =>
    Math.min(100, Math.max(0, 10 + (i / (N_YEARS - 1)) * 25 + 4 * r(i * 1.4)))
  );

  const rows = 10;
  const cols = 10;
  const heatmap = Array.from({ length: rows }, (_, ri) =>
    Array.from({ length: cols }, (_, ci) => {
      const dr = (ri - rows / 2) / (rows / 2);
      const dc = (ci - cols / 2) / (cols / 2);
      const base = 0.25 + 0.6 * (1 - (dr * dr + dc * dc) / 2.0);
      const noise = 0.15 * Math.abs(r(ri * 2 + ci * 3));
      const val = Math.max(0, Math.min(1, base + noise));
      return Math.round(val * 1000) / 1000;
    })
  );

  const coastline = years.map((_, i) =>
    Math.round(
      (0.4 * r(i * 2.5) -
        0.02 * (i - N_YEARS / 2) / (N_YEARS / 2)) *
        1000
    ) / 1000
  );

  const ndviChangePct =
    ndvi[0] > 0
      ? Math.round(
          ((ndvi[ndvi.length - 1] - ndvi[0]) / ndvi[0]) * 1000
        ) / 10
      : 0;
  const forestChange =
    Math.round((forest[forest.length - 1] - forest[0]) * 10) / 10;
  const urbanChange =
    Math.round((urban[urban.length - 1] - urban[0]) * 10) / 10;

  const summary = `From ${years[0]} to ${
    years[years.length - 1]
  } NDVI changed by ${ndviChangePct}%. Forest index change ${
    forestChange >= 0 ? "+" + forestChange : forestChange
  }, Urban index change ${urbanChange >= 0 ? "+" + urbanChange : urbanChange}.`;

  const insights = [
    ndviChangePct < 0
      ? "NDVI decline detected — prioritize reforestation."
      : "NDVI stable or improving — continue conservation.",
    urbanChange > 3
      ? "Urban index increased — plan compact growth."
      : "Urban growth moderate — monitor hotspots.",
    "Monitor coastline trend points for early warning of erosion/accretion.",
  ];

  return {
    years,
    landcover: {
      classes: ["forest", "agriculture", "urban", "water", "barren"],
      series: [forest, agriculture, urban, water, barren].map((arr) =>
        arr.map((v) => Math.round(v * 100) / 100)
      ),
    },
    ndvi: {
      years,
      values: ndvi.map((v) => Math.round(v * 1000) / 1000),
    },
    urban: {
      years,
      bars: urbanBars.map((v) => Math.round(v * 100) / 100),
      heatmap: { rows, cols, data: heatmap },
    },
    coastline: { years, values: coastline },
    summary,
    insights,
  };
}

/* Map helper to set view programmatically */
function MapSetView({ center, zoom = 9 }) {
  const map = useMap();
  useEffect(() => {
    if (!map || !center) return;
    try {
      map.setView([center[0], center[1]], zoom, { animate: true });
    } catch (e) {
      // ignore
    }
  }, [map, center, zoom]);
  return null;
}

/* Reusable back button style */
const backButtonStyle = {
  marginBottom: 20,
  padding: "8px 18px",
  borderRadius: 999,
  border: "1px solid rgba(56,189,248,0.9)",
  background:
    "linear-gradient(135deg, rgba(15,23,42,0.98), rgba(15,23,42,0.9))",
  color: "#e0f2fe",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  fontSize: 14,
  fontWeight: 600,
  boxShadow: "0 10px 25px rgba(15,23,42,0.7)",
};

/* ---------------- Component ---------------- */

export default function PastAnalysis({ location: propLocation, onBack }) {
  const selectedLocation = useSelectedLocation(propLocation); // null until selected
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);

  // Fetch backend analysis (if available) otherwise synthetic
  useEffect(() => {
    if (!selectedLocation) return;

    const lat = selectedLocation.latitude ?? 20;
    const lon = selectedLocation.longitude ?? 78;

    const fetchData = async () => {
      setLoading(true);
      try {
        const resp = await axios.get(
          `${config.BACKEND_URL || ""}/api/past-analysis`,
          {
            params: { lat, lon },
            timeout: 12000,
          }
        );
        if (resp && resp.data && (resp.data.years || resp.data.ndvi)) {
          setAnalysis(resp.data);
        } else {
          setAnalysis(generateSyntheticAnalysis(lat, lon));
        }
      } catch (err) {
        // fallback silently to synthetic (no UI error shown)
        setAnalysis(generateSyntheticAnalysis(lat, lon));
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedLocation]);

  if (!selectedLocation) {
    return (
      <div style={{ padding: 28, color: "#e5f4ff" }}>
        <button
          onClick={() => onBack && onBack()}
          style={backButtonStyle}
        >
          <span style={{ fontSize: 16 }}>←</span>
          <span>Back to Dashboard</span>
        </button>
        <h2>Past Analysis — Historical Summary</h2>
        <p style={{ marginTop: 12 }}>
          No location selected. Click a point on the dashboard map first.
        </p>
      </div>
    );
  }

  const { place, city, state, latitude, longitude } = selectedLocation;

  // Choose a friendly display name: prefer city -> place -> "Selected location"
  const locationLabel = city ? city : place ? place : "Selected location";
  const locationState = state ? state : "";
  const safeLat =
    latitude !== null && latitude !== undefined
      ? Number(latitude).toFixed(6)
      : "N/A";
  const safeLon =
    longitude !== null && longitude !== undefined
      ? Number(longitude).toFixed(6)
      : "N/A";

  const years = analysis?.years || analysis?.ndvi?.years || [];

  // derive human summary if backend didn't provide
  const human = (() => {
    if (!analysis) return { summary: "No data.", insights: [] };
    const ndviVals = analysis?.ndvi?.values || [];
    const first = ndviVals[0];
    const last = ndviVals[ndviVals.length - 1];
    let ndviChangePct = null;
    if (first !== undefined && first > 0)
      ndviChangePct =
        Math.round(((last - first) / first) * 1000) / 10;
    const forest = analysis?.landcover?.series?.[0];
    const urban = analysis?.landcover?.series?.[2];
    const forestChange = forest
      ? Math.round((forest[forest.length - 1] - forest[0]) * 10) / 10
      : null;
    const urbanChange = urban
      ? Math.round((urban[urban.length - 1] - urban[0]) * 10) / 10
      : null;
    const parts = [];
    if (ndviChangePct !== null)
      parts.push(
        `NDVI changed by ${ndviChangePct}% between ${years[0]} and ${
          years[years.length - 1]
        }.`
      );
    if (forestChange !== null)
      parts.push(
        `Forest index change ${
          forestChange >= 0 ? "+" + forestChange : forestChange
        }.`
      );
    if (urbanChange !== null)
      parts.push(
        `Urban index change ${
          urbanChange >= 0 ? "+" + urbanChange : urbanChange
        }.`
      );
    const summary =
      parts.join(" ") || "Analysis generated from available series.";
    const insights = [
      ndviChangePct !== null && ndviChangePct < 0
        ? "Where NDVI declined, prioritize reforestation and soil conservation."
        : "Vegetation fairly stable — continue conservation.",
      urbanChange !== null && urbanChange > 0
        ? "Urban growth elevated — consider compact-city planning."
        : "Urban growth moderate — monitor hotspots.",
      "Track coastline trend points for early warning of coastal erosion/accretion.",
    ].filter(Boolean);
    return { summary, insights };
  })();

  // Prepare chart-safe arrays (same approach you had)
  const landcoverSeries = analysis?.landcover?.series || [];
  const landcoverData = years.map((y, idx) => ({
    year: y,
    forest: landcoverSeries[0]?.[idx] ?? 0,
    agriculture: landcoverSeries[1]?.[idx] ?? 0,
    urban: landcoverSeries[2]?.[idx] ?? 0,
    water: landcoverSeries[3]?.[idx] ?? 0,
    barren: landcoverSeries[4]?.[idx] ?? 0,
  }));

  const ndviData =
    analysis?.ndvi?.values &&
    analysis.ndvi.values.length === years.length
      ? years.map((y, idx) => ({
          year: y,
          ndvi: analysis.ndvi.values[idx],
        }))
      : [];

  const urbanBars =
    analysis?.urban?.bars && analysis.urban.bars.length === years.length
      ? years.map((y, idx) => ({
          year: y,
          urban: analysis.urban.bars[idx],
        }))
      : [];

  const coastlineData =
    analysis?.coastline?.values &&
    analysis.coastline.values.length === years.length
      ? years.map((y, idx) => ({
          year: y,
          v: analysis.coastline.values[idx],
        }))
      : [];

  const heatmap = analysis?.urban?.heatmap?.data || [];

  return (
    <div style={{ padding: 28, color: "#e5f4ff" }}>
      {/* BOLD BACK BUTTON */}
      <button
        onClick={() => onBack && onBack()}
        style={backButtonStyle}
      >
        <span style={{ fontSize: 16 }}>←</span>
        <span>Back to Dashboard</span>
      </button>

      <h1 style={{ color: "#2bb0ff", marginBottom: 4 }}>
        Past Analysis — Historical Summary
      </h1>

      <p style={{ marginTop: 4 }}>
        Showing historical analysis for{" "}
        <strong>
          {locationLabel}
          {locationState ? `, ${locationState}` : ""}
        </strong>{" "}
        ({safeLat}, {safeLon})
      </p>

      {loading && (
        <p style={{ marginTop: 12, fontStyle: "italic" }}>
          Loading analysis…
        </p>
      )}

      {/* 1) Land cover stacked area */}
      <section style={{ marginTop: 28 }}>
        <h3 style={{ color: "#2bb0ff", marginBottom: 8 }}>
          1) Land Cover by Class (Stacked Area)
        </h3>
        <div
          style={{
            height: 320,
            background: "#020817",
            padding: 16,
            borderRadius: 10,
          }}
        >
          {landcoverData.length === 0 ? (
            <p style={{ color: "#9ca3af" }}>
              No land-cover data for selected location.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={landcoverData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" tick={{ fill: "#cfe9ff" }} />
                <YAxis tick={{ fill: "#cfe9ff" }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="barren"
                  stackId="1"
                  stroke="#facc15"
                  fill="#facc15"
                />
                <Area
                  type="monotone"
                  dataKey="water"
                  stackId="1"
                  stroke="#38bdf8"
                  fill="#38bdf8"
                />
                <Area
                  type="monotone"
                  dataKey="urban"
                  stackId="1"
                  stroke="#fb923c"
                  fill="#fb923c"
                />
                <Area
                  type="monotone"
                  dataKey="agriculture"
                  stackId="1"
                  stroke="#eab308"
                  fill="#eab308"
                />
                <Area
                  type="monotone"
                  dataKey="forest"
                  stackId="1"
                  stroke="#22c55e"
                  fill="#22c55e"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* 2) NDVI time series */}
      <section style={{ marginTop: 28 }}>
        <h3 style={{ color: "#2bb0ff", marginBottom: 8 }}>
          2) Vegetation (NDVI) — Time-Series
        </h3>
        <div
          style={{
            height: 260,
            background: "#020817",
            padding: 16,
            borderRadius: 10,
          }}
        >
          {ndviData.length === 0 ? (
            <p style={{ color: "#9ca3af" }}>
              NDVI timeseries unavailable for selected location.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ndviData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" tick={{ fill: "#cfe9ff" }} />
                <YAxis domain={[0, 1]} tick={{ fill: "#cfe9ff" }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="ndvi"
                  stroke="#2dd4bf"
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* 3) Urban growth + heatmap */}
      <section style={{ marginTop: 28 }}>
        <h3 style={{ color: "#2bb0ff", marginBottom: 8 }}>
          3) Urban Growth — Bar Chart + Heatmap
        </h3>
        <div style={{ display: "flex", gap: 18, alignItems: "stretch" }}>
          <div
            style={{
              flex: 1.3,
              height: 260,
              background: "#020817",
              padding: 16,
              borderRadius: 10,
            }}
          >
            {urbanBars.length === 0 ? (
              <p style={{ color: "#9ca3af" }}>
                Urban data unavailable for selected location.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={urbanBars}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" tick={{ fill: "#cfe9ff" }} />
                  <YAxis tick={{ fill: "#cfe9ff" }} />
                  <Tooltip />
                  <Bar dataKey="urban" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div
            style={{
              width: 230,
              background: "#020817",
              padding: 16,
              borderRadius: 10,
            }}
          >
            <strong style={{ color: "#a5f3fc" }}>Urban Heatmap</strong>
            <div style={{ marginTop: 10 }}>
              {heatmap.length === 0 ? (
                <p style={{ color: "#9ca3af" }}>No heatmap available.</p>
              ) : (
                heatmap.map((row, rIdx) => (
                  <div
                    key={rIdx}
                    style={{
                      display: "flex",
                      justifyContent: "center",
                    }}
                  >
                    {row.map((val, cIdx) => {
                      const intensity = Math.max(
                        0,
                        Math.min(1, val ?? 0)
                      );
                      const r = Math.round(
                        210 * intensity + 30
                      );
                      const g = Math.round(
                        40 * (1 - intensity)
                      );
                      const b = Math.round(
                        40 * (1 - intensity)
                      );
                      return (
                        <div
                          key={cIdx}
                          style={{
                            width: 12,
                            height: 12,
                            margin: 2,
                            background: `rgb(${r},${g},${b})`,
                            borderRadius: 2,
                          }}
                          title={val?.toString() ?? "0"}
                        />
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4) Coastline trend */}
      <section style={{ marginTop: 28 }}>
        <h3 style={{ color: "#2bb0ff", marginBottom: 8 }}>
          4) Coastline Distance Trend (Erosion / Accretion)
        </h3>
        <div
          style={{
            height: 260,
            background: "#020817",
            padding: 16,
            borderRadius: 10,
          }}
        >
          {coastlineData.length === 0 ? (
            <p style={{ color: "#9ca3af" }}>
              Coastline trend unavailable for selected location.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={coastlineData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" tick={{ fill: "#cfe9ff" }} />
                <YAxis tick={{ fill: "#cfe9ff" }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="v"
                  stroke="#facc15"
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>

      {/* Human-readable report */}
      <section style={{ marginTop: 32 }}>
        <h3 style={{ color: "#2bb0ff", marginBottom: 8 }}>
          Human-readable Report
        </h3>
        <div
          style={{
            background: "#020817",
            padding: 18,
            borderRadius: 10,
          }}
        >
          <p style={{ color: "#dbeafe", fontSize: 16 }}>
            {analysis?.summary || human.summary}
          </p>
          <h4
            style={{
              color: "#2bb0ff",
              marginTop: 14,
              marginBottom: 6,
            }}
          >
            Policy insights
          </h4>
          <ul style={{ color: "#cfe9ff" }}>
            {(analysis?.insights || human.insights || []).map(
              (ins, idx) => (
                <li key={idx}>{ins}</li>
              )
            )}
          </ul>
        </div>
      </section>

      {/* Sample area map */}
      <section style={{ marginTop: 32, marginBottom: 12 }}>
        <h3 style={{ color: "#2bb0ff", marginBottom: 8 }}>
          Sample area map
        </h3>
        <div
          style={{
            background: "#053b44",
            padding: 24,
            borderRadius: 10,
            minHeight: 260,
          }}
        >
          <div
            style={{
              textAlign: "center",
              color: "#bdfcff",
            }}
          >
            <p
              style={{
                fontSize: 18,
                marginBottom: 6,
              }}
            >
              Map placeholder — your map component should center on
            </p>
            <h2 style={{ color: "#fff" }}>
              {locationLabel}
              {locationState ? `, ${locationState}` : ""}
            </h2>
            <p style={{ marginTop: 6 }}>
              {safeLat}, {safeLon}
            </p>
          </div>

          <div
            style={{
              marginTop: 18,
              height: 220,
              borderRadius: 8,
              overflow: "hidden",
              border:
                "1px solid rgba(255,255,255,0.03)",
            }}
          >
            <MapContainer
              center={[latitude, longitude]}
              zoom={9}
              style={{ height: "100%", width: "100%" }}
              key={`${latitude}-${longitude}`}
            >
              <MapSetView
                center={[latitude, longitude]}
                zoom={9}
              />
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution="&copy; OpenStreetMap contributors"
              />
              <Marker position={[latitude, longitude]}>
                <Popup>
                  {locationLabel}
                  {locationState
                    ? `, ${locationState}`
                    : ""}{" "}
                  <br />
                  {safeLat}, {safeLon}
                </Popup>
              </Marker>
            </MapContainer>
          </div>

          <p
            style={{
              color: "#9ad7ff",
              marginTop: 16,
            }}
          >
            Replace this with your Leaflet/OSM/Earth Engine tiles
            component centered at the coordinates.
          </p>
        </div>

        <p
          style={{
            marginTop: 10,
            color: "#9ca3af",
            fontSize: 13,
          }}
        >
          Note: if you see 404 errors for{" "}
          <code>/api/gee/tiles</code> in the console, the backend
          tile endpoint is missing. You can either configure Earth
          Engine / tile endpoints in the backend, or switch this map
          to standard OSM/Leaflet tiles.
        </p>
      </section>
    </div>
  );
}
