// src/components/SampleMap.jsx
import React from "react";

// If react-leaflet is available, we'll use it.
// To enable the real map: npm install react-leaflet leaflet
let LeafletMap = null;
try {
  // eslint-disable-next-line
  const { MapContainer, TileLayer, Marker, Popup } = require("react-leaflet");
  LeafletMap = ({ lat, lon, city, state }) => {
    const center = [lat || 12.97, lon || 77.59];
    return (
      <div style={{ height: 260, borderRadius: 8, overflow: "hidden", background: "#0b1b1a" }}>
        <MapContainer center={center} zoom={10} style={{ height: "100%", width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://openstreetmap.org">OSM</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={center}>
            <Popup>
              {city}, {state} <br /> {lat && lon ? `${lat.toFixed(6)}, ${lon.toFixed(6)}` : "Coordinates"}
            </Popup>
          </Marker>
        </MapContainer>
      </div>
    );
  };
} catch (e) {
  LeafletMap = null;
}

export default function SampleMap({ lat, lon, city = "Unknown", state = "Unknown" }) {
  if (LeafletMap) {
    return <LeafletMap lat={lat} lon={lon} city={city} state={state} />;
  }

  // placeholder (no external dependency)
  return (
    <div style={{ height: 220, borderRadius: 8, background: "#0f3a36", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
      <div style={{ textAlign: "center", padding: 16 }}>
        <div style={{ fontSize: 18, marginBottom: 6 }}>Map placeholder — your map component should center on</div>
        <div style={{ fontWeight: "700", fontSize: 20 }}>{city}, {state}</div>
        <div style={{ marginTop: 6 }}>{(lat || lon) ? `${lat ?? "—"}, ${lon ?? "—"}` : "—, —"}</div>
        <div style={{ marginTop: 10, fontSize: 13, opacity: 0.9 }}>Replace this with your Leaflet/OSM/EE tiles component.</div>
      </div>
    </div>
  );
}
