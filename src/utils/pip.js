// src/utils/pip.js
import * as turf from "@turf/turf";

export function findStateForPoint(statesGeojson, lon, lat) {
  try {
    const pt = turf.point([lon, lat]);
    const features = statesGeojson && statesGeojson.features ? statesGeojson.features : [];
    for (let i = 0; i < features.length; i++) {
      const f = features[i];
      if (turf.booleanPointInPolygon(pt, f)) {
        const props = f.properties || {};
        const name = props.st_nm || props.NAME || props.STATE || props.name || props.ST_NM || props.ADMIN || "Unknown";
        return { stateName: name, properties: props };
      }
    }
  } catch (err) {
    console.error("PIP error", err);
  }
  return { stateName: "Unknown", properties: null };
}
