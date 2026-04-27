// src/utils/api.js
import axios from 'axios';
import { addYears, format } from 'date-fns';
import config from '../config';

const BACKEND = config.BACKEND_URL || 'http://127.0.0.1:8000';

async function safeGet(url, params = {}) {
  try {
    const resp = await axios.get(`${BACKEND}${url}`, { params });
    return resp.data;
  } catch (e) {
    // bubble up the error so callers can fallback to mock if they want
    throw e;
  }
}

async function safePost(url, body = {}) {
  try {
    const resp = await axios.post(`${BACKEND}${url}`, body);
    return resp.data;
  } catch (e) {
    throw e;
  }
}

/* --- Mock helpers (used if backend unavailable) --- */
function mkYearsArray(startYear=2000, endYear=2024) {
  const arr = [];
  for (let y=startYear; y<=endYear; y++) arr.push(y);
  return arr;
}

function mockTimeseriesNDVI(startYear=2000, endYear=2024) {
  const years = mkYearsArray(startYear,endYear);
  return years.map((y, i) => ({
    date: `${y}-07-01`,
    ndvi: 0.3 + 0.02 * Math.sin(i/2) + Math.random()*0.05
  }));
}

function mockStackedLand(startYear=2000, endYear=2024) {
  const years = mkYearsArray(startYear,endYear);
  return years.map((y,i) => {
    // sample classes: cropland, forest, water, built
    const forest = 40 + 5*Math.cos(i/3) + Math.random()*3;
    const cropland = 30 + 4*Math.sin(i/4) + Math.random()*2;
    const built = 10 + i * 0.5 + Math.random()*1.2;
    const water = 20 + Math.random()*1;
    return { year: y, forest, cropland, built, water };
  });
}

function mockUrbanByCategory(startYear=2000,endYear=2024) {
  const years = mkYearsArray(startYear,endYear);
  return years.map((y,i)=>({ year: y, residential: 10+i*0.4+Math.random()*1, commercial: 3+i*0.2+Math.random()*0.6, industrial: 2+i*0.15+Math.random()*0.4 }));
}

function mockCoastline(startYear=2000,endYear=2024) {
  const years = mkYearsArray(startYear,endYear);
  let base = 0;
  return years.map((y,i)=>{
    base += (Math.random()-0.4)*1.2; // random drift
    return { year: y, delta_m: parseFloat(base.toFixed(2)) }; // +ve accretion, -ve erosion
  });
}

/* public API */
export default {
  // try backend, caller can catch and fallback to mock
  getPastLandStack: (lat, lon, start, end) => safeGet('/api/past/land', { lat, lon, start, end }),
  getVegetationTS: (lat, lon, start, end) => safeGet('/api/past/vegetation', { lat, lon, start, end }),
  getUrbanStats: (lat, lon, start, end) => safeGet('/api/past/urban', { lat, lon, start, end }),
  getCoastline: (lat, lon, start, end) => safeGet('/api/past/coastline', { lat, lon, start, end }),

  // fallback mock generators:
  mockTimeseriesNDVI,
  mockStackedLand,
  mockUrbanByCategory,
  mockCoastline,
};
