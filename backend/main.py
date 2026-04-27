# backend/main.py
import json
import logging
from pathlib import Path
from typing import Dict, Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
import requests
import math
import statistics
from pydantic import BaseModel

# logging
logging.basicConfig(level=logging.INFO)
log = logging.getLogger("backend")

APP_DIR = Path(__file__).resolve().parent

app = FastAPI(title="Spatio-Temporal GEE Backend (Synthetic mode)")

# allow frontend origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {"ok": True, "message": "GEE backend running (synthetic endpoints available)."}


@app.get("/api/location-info")
def location_info(lat: float = Query(...), lon: float = Query(...)):
    """
    Reverse geocode using Nominatim (OpenStreetMap).
    Returns: state, city, place (display_name)
    """
    try:
        url = "https://nominatim.openstreetmap.org/reverse"
        params = {"format": "jsonv2", "lat": lat, "lon": lon, "zoom": 10, "addressdetails": 1}
        headers = {"User-Agent": "spatio-temporal-app/1.0 (+https://your.site/)"}
        resp = requests.get(url, params=params, headers=headers, timeout=10)
        resp.raise_for_status()
        data = resp.json()
        addr = data.get("address", {})
        state = addr.get("state") or addr.get("region") or addr.get("county") or "Unknown"
        city = addr.get("city") or addr.get("town") or addr.get("village") or addr.get("municipality") or addr.get("county") or "Unknown"
        place = data.get("display_name") or f"{city}, {state}"
        return {"state": state, "city": city, "place": place}
    except Exception as e:
        log.warning("Reverse geocode failed (%s). Returning Unknowns.", str(e))
        # return graceful unknowns rather than 500 so frontend continues
        return {"state": "Unknown", "city": "Unknown", "place": f"{lat:.6f}, {lon:.6f}"}


# Utilities to create deterministic synthetic data per lat/lon
def _seed_from_coords(lat: float, lon: float) -> int:
    """Deterministic integer seed from coordinates."""
    s = int((abs(lat) * 1000) + (abs(lon) * 1000))
    # mix digits to spread values
    s = (s * 9301 + 49297) % 233280
    return int(s)


def _deterministic_noise(seed: int, n: int, scale: float = 1.0):
    """Return n deterministic noise values between -scale and +scale."""
    vals = []
    x = seed
    for i in range(n):
        x = (x * 1664525 + 1013904223) & 0xFFFFFFFF
        # map to [-scale, scale]
        vals.append(((x / 0xFFFFFFFF) - 0.5) * 2 * scale)
    return vals


def _normalize_percentages(values):
    """Given positive values, return percentages summing to 100."""
    # ensure positive
    vals = [max(0.0, v) for v in values]
    total = sum(vals) or 1.0
    return [round(v / total * 100) for v in vals]


# Endpoint returning a "current" snapshot for a point
@app.get("/api/current")
def current_snapshot(lat: float = Query(...), lon: float = Query(...)):
    """
    Returns synthetic current snapshot:
    - landcover percentages {built, cropland, forest, water}
    - ndvi (0..1)
    - urban_index (0..100)
    - coastline_hazard (Low/Medium/High)
    """
    try:
        seed = _seed_from_coords(lat, lon)
        noise = _deterministic_noise(seed, 6, scale=1.0)

        # base proportions influenced by lat/lon
        # ensure deterministic but varying per location
        built = 10 + abs(noise[0]) * 10 + (seed % 5)
        cropland = 25 + abs(noise[1]) * 8 + ((seed >> 3) % 5)
        forest = 40 + abs(noise[2]) * 12 + ((seed >> 6) % 6)
        water = max(3.0, 100.0 - (built + cropland + forest))
        # normalize to integers summing to ~100
        pcs = _normalize_percentages([built, cropland, forest, water])
        built_p, cropland_p, forest_p, water_p = pcs

        # NDVI 0.1..0.8
        ndvi = round(0.25 + (noise[3] * 0.05) + ((seed % 100) / 1000.0), 2)
        ndvi = max(0.05, min(0.85, ndvi))

        urban_index = int(min(100, max(0, built_p + ((seed % 10) - 5))))

        # coastline hazard: compute distance from coast pseudo (based on lon parity)
        # purely synthetic: if lon fractional part small -> more likely coastal
        frac = abs(lon - int(lon))
        hazard_score = (frac * 10) + (abs(noise[4]) * 2) + ((seed % 7) / 3)
        if hazard_score < 3.5:
            hazard = "High"
        elif hazard_score < 6.5:
            hazard = "Medium"
        else:
            hazard = "Low"

        return {
            "location": {"lat": round(lat, 6), "lon": round(lon, 6)},
            "landcover": {"built": built_p, "cropland": cropland_p, "forest": forest_p, "water": water_p},
            "ndvi": ndvi,
            "urban_index": urban_index,
            "coastline_hazard": hazard,
        }
    except Exception as e:
        log.exception("current_snapshot error: %s", e)
        raise HTTPException(status_code=500, detail="Failed to build current snapshot")


# Past analysis (time-series 2000..2024)
@app.get("/api/past")
def past_analysis(lat: float = Query(...), lon: float = Query(...)):
    """
    Returns synthetic past time-series for years 2000..2024:
    - landcover series (dict: built[], cropland[], forest[], water[])
    - ndvi_series []
    - urban_index_series []
    - coastline_distance_series (signed values showing erosion/accretion)
    """
    try:
        seed = _seed_from_coords(lat, lon)
        years = list(range(2000, 2025))
        n = len(years)

        # create base trends using sin/cos + noise to produce smooth curves
        noise = _deterministic_noise(seed, n, scale=0.6)
        # landcover baseline
        base_built = 8 + (seed % 10) / 4.0
        base_cropland = 28 + ((seed >> 2) % 8) / 2.0
        base_forest = 42 + ((seed >> 5) % 10) / 2.0
        base_water = max(2.0, 100.0 - (base_built + base_cropland + base_forest))

        built_ts = []
        cropland_ts = []
        forest_ts = []
        water_ts = []

        ndvi_ts = []
        urban_ts = []
        coastline_ts = []

        for i, year in enumerate(years):
            t = i / (n - 1)
            # gentle trend adjustments
            built = base_built + math.sin(t * math.pi * 1.2) * 6 + noise[i] * 3
            cropland = base_cropland + math.cos(t * math.pi * 0.7) * 4 + noise[i] * 2
            forest = base_forest + math.sin(t * math.pi * 0.4 + 0.3) * 6 - noise[i] * 2
            water = max(1.0, 100.0 - (built + cropland + forest))

            pcs = _normalize_percentages([built, cropland, forest, water])
            built_ts.append(pcs[0])
            cropland_ts.append(pcs[1])
            forest_ts.append(pcs[2])
            water_ts.append(pcs[3])

            ndvi_val = round(0.3 + math.cos(t * 1.3 + seed % 7) * 0.03 - noise[i] * 0.02, 3)
            ndvi_val = max(0.02, min(0.88, ndvi_val))
            ndvi_ts.append(ndvi_val)

            urban_ts.append(max(0, min(100, int(pcs[0] + (seed % 5)))))

            # coastline distance: a smooth cyclic signal +/- ~1.2 meters
            coastline_ts.append(round(math.cos(t * 2 * math.pi + seed % 5) * (0.8 + (seed % 3) * 0.2), 3))

        return {
            "years": years,
            "landcover": {
                "built": built_ts,
                "cropland": cropland_ts,
                "forest": forest_ts,
                "water": water_ts,
            },
            "ndvi": ndvi_ts,
            "urban_index": urban_ts,
            "coastline_distance": coastline_ts,
        }
    except Exception as e:
        log.exception("past_analysis error: %s", e)
        raise HTTPException(status_code=500, detail="Failed to build past analysis")


# Future projection (synthetic) 2025..2040
@app.get("/api/future")
def future_projection(lat: float = Query(...), lon: float = Query(...)):
    """
    Returns synthetic future projection (2025..2040) for same variables.
    """
    try:
        seed = _seed_from_coords(lat, lon) + 999
        years = list(range(2025, 2041))
        n = len(years)
        noise = _deterministic_noise(seed, n, scale=0.5)

        # base from earlier function style but projecting slight increases/decreases
        built_base = 12 + ((seed % 10) / 2.0)
        cropland_base = 28 + ((seed >> 1) % 6) / 2.0
        forest_base = 38 + ((seed >> 4) % 8) / 2.0
        water_base = max(1.0, 100 - (built_base + cropland_base + forest_base))

        built_ts = []
        cropland_ts = []
        forest_ts = []
        water_ts = []
        ndvi_ts = []
        urban_ts = []
        coastline_prob = []

        for i, year in enumerate(years):
            t = i / (n - 1)
            # project built to increase slightly, forest slight decline, NDVI trending small change
            built = built_base + t * 6 + math.sin(t * 1.5 + seed % 4) * 2 + noise[i] * 1.5
            forest = forest_base - t * 3 + math.cos(t * 0.9) * 2 - noise[i] * 1.0
            cropland = cropland_base + math.sin(t * 0.8) * 1.5 + noise[i] * 0.8
            water = max(1, 100 - (built + cropland + forest))

            pcs = _normalize_percentages([built, cropland, forest, water])
            built_ts.append(pcs[0])
            cropland_ts.append(pcs[1])
            forest_ts.append(pcs[2])
            water_ts.append(pcs[3])

            ndvi_val = round(0.3 + t * -0.02 + noise[i] * 0.01 + math.cos(seed % 7 + i) * 0.005, 3)
            ndvi_val = max(0.01, min(0.9, ndvi_val))
            ndvi_ts.append(ndvi_val)

            urban_ts.append(max(0, min(100, int(pcs[0] + 2 + (seed % 3)))))

            # coastline probability of erosion 0..1
            prob = max(0.0, min(1.0, 0.2 + t * 0.25 + (noise[i] * 0.05)))
            coastline_prob.append(round(prob, 3))

        return {
            "years": years,
            "landcover": {
                "built": built_ts,
                "cropland": cropland_ts,
                "forest": forest_ts,
                "water": water_ts,
            },
            "ndvi": ndvi_ts,
            "urban_index": urban_ts,
            "coastline_erosion_probability": coastline_prob,
        }
    except Exception as e:
        log.exception("future_projection error: %s", e)
        raise HTTPException(status_code=500, detail="Failed to build future projection")
