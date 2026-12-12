(() => {
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function levelLabel(l){return l==='A'?'现实原型较明确':l==='B'?'地理推定':l==='B/C'?'推定与文学示意':'文学示意';}
function popup(p){
 const monsterHtml=p.demons.length?`<div class="pop-monsters"><div class="pop-label">该地点妖怪／精怪</div>${p.demons.map(d=>`<div class="monster"><b>${esc(d.name)}</b> <span style="color:#6b7280">${esc(d.alias||'')}</span><small>${esc(d.kind)} · ${esc(d.detail)}</small></div>`).join('')}</div>`:'<div class="pop-monsters"><span class="pop-muted">此处无独立妖怪主线，或原著未明确记载妖怪。</span></div>';
 return `<div class="pop-title">${esc(p.name)}</div><div class="pop-sub">${esc(p.ch)} · 定位 ${p.level}（${levelLabel(p.level)}）</div><div class="pop-row"><span class="pop-label">故事中的名称：</span>${esc(p.old)}</div><div class="pop-row"><span class="pop-label">现代参照：</span>${esc(p.now)}</div><div class="pop-row">${esc(p.note)}</div>${monsterHtml}`;
}

const list=document.getElementById('places');
function renderList(query=''){
 list.innerHTML='';let shown=0;
 places.forEach((p,i)=>{
  const hay=[p.name,p.old,p.now,p.ch,p.note,...p.demons.flatMap(d=>[d.name,d.alias,d.kind,d.detail])].join(' ').toLowerCase();
  if(query && !hay.includes(query.toLowerCase())) return;
  shown++;
  const el=document.createElement('div');el.className='place';el.dataset.id=p.id;el.setAttribute('role','button');el.tabIndex=0;
  const demonNames=p.demons.map(d=>d.name).join('、');
  const tags=`<span class="tag ${p.level==='A'?'high':p.level==='B'?'mid':'low'}">${p.level} · ${levelLabel(p.level)}</span>${p.demons.length?`<span class="tag">${p.demons.length}类标注</span>`:''}`;
  el.innerHTML=`<div class="place-top"><div class="place-name">${i+1}. ${esc(p.name)}</div><div class="place-chapter">${esc(p.ch)}</div></div><div class="place-now">${esc(p.now)}</div><div>${tags}</div>${demonNames?`<div class="monster-line">${esc(demonNames)}</div>`:''}`;
  const selectPlace = () => { document.querySelectorAll('.place.selected').forEach(x=>x.classList.remove('selected')); el.classList.add('selected'); showPlace(p); };
  el.addEventListener('click',selectPlace);
  el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectPlace();}});
  list.appendChild(el);
 });
 document.getElementById('count').textContent=`显示 ${shown} / ${places.length} 组地点`;
}

const preview = document.getElementById('route-preview');
const drawing = document.getElementById('route-drawing');
const detail = document.getElementById('preview-popup');
const controls = { showRoute: true, showDemons: true, showHistory: false };
const previewLayers = {};
let selectedPlace = null;
let online = null;

function showDetail(html) {
  document.getElementById('preview-content').innerHTML = html;
  detail.hidden = false;
}

function showPlace(place) {
  selectedPlace = place;
  if (preview.hidden && online) {
    online.locate(place);
  } else {
    setViewport(Math.max(zoom, 2), x(place.lon), y(place.lat));
    highlight.setAttribute('cx', x(place.lon));
    highlight.setAttribute('cy', y(place.lat));
    highlight.style.display = '';
    showDetail(popup(place));
  }
}

// An equirectangular regional map; the longitude scale uses the middle latitude.
const locations = [...places.map(p => [p.lat, p.lon]), ...historicalRoute];
const latitudes = locations.map(point => point[0]);
const longitudes = locations.map(point => point[1]);
const south = Math.min(...latitudes), north = Math.max(...latitudes);
const west = Math.min(...longitudes), east = Math.max(...longitudes);
const middleLat = (north + south) / 2, middleLon = (west + east) / 2;
const longitudeRatio = Math.cos(middleLat * Math.PI / 180);
const scale = Math.min(680 / ((east - west) * longitudeRatio), 350 / (north - south));
const x = lon => 400 + (lon - middleLon) * longitudeRatio * scale;
const y = lat => 220 - (lat - middleLat) * scale;

function svg(parent, tag, attributes, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text) node.textContent = text;
  parent.appendChild(node);
  return node;
}

function drawTrack(group, points, stroke) {
  svg(group, 'polyline', {
    points: points.map(([lat, lon]) => [x(lon), y(lat)].join(',')).join(' '),
    fill: 'none', stroke, 'stroke-width': 2.5, 'stroke-dasharray': '6 4'
  });
}

function drawPoint(group, lat, lon, label, color, radius, click) {
  const node = svg(group, 'circle', { cx: x(lon), cy: y(lat), r: radius, 'data-radius': radius, fill: color, stroke: '#fff', 'stroke-width': 1.4, tabindex: 0, role: 'button', 'aria-label': label });
  svg(node, 'title', {}, label);
  node.addEventListener('click', click);
  node.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); click(); } });
}

function setupPreview() {
  // Bounds refer to pixel edges of the plate carrée raster, not to the points.
  svg(drawing, 'image', {
    href: './westward-terrain.jpg', preserveAspectRatio: 'none',
    x: x(54), y: y(54), width: x(121.5) - x(54), height: y(16.2) - y(54)
  });
  for (const key of Object.keys(controls)) previewLayers[key] = svg(drawing, 'g', {});
  for (const place of places) {
    drawPoint(previewLayers.showRoute, place.lat, place.lon, place.name, '#245b86', 5, () => showPlace(place));
    if (place.demons.length) {
      const color = place.demons.every(d => d.kind.includes('归队角色')) ? '#26734d' : '#b42318';
      drawPoint(previewLayers.showDemons, place.lat, place.lon, place.name, color, 6, () => showPlace(place));
    }
  }
  drawTrack(previewLayers.showHistory, historicalRoute, '#a66a16');
  for (const [lat, lon, name] of historicalRoute) {
    drawPoint(previewLayers.showHistory, lat, lon, name, '#a66a16', 4, () => {
      selectedPlace = null;
      highlight.style.display = 'none';
      showDetail('<b>玄奘史实路线（简化对照）</b><br>' + esc(name));
    });
  }
  previewLayers.showHistory.style.display = 'none';
  const ring = svg(drawing, 'circle', { r: 10, fill: 'none', stroke: '#152e21', 'stroke-width': 2, 'pointer-events': 'none' });
  ring.style.display = 'none';
  return ring;
}

const highlight = setupPreview();
const labels = svg(drawing, 'g', { class: 'map-labels', 'pointer-events': 'none' });
const landforms = [
  ['天山', 83.5, 43.1], ['塔里木盆地', 82.9, 39.9], ['青藏高原', 90.4, 32.5],
  ['喜马拉雅山脉', 84.5, 28.6], ['帕米尔高原', 73.8, 38.5],
  ['昆仑山脉', 84, 36.1], ['祁连山脉', 98.6, 38.5], ['河西走廊', 100.1, 39.1],
  ['恒河平原', 81.8, 26.2], ['兴都库什山脉', 70.1, 36.3]
];
const cities = [
  ['西安', 108.94, 34.34], ['喀什', 75.99, 39.47], ['敦煌', 94.66, 40.14],
  ['兰州', 103.83, 36.06], ['撒马尔罕', 66.96, 39.65], ['喀布尔', 69.17, 34.53],
  ['新德里', 77.21, 28.61], ['拉萨', 91.13, 29.65], ['乌鲁木齐', 87.62, 43.83],
  ['吐鲁番', 89.18, 42.95], ['库车', 82.96, 41.72], ['巴特那', 85.14, 25.60]
];
let zoom = 1;
let centerX = 400;
let centerY = 220;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

function setViewport(nextZoom, nextX, nextY) {
  zoom = clamp(nextZoom, 1, 8);
  const width = 800 / zoom, height = 440 / zoom;
  centerX = clamp(nextX, width / 2, 800 - width / 2);
  centerY = clamp(nextY, height / 2, 440 - height / 2);
  const left = centerX - width / 2, top = centerY - height / 2;
  drawing.setAttribute('viewBox', [left, top, width, height].join(' '));
  document.getElementById('terrain-in').disabled = zoom === 8;
  document.getElementById('terrain-out').disabled = zoom === 1;
  // Keep labels readable on phones without enlarging markers as the view zooms in.
  const unit = Math.max(0.67, Math.min(2.4, 800 / (drawing.clientWidth || 800))) / zoom;
  for (const circle of drawing.querySelectorAll('circle[data-radius]')) {
    circle.setAttribute('r', circle.dataset.radius * unit);
  }
  highlight.setAttribute('r', 9 * unit);
  labels.replaceChildren();
  const occupied = [];
  function label(name, lon, lat, kind) {
    const px = x(lon), py = y(lat);
    if (px < left || px > left + width || py < top || py > top + height) return;
    const size = (kind === 'landform' ? 14 : 12) * unit;
    const w = name.length * size + 4 * unit, h = size + 3 * unit;
    if (kind === 'city') svg(labels, 'rect', { x:px-2*unit, y:py-2*unit, width:4*unit, height:4*unit, class:'city-dot' });
    const offsets = kind === 'landform' ? [[-w/2, -h/2], [-w/2, 0]] :
      [[7*unit,-h-2*unit], [7*unit,3*unit], [-w-7*unit,-h-2*unit], [-w-7*unit,3*unit]];
    for (const [dx,dy] of offsets) {
      const l = px+dx, t = py+dy, r = l+w, b = t+h;
      if (l < left || r > left+width || t < top || b > top+height ||
          occupied.some(box => l < box.r && r > box.l && t < box.b && b > box.t)) continue;
      occupied.push({l,t,r,b});
      svg(labels, 'text', { x:l+2*unit, y:t+size, 'font-size':size, 'stroke-width':2.8*unit, class:kind }, name);
      return;
    }
  }
  function station(p) { label(p.name.split('／')[0], p.lon, p.lat, 'station'); }
  if (selectedPlace && controls.showRoute) station(selectedPlace);
  const featured = [places[0], places[12], places[places.length - 1]];
  if (controls.showRoute) featured.filter(p => p !== selectedPlace).forEach(station);
  const compact = zoom === 1 && drawing.clientWidth > 0 && drawing.clientWidth < 550;
  const visibleCities = compact ? cities.slice(0, 8) : cities;
  visibleCities.forEach(args => label(...args, 'city'));
  landforms.forEach(args => label(...args, 'landform'));
  if (controls.showRoute) {
    const visibleStops = compact ? places.filter(p => [6, 10, 15, 27].includes(p.id)) : places;
    visibleStops.filter(p => p !== selectedPlace && !featured.includes(p)).forEach(station);
  }
}

function resetTerrain() { setViewport(1, 400, 220); }
document.getElementById('terrain-in').onclick = () => setViewport(zoom * 2, centerX, centerY);
document.getElementById('terrain-out').onclick = () => setViewport(zoom / 2, centerX, centerY);
let drag;
let suppressClick = false;
drawing.addEventListener('pointerdown', e => {
  suppressClick = false;
  if (zoom === 1 || e.button !== 0) return;
  drag = { id:e.pointerId, x:e.clientX, y:e.clientY, cx:centerX, cy:centerY, moved:false };
});
drawing.addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId || !e.buttons) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 4) return;
  drag.moved = true;
  drawing.setPointerCapture(e.pointerId);
  const factor = drawing.getScreenCTM().a;
  setViewport(zoom, drag.cx - dx/factor, drag.cy - dy/factor);
});
drawing.addEventListener('click', e => {
  if (suppressClick) e.stopImmediatePropagation();
  suppressClick = false;
}, true);
drawing.addEventListener('pointerup', () => {
  suppressClick = Boolean(drag?.moved);
  drag = null;
});
drawing.addEventListener('pointercancel', () => { drag = null; });
resetTerrain();
window.addEventListener('resize', () => setViewport(zoom, centerX, centerY));
renderList();
document.getElementById('search').addEventListener('input', e => renderList(e.target.value.trim()));
document.getElementById('close-preview').addEventListener('click', () => {
  detail.hidden = true;
  selectedPlace = null;
  highlight.style.display = 'none';
});
for (const id of Object.keys(controls)) {
  const button = document.getElementById(id);
  button.setAttribute('aria-pressed', String(controls[id]));
  button.addEventListener('click', () => {
    controls[id] = !controls[id];
    button.classList.toggle('active', controls[id]);
    button.setAttribute('aria-pressed', String(controls[id]));
    previewLayers[id].style.display = controls[id] ? '' : 'none';
    if (online) online.setLayer(id, controls[id]);
    setViewport(zoom, centerX, centerY);
  });
}
document.getElementById('reset').addEventListener('click', () => {
  selectedPlace = null;
  highlight.style.display = 'none';
  detail.hidden = true;
  resetTerrain();
  if (online) online.reset();
});

function stylesheet(url) {
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = url;
    link.onload = resolve;
    link.onerror = reject;
    document.head.appendChild(link);
  });
}

async function loadOnline() {
  const [L, { maplibreGL }] = await Promise.all([
    import('leaflet'),
    import('https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.1.4/dist/leaflet-maplibre-gl.mjs'),
    stylesheet('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'),
    stylesheet('https://unpkg.com/maplibre-gl@6.3.0/dist/maplibre-gl.css')
  ]);
  const map = L.map('map', { zoomControl: true, preferCanvas: true, minZoom: 2, maxZoom: 14 });
  try {
    const coords = places.map(p => [p.lat, p.lon]);
    const bounds = L.latLngBounds(coords).pad(.08);
    map.fitBounds(bounds);
    const basemaps = {};
    for (const [name, style] of Object.entries({标准街道图:'liberty',浅色地图:'positron',明亮地图:'bright',深色地图:'dark',Fiord:'fiord'})) {
      basemaps['OpenFreeMap ' + name] = maplibreGL({
        style: 'https://tiles.openfreemap.org/styles/' + style,
        attribution: 'OpenFreeMap · © OpenMapTiles · Data from © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>'
      });
    }
    const base = basemaps['OpenFreeMap 标准街道图'].addTo(map);
    L.control.layers(basemaps, null, { collapsed: true, position: 'topright' }).addTo(map);

    const layers = { showRoute: L.layerGroup(), showDemons: L.layerGroup(), showHistory: L.layerGroup() };
    for (const place of places) {
      const pos = [place.lat, place.lon];
      L.circleMarker(pos, { radius:5.5, color:'#245b86', weight:1.5, fillColor:'#eaf2f8', fillOpacity:.95 })
        .bindPopup(popup(place), { maxWidth:360 }).addTo(layers.showRoute);
      if (place.demons.length) {
        const color = place.demons.every(d => d.kind.includes('归队角色')) ? '#26734d' : '#b42318';
        L.circleMarker(pos, { radius:9, color:'#fff', weight:1.5, fillColor:color, fillOpacity:.92 })
          .bindPopup(popup(place), { maxWidth:360 }).addTo(layers.showDemons);
      }
    }
    L.polyline(historicalRoute.map(([lat, lon]) => [lat, lon]), { color:'#a66a16', weight:3, opacity:.9, dashArray:'3 7' }).addTo(layers.showHistory);
    for (const [lat, lon, name] of historicalRoute) {
      L.circleMarker([lat, lon], { radius:4, color:'#8a5b17', weight:1, fillColor:'#e8bd62', fillOpacity:1 })
        .bindPopup('<b>玄奘史实路线（简化对照）</b><br>' + esc(name)).addTo(layers.showHistory);
    }

    const gl = base.getMaplibreMap();
    function reveal() {
      online = {
        setLayer(id, visible) { if (visible) layers[id].addTo(map); else map.removeLayer(layers[id]); },
        locate(place) {
          const pos = [place.lat, place.lon];
          map.setView(pos, Math.max(map.getZoom(), 5));
          L.popup({ maxWidth:360 }).setLatLng(pos).setContent(popup(place)).openOn(map);
        },
        reset() { map.closePopup(); map.fitBounds(bounds); }
      };
      for (const [id, visible] of Object.entries(controls)) online.setLayer(id, visible);
      const switchBase = document.getElementById('switch-base');
      switchBase.hidden = false;
      switchBase.onclick = () => {
        preview.hidden = !preview.hidden;
        document.getElementById('map').setAttribute('aria-hidden', String(!preview.hidden));
        switchBase.textContent = preview.hidden ? '回到现代参照图' : '看在线街道图';
        if (preview.hidden) map.invalidateSize();
        if (selectedPlace) showPlace(selectedPlace);
      };
    }
    if (gl.loaded()) reveal();
    else gl.once('load', reveal);
  } catch (error) {
    map.remove();
    throw error;
  }
}
loadOnline().catch(() => { /* The local map and its controls are already active. */ });
})();
