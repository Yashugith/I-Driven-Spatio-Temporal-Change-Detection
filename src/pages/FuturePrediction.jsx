// src/pages/FuturePrediction.jsx
import React, { useEffect, useState, useRef, useMemo } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Line, Bar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Filler, Title, Tooltip, Legend);

/* styles */
const backStyle = { background: "transparent", border: "1px solid #333", padding: "6px 10px", borderRadius: 6, color: "#cfe" };
const titleStyle = { color: "#19b0ff", fontSize: 36, marginTop: 6 };
const cardStyle = { background: "#07101a", padding: 20, borderRadius: 12, marginTop: 18 };
const sectionTitle = { color: "#6ffb8c", marginBottom: 10 };

/* normalize location — accepts numbers or numeric strings */
function normalizeLocation(loc) {
  if (!loc) return null;

  // helper to coerce numeric-like values
  const toNum = (v) => {
    if (typeof v === "number") return v;
    if (typeof v === "string" && v.trim() !== "") {
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    }
    return null;
  };

  // { lat, lon } or { latitude, longitude } or { lat, lng }
  if (loc.lat !== undefined || loc.lon !== undefined) {
    const lat = toNum(loc.lat);
    const lon = toNum(loc.lon);
    if (lat !== null && lon !== null) return { lat, lon };
  }
  if (loc.latitude !== undefined || loc.longitude !== undefined) {
    const lat = toNum(loc.latitude);
    const lon = toNum(loc.longitude);
    if (lat !== null && lon !== null) return { lat, lon };
  }
  if (loc.lat !== undefined || loc.lng !== undefined) {
    const lat = toNum(loc.lat);
    const lon = toNum(loc.lng);
    if (lat !== null && lon !== null) return { lat, lon };
  }

  // array [lat, lon] or [lon, lat]
  if (Array.isArray(loc) && loc.length >= 2) {
    const a0 = toNum(loc[0]);
    const a1 = toNum(loc[1]);
    if (a0 !== null && a1 !== null) {
      // heuristic: if first magnitude > 90 assume it's lon-first
      if (Math.abs(a0) > 90) return { lat: a1, lon: a0 };
      return { lat: a0, lon: a1 };
    }
  }

  // GeoJSON geometry: [lon,lat]
  if (loc.geometry && Array.isArray(loc.geometry.coordinates)) {
    const [x, y] = loc.geometry.coordinates;
    const lat = toNum(y);
    const lon = toNum(x);
    if (lat !== null && lon !== null) return { lat, lon };
  }

  return null;
}

/* main component */
export default function FuturePrediction({ onBack, location: incomingLocation, geeTiles, backendBase }) {
  // normalized incoming location (coerces numeric strings)
  const normalized = normalizeLocation(incomingLocation);

  const fallbackFromQuery = useMemo(() => {
    try {
      const qp = new URLSearchParams(window.location.search || "");
      const lat = Number(qp.get("lat"));
      const lon = Number(qp.get("lon"));
      if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon };
    } catch (e) {}
    return null;
  }, [window.location.search]);

  const lat = (normalized && normalized.lat) || (fallbackFromQuery && fallbackFromQuery.lat) || 12.9716;
  const lon = (normalized && normalized.lon) || (fallbackFromQuery && fallbackFromQuery.lon) || 77.5946;

  const [loading, setLoading] = useState(true);
  const [errorNote, setErrorNote] = useState(null);
  const [rawData, setRawData] = useState(null);
  const [placeLabel, setPlaceLabel] = useState(null);
  const [shorelineGeojson, setShorelineGeojson] = useState(null);

  const mapRef = useRef(null);
  const mapContainerRef = useRef(null);
  const tileOverlayRef = useRef(null);
  const geoJsonRef = useRef(null);

  const buildCandidates = (path) => {
    const base = backendBase ? backendBase.replace(/\/$/, "") : "";
    const out = [];
    if (base) out.push(`${base}${path}`);
    out.push(`${path}`);
    out.push(`http://127.0.0.1:8000${path}`);
    return out;
  };

  useEffect(() => {
    console.log("FuturePrediction: normalized location", { incomingLocation, normalized, lat, lon });
  }, [incomingLocation, normalized, lat, lon]);

  // reverse geocode for display label (Nominatim)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const nomUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`;
        const r = await fetch(nomUrl, { headers: { "User-Agent": "my-spatio-app/1.0" } });
        if (!r.ok) throw new Error("reverse geocode failed");
        const j = await r.json();
        if (cancelled) return;
        const city = j.address && (j.address.city || j.address.town || j.address.village || j.address.county);
        const state = j.address && (j.address.state || j.address.region);
        setPlaceLabel(city && state ? `${city}, ${state}` : (j.display_name || `(${lat.toFixed(6)}, ${lon.toFixed(6)})`));
      } catch (e) {
        setPlaceLabel(`(${lat.toFixed(6)}, ${lon.toFixed(6)})`);
      }
    })();
    return () => { cancelled = true; };
  }, [lat, lon]);

  // fetch backend forecast & shoreline whenever numeric lat/lon change
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErrorNote(null);

    (async () => {
      const forecastCandidates = buildCandidates(`/api/future?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`);
      let fetchedForecast = null;
      for (const url of forecastCandidates) {
        try {
          const r = await fetch(url);
          if (!r.ok) {
            const t = await r.text().catch(() => "");
            console.warn("Forecast fetch failed:", url, r.status, t);
            continue;
          }
          const j = await r.json();
          fetchedForecast = j;
          console.log("Forecast response from", url);
          break;
        } catch (err) {
          console.warn("Forecast fetch error:", url, err);
        }
      }

      const shorelineCandidates = buildCandidates(`/api/future/shoreline?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`);
      let fetchedShoreline = null;
      for (const url of shorelineCandidates) {
        try {
          const r = await fetch(url);
          if (!r.ok) {
            const t = await r.text().catch(() => "");
            console.warn("Shoreline fetch failed:", url, r.status, t);
            continue;
          }
          const j = await r.json();
          fetchedShoreline = j;
          console.log("Shoreline response from", url);
          break;
        } catch (err) {
          console.warn("Shoreline fetch error:", url, err);
        }
      }

      if (cancelled) return;

      if (fetchedForecast) {
        setRawData(fetchedForecast);
      } else {
        setRawData(null);
        setErrorNote("backend returned an error or was unreachable — showing local synthetic forecast so UI remains responsive.");
      }

      if (fetchedShoreline) setShorelineGeojson(fetchedShoreline);
      else setShorelineGeojson(makeSyntheticShoreline(lat, lon));

      setLoading(false);
    })();

    return () => { cancelled = true; };
  }, [lat, lon, backendBase]);

  const merged = useMemo(() => {
    const def = makeSyntheticFuture(lat, lon);
    if (!rawData) return def;
    return {
      ...def,
      ...rawData,
      years: rawData.years && rawData.years.length ? rawData.years : def.years,
      land_stacked_forecast: rawData.land_stacked_forecast && rawData.land_stacked_forecast.length ? rawData.land_stacked_forecast : def.land_stacked_forecast,
      ndvi_forecast: rawData.ndvi_forecast && rawData.ndvi_forecast.length ? rawData.ndvi_forecast : def.ndvi_forecast,
      urban_forecast: rawData.urban_forecast && raw_data_has_length(rawData.urban_forecast) ? rawData.urban_forecast : def.urban_forecast,
      coast_erosion_prob: rawData.coast_erosion_prob && rawData.coast_erosion_prob.length ? rawData.coast_erosion_prob : def.coast_erosion_prob,
      human_report: rawData.human_report || def.human_report,
      policy_insights: rawData.policy_insights && rawData.policy_insights.length ? rawData.policy_insights : def.policy_insights,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawData, lat, lon]);

  // small helper used in merged logic (fix potential linter missing var)
  function raw_data_has_length(v) {
    return v && Array.isArray(v) && v.length;
  }

  // leaflet initialization and overlays
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapRef.current) {
      const m = L.map(mapContainerRef.current, { center: [lat, lon], zoom: 8 });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: '&copy; OpenStreetMap contributors' }).addTo(m);
      mapRef.current = m;
    } else {
      try { mapRef.current.setView([lat, lon], 8); } catch (e) {}
    }

    const map = mapRef.current;

    // replace GEE overlay if provided
    if (tileOverlayRef.current) { try { map.removeLayer(tileOverlayRef.current); } catch (e) {} tileOverlayRef.current = null; }
    if (geeTiles && geeTiles.template) {
      try {
        const t = L.tileLayer(geeTiles.template, { opacity: 0.85, maxZoom: 19, tileSize: 256 });
        t.addTo(map);
        tileOverlayRef.current = t;
      } catch (e) { console.warn("Failed to add GEE overlay", e); }
    }

    // replace shoreline layer
    if (geoJsonRef.current) { try { map.removeLayer(geoJsonRef.current); } catch (e) {} geoJsonRef.current = null; }
    if (shorelineGeojson) {
      try {
        const gj = L.geoJSON(shorelineGeojson, { style: () => ({ color: "#ffcc33", weight: 2, fillColor: "#ffcc33", fillOpacity: 0.12 }) }).addTo(map);
        geoJsonRef.current = gj;
        try {
          const bounds = gj.getBounds();
          if (bounds && bounds.isValid && bounds.isValid()) map.fitBounds(bounds.pad(0.2));
        } catch (e) {
          map.setView([lat, lon], 8);
        }
      } catch (e) {
        console.warn("Failed to add shoreline", e);
      }
    } else {
      try { map.setView([lat, lon], 8); } catch (e) {}
    }

    // add marker
    const marker = L.circleMarker([lat, lon], { radius: 6, color: "#00e5a8", fillOpacity: 1 }).addTo(map);
    marker.bindPopup(placeLabel || `${lat.toFixed(6)}, ${lon.toFixed(6)}`);

    return () => { try { map.removeLayer(marker); } catch (e) {} };
  }, [mapContainerRef, lat, lon, geeTiles, shorelineGeojson, placeLabel]);

  // charts options
  const globalTickColor = "#9fd";
  const stackedOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "top", labels: { color: "#cfe" } }, tooltip: { mode: "index", intersect: false } }, scales: { x: { ticks: { color: globalTickColor } }, y: { ticks: { color: globalTickColor }, stacked: true } } };
  const ndviOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: globalTickColor } }, y: { ticks: { color: globalTickColor }, min: 0, max: 1 } } };
  const urbanOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: globalTickColor } }, y: { ticks: { color: globalTickColor } } } };
  const coastOptions = { responsive: true, maintainAspectRatio: false, scales: { x: { ticks: { color: globalTickColor } }, y: { ticks: { color: globalTickColor }, min: 0, max: 1 } }, plugins: { legend: { labels: { color: "#cfe" } } } };

  if (loading && !merged) {
    return (
      <div style={{ padding: 24 }}>
        <button onClick={() => (typeof onBack === "function" ? onBack() : window.history.back())} style={backStyle}>&larr; Back</button>
        <h1 style={titleStyle}>Future Prediction — Forecast</h1>
        <div>Loading forecast for {lat.toFixed(6)}, {lon.toFixed(6)}...</div>
      </div>
    );
  }

  const d = merged;
  const years = d.years || [];

  const stackedDatasets = (d.land_stacked_forecast || []).length
    ? [
      { label: "Water", data: d.land_stacked_forecast.map(r => r.water), fill: true, tension: 0.3, borderWidth: 1, borderColor: "rgba(33,150,243,0.95)", backgroundColor: "rgba(33,150,243,0.18)" },
      { label: "Forest", data: d.land_stacked_forecast.map(r => r.forest), fill: true, tension: 0.3, borderWidth: 1, borderColor: "rgba(46,125,50,0.95)", backgroundColor: "rgba(46,125,50,0.18)" },
      { label: "Cropland", data: d.land_stacked_forecast.map(r => r.cropland), fill: true, tension: 0.3, borderWidth: 1, borderColor: "rgba(245,124,0,0.95)", backgroundColor: "rgba(245,124,0,0.18)" },
      { label: "Built", data: d.land_stacked_forecast.map(r => r.built), fill: true, tension: 0.3, borderWidth: 1, borderColor: "rgba(244,67,54,0.95)", backgroundColor: "rgba(244,67,54,0.18)" },
    ]
    : [];

  const stackedLabels = years.map(y => String(y));
  const ndviData = { labels: years.map(y => String(y)), datasets: [{ label: "NDVI", data: d.ndvi_forecast || [], fill: false, tension: 0.2, borderColor: "#00e5a8", pointBackgroundColor: "#00e5a8", pointRadius: 4, borderWidth: 2 }] };
  const urbanData = { labels: years.map(y => String(y)), datasets: [{ label: "Urban Index", data: d.urban_forecast || [], backgroundColor: "rgba(63,81,181,0.9)" }] };
  const coastData = { labels: years.map(y => String(y)), datasets: [{ label: "Erosion probability", data: d.coast_erosion_prob || [], fill: true, tension: 0.25, borderColor: "#ffcc33", backgroundColor: "rgba(255,204,51,0.12)", borderWidth: 2 }] };

  return (
    <div style={{ padding: 24 }}>
      <button onClick={() => (typeof onBack === "function" ? onBack() : window.history.back())} style={backStyle}>&larr; Back</button>
      <h1 style={titleStyle}>Future Prediction — Forecast</h1>

      <div style={{ color: "#cfe", marginBottom: 8 }}>
        Showing forecast for <strong>{placeLabel || `(${lat.toFixed(6)}, ${lon.toFixed(6)})`}</strong>
      </div>

      {errorNote && (
        <div style={{ background: "#4b1f1f", color: "#ffd", padding: 12, borderRadius: 6, marginBottom: 12 }}>
          Note: {errorNote}
        </div>
      )}

      {/* 1) Stacked area */}
      <section style={cardStyle}>
        <h3 style={sectionTitle}>1) Future Land Cover — Forecast (stacked area)</h3>
        <div style={{ height: 320 }}>
          {stackedDatasets.length ? <Line data={{ labels: stackedLabels, datasets: stackedDatasets }} options={stackedOptions} /> : <div>No stacked area data available.</div>}
        </div>
      </section>

      {/* 2) NDVI */}
      <section style={cardStyle}>
        <h3 style={sectionTitle}>2) Future Vegetation — NDVI forecast</h3>
        <div style={{ height: 220 }}><Line data={ndviData} options={ndviOptions} /></div>
      </section>

      {/* 3) Urban */}
      <section style={cardStyle}>
        <h3 style={sectionTitle}>3) Future Urban Expansion — Predicted heatmap (bar)</h3>
        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ flex: 1, height: 220 }}><Bar data={urbanData} options={urbanOptions} /></div>
          <div style={{ width: 220 }}>
            <div style={{ background: "#08151a", padding: 12, borderRadius: 8 }}>
              <div style={{ color: "#9ff", fontWeight: 700, marginBottom: 6 }}>Heat legend</div>
              <div style={{ color: "#ffd" }}>• High expansion</div>
              <div style={{ color: "#ffd" }}>• Moderate</div>
              <div style={{ color: "#ffd" }}>• Low</div>
            </div>
          </div>
        </div>
      </section>

      {/* 4) Shoreline + map */}
      <section style={cardStyle}>
        <h3 style={sectionTitle}>4) Projected Shoreline & Erosion probability</h3>
        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ width: 360 }}>
            <div ref={mapContainerRef} style={{ width: 360, height: 260, borderRadius: 8, overflow: "hidden", boxShadow: "0 2px 10px rgba(0,0,0,0.5)" }} />
            <div style={{ fontSize: 12, color: "#9df", marginTop: 8 }}>Map / Model visualization: shoreline overlay (from backend if available) and optional GEE tiles overlay.</div>
          </div>
          <div style={{ flex: 1, height: 260 }}><Line data={coastData} options={coastOptions} /></div>
        </div>
      </section>

      {/* human readble */}
      <section style={cardStyle}>
        <h3 style={sectionTitle}>Human-readable report</h3>
        <div style={{ color: "#dff" }}>{(d.human_report && d.human_report.summary) || "No summary available."}</div>
        <div style={{ marginTop: 12 }}>
          <strong style={{ color: "#7ff" }}>Policy insights</strong>
          <ul style={{ marginTop: 8 }}>
            {(d.policy_insights && d.policy_insights.length) ? d.policy_insights.map((p, i) => <li key={i} style={{ color: "#cfd" }}>{p}</li>) : <li style={{ color: "#cfd" }}>No policy insights available.</li>}
          </ul>
        </div>
      </section>
    </div>
  );
}

/* synthetic helpers (same deterministic fallback) */
function makeSyntheticFuture(lat, lon) {
  const years = Array.from({ length: 11 }, (_, i) => 2025 + i);
  const rnd = (seed) => {
    const s = `${lat.toFixed(4)},${lon.toFixed(4)},${seed}`;
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000000007;
    return (h % 100) / 100;
  };

  const land_stacked_forecast = years.map((y, i) => {
    const f = 35 + 6 * Math.sin((i / 10) * Math.PI) + rnd(i) * 4;
    const c = 28 + 4 * Math.cos((i / 10) * Math.PI) + rnd(i + 11) * 3;
    const b = 20 + 3 * Math.sin((i / 10) * Math.PI + 1) + rnd(i + 22) * 2;
    const w = Math.max(1, 100 - (f + c + b));
    return { year: y, forest: +f.toFixed(1), cropland: +c.toFixed(1), built: +b.toFixed(1), water: +w.toFixed(1) };
  });

  const ndvi_forecast = years.map((y, i) => +(0.30 + Math.sin(i / 12) * 0.02 + rnd(i + 31) * 0.01).toFixed(3));
  const urban_forecast = years.map((y, i) => +(18 + Math.cos(i / 6) * 2 + rnd(i + 41) * 4).toFixed(1));
  const coast_erosion_prob = years.map((y, i) => +Math.min(1, Math.max(0, 0.4 + Math.sin(i / 4) * 0.2 + rnd(i + 51) * 0.15)).toFixed(3));

  return {
    lat,
    lon,
    place: `(${lat.toFixed(6)}, ${lon.toFixed(6)})`,
    years,
    land_stacked_forecast,
    ndvi_forecast,
    urban_forecast,
    coast_erosion_prob,
    human_report: { period: `${years[0]}-${years[years.length - 1]}`, summary: `Synthetic forecast for ${lat.toFixed(4)},${lon.toFixed(4)}.` },
    policy_insights: [
      "Encourage compact urban growth to limit cropland conversion.",
      "Prioritize coastal soft-engineering in zones with high erosion probability.",
      "Invest in reforestation in areas with predicted NDVI decline.",
    ],
  };
}

function makeSyntheticShoreline(lat, lon) {
  const pts = [];
  const radius = 0.06;
  for (let i = 0; i <= 36; i++) {
    const a = (Math.PI * i) / 36;
    const rx = lon + radius * Math.cos(a);
    const ry = lat + radius * Math.sin(a);
    pts.push([ry, rx]);
  }
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: { name: "Synthetic shoreline (fallback)" },
        geometry: {
          type: "Polygon",
          coordinates: [pts.map(([ry, rx]) => [rx, ry])],
        },
      },
    ],
  };
}
