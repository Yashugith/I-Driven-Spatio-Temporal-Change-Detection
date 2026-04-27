// src/components/DashboardMap.jsx
import React, { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix default icon path issues (common with webpack/vite)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function ClickHandler({ onLocationPicked }) {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      if (onLocationPicked) onLocationPicked({ latitude: lat, longitude: lng });
    },
  });
  return null;
}

/**
 * DashboardMap
 * props:
 *  - initialCenter: { lat, lon } optional
 *  - onLocationPicked: function({latitude, longitude})
 *  - picked: optional { lat, lon } to show marker & recenter
 */
export default function DashboardMap({ initialCenter = { lat: 20.0, lon: 78.0 }, onLocationPicked, picked }) {
  const [center, setCenter] = useState([initialCenter.lat, initialCenter.lon]);
  const markerPos = picked ? [picked.lat, picked.lon] : null;
  const mapRef = useRef();

  // when `picked` changes (e.g. user clicked), recenter map smoothly
  useEffect(() => {
    if (picked && mapRef.current) {
      const map = mapRef.current;
      try {
        map.setView([picked.lat, picked.lon], Math.max(map.getZoom(), 6), { animate: true });
      } catch (e) {
        // ignore
      }
    }
  }, [picked]);

  return (
    <div style={{ width: "100%", height: 420 }}>
      <MapContainer
        center={center}
        zoom={6}
        style={{ width: "100%", height: "100%" }}
        whenCreated={(mapInstance) => (mapRef.current = mapInstance)}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onLocationPicked={(p) => {
          // bubble up
          if (onLocationPicked) onLocationPicked(p);
        }} />
        {markerPos && <Marker position={markerPos} />}
      </MapContainer>
    </div>
  );
}
