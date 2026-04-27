// src/utils/geeApi.js
export async function fetchTileTemplate(dataset='SENTINEL2', start='2022-01-01', end='2022-12-31', vis=null){
  const body = { dataset, start, end, vis_params: vis };
  const resp = await fetch('http://127.0.0.1:8000/map-tile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if(!resp.ok) throw new Error('map-tile failed');
  return resp.json(); // { tileUrl, mapid, token, attribution }
}
