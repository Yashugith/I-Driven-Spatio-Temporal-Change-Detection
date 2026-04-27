// src/pages/MapPage.jsx
import React, { useRef, useState } from 'react';
import { MapContainer, TileLayer, useMapEvents } from 'react-leaflet';
import statesGeojson from '../assets/india_states.geojson';
import { findStateForPoint } from '../utils/pip';
import { GEE_TILES } from '../config'; // or GEE_TILE_URL

function ClickHandler({ onPicked }) {
  useMapEvents({
    click: (e) => {
      const lat = e.latlng.lat;
      const lon = e.latlng.lng;
      const pip = findStateForPoint(statesGeojson, lon, lat);
      const state = pip.stateName || 'Unknown';
      onPicked({ latitude: lat, longitude: lon, state, place: pip.properties?.NAME || '' });
    }
  });
  return null;
}

export default function MapPage({ onPick }) {
  const [picked, setPicked] = useState(null);
  const infoRef = useRef();

  function onPicked(data) {
    setPicked(data);
    onPick && onPick(data);
    // auto-scroll to info panel:
    setTimeout(()=> infoRef.current?.scrollIntoView({ behavior: 'smooth' }), 200);
  }

  return (
    <div>
      <div style={{ height: 420 }}>
        <MapContainer center={[22.9734,78.6569]} zoom={5} style={{ height: '100%', width: '100%' }}>
          <TileLayer url={GEE_TILES.present_rgb || GEE_TILE_URL} />
          <ClickHandler onPicked={onPicked} />
        </MapContainer>
      </div>

      <div ref={infoRef} style={{ marginTop: 20, padding: 20, background:'#0d1526', borderRadius:10 }}>
        {!picked && <div>Click on map to select location</div>}
        {picked && (
          <>
            <div><b>Latitude:</b> {picked.latitude.toFixed(4)}</div>
            <div><b>Longitude:</b> {picked.longitude.toFixed(4)}</div>
            <div><b>State:</b> {picked.state}</div>
            <div><b>Place:</b> {picked.place}</div>
            {/* action buttons */}
            <div style={{marginTop:12}}>
              <button className="btn-primary" onClick={()=>console.log('Past')}>Past Analysis</button>
              <button className="btn-primary" onClick={()=>console.log('Current')}>Current Condition</button>
              <button className="btn-primary" onClick={()=>console.log('Future')}>Future Prediction</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
