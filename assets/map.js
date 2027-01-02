// The Grave Map (X-01; state-first since X-17, 2026-11-30): Leaflet + clustering over /data/graves.json.
// Opens on the U.S. with each state shaded by its number of graves (/data/us-states.json: Census outlines, simplified).
// Choosing a state (on the map, from the list, or map.html?state=tennessee) zooms in to its graves, dims the others and
// links to that state's Graves by State list and map. Pins and pop-ups are shared with the state maps
// (assets/grave-pins.js). map.html?lat=…&lon=… (a page's "On the site map") opens on that grave.
(function () {
  var box = document.getElementById('map');
  if (!box) return;
  if (!window.L || !L.markerClusterGroup || !window.GravePins) { box.textContent = 'The map could not load. Please reload.'; return; }
  var GP = window.GravePins;
  L.Icon.Default.imagePath = '/assets/vendor/leaflet-1.9.4/images/';
  var sel = document.getElementById('map-state'), home = document.querySelector('.gm-home'),
      here = document.querySelector('.gm-here'), list = document.querySelector('.gm-list');
  var map = GP.baseMap(box, { zoomSnap: 0.25 }).setView([38.5, -92], 4);
  var cluster = L.markerClusterGroup(GP.clusterOptions());
  var abroad = L.layerGroup().addTo(map);       // graves outside the U.S. (Scotland, Ireland...): always shown
  var graves = [], states = {}, shapes = {}, current = '', counts = {}, US = null;
  var STEPS = [1, 5, 20, 50, 150];              // shading: 1-4, 5-19, 20-49, 50-149, 150 and more

  // the style's colours as rgb, mixed for the five shades (pale paper to the accent)
  function rgb(v) {
    var d = document.createElement('i'); d.style.color = v; document.body.appendChild(d);
    var m = getComputedStyle(d).color.match(/[\d.]+/g); d.remove();
    return m ? m.slice(0, 3).map(Number) : [128, 128, 128];
  }
  function mix(a, b, t) { return 'rgb(' + a.map(function (x, i) { return Math.round(x + (b[i] - x) * t); }).join(',') + ')'; }
  var shades = [], line = '';
  function colours() {
    var lo = rgb(GP.cssVar(box, '--surface-2', '#f0e8d8')), hi = rgb(GP.cssVar(box, '--accent', '#7a2e2a'));
    shades = [0.18, 0.36, 0.55, 0.75, 1].map(function (t) { return mix(lo, hi, t); });
    line = GP.cssVar(box, '--accent', '#7a2e2a');
  }
  function shade(n) { var k = -1; STEPS.forEach(function (s, i) { if (n >= s) k = i; }); return k < 0 ? null : shades[k]; }
  function label(k) {
    var n = counts[k] || 0;
    return states[k].n + ': ' + (n ? n.toLocaleString() + (n === 1 ? ' grave' : ' graves') : 'no graves mapped yet');
  }

  function style(k) {
    var n = counts[k] || 0, f = shade(n);
    // the shading fades as you zoom in, so the streets and pins show through
    var z = map.getZoom(), fade = z < 6 ? 0.7 : z < 8 ? 0.25 : 0;
    if (!current) return { color: line, weight: 1, opacity: 0.55, fillColor: f || 'transparent', fillOpacity: f ? fade : 0 };
    if (k === current) return { color: line, weight: 3, opacity: 0.9, fillOpacity: 0 };
    return { color: line, weight: 0.6, opacity: 0.35, fillColor: GP.cssVar(box, '--surface', '#fffdf8'), fillOpacity: 0.45 };
  }
  function tip(p, k) { p.bindTooltip(function () { return GP.esc(label(k)); }, { sticky: true, direction: 'top', className: 'gm-tip' }); }
  function restyle() {
    Object.keys(shapes).forEach(function (k) {
      var p = shapes[k];
      p.setStyle(style(k));
      // no label following the pointer around inside the chosen state
      if (k === current && p.getTooltip()) p.unbindTooltip();
      else if (k !== current && !p.getTooltip()) tip(p, k);
    });
  }

  // the legend, bottom left
  var legend = L.control({ position: 'bottomleft' });
  legend.onAdd = function () {
    var d = L.DomUtil.create('div', 'gm-legend');
    d.setAttribute('aria-hidden', 'true');      // the same counts are in each state's label and the state list
    return d;
  };
  function drawLegend() {
    var d = legend.getContainer(); if (!d) return;
    d.innerHTML = '<strong>Graves</strong>' + STEPS.map(function (s, i) {
      var to = STEPS[i + 1] ? '–' + (STEPS[i + 1] - 1) : ' and more';
      return '<span><i style="background:' + shades[i] + '"></i>' + s + to + '</span>';
    }).join('');
    d.hidden = !!current || map.getZoom() >= 8;      // only while the shading shows
  }

  function markersFor(k) {
    cluster.clearLayers();
    var gs = graves.filter(function (g) { return g.p && (!k || g.p === k); });
    cluster.addLayers(GP.groups(gs).map(function (g) {
      var m = L.marker([g[0].la, g[0].lo], { icon: GP.pinIcon(g.length), title: g.map(function (p) { return p.n; }).join(', '),
                                             alt: g.length > 1 ? g.length + ' graves' : g[0].n, riseOnHover: true });
      m.bindPopup(GP.popupHtml(g, false), { maxWidth: 320, minWidth: 220, autoPanPadding: [20, 20] });
      m._graves = g;
      return m;
    }));
  }
  // at the whole-country view the shading speaks; the pins come in once you zoom in (or choose a state)
  function pinsWhenClose() {
    var want = !!current || map.getZoom() >= 6;
    if (want && !map.hasLayer(cluster)) map.addLayer(cluster);
    if (!want && map.hasLayer(cluster)) map.removeLayer(cluster);
  }
  map.on('zoomend', function () { pinsWhenClose(); if (!current) { restyle(); drawLegend(); } });

  function choose(k, opts) {
    opts = opts || {};
    if (k && !states[k]) k = '';
    current = k;
    sel.value = k;
    map.closePopup();
    markersFor(k);
    restyle(); drawLegend();
    here.hidden = !k;
    here.textContent = k ? label(k) : '';
    home.setAttribute('aria-current', k ? 'false' : 'page');
    var u = k && states[k].u;
    list.hidden = !u;
    if (u) { list.href = u; list.textContent = states[k].n + ': the list, with its own map'; }
    if (k && shapes[k]) {
      var sb = shapes[k].getBounds(), b = L.latLngBounds(sb.getSouthWest(), sb.getNorthEast());   // a copy: getBounds() is the shape's own
      graves.forEach(function (g) { if (g.p === k) b.extend([g.la, g.lo]); });
      map.fitBounds(b, { padding: [16, 16], animate: false });
    } else if (!opts.keepView && US) {
      map.fitBounds(US, { padding: [8, 8], animate: false });
    }
    pinsWhenClose();
    listInView();
    if (!opts.noUrl && history.replaceState) {
      var q = new URLSearchParams(location.search);
      q.delete('lat'); q.delete('lon');
      if (k) q.set('state', k); else q.delete('state');
      history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));
    }
  }

  Promise.all([fetch('/data/graves.json').then(function (r) { return r.json(); }),
               fetch('/data/us-states.json').then(function (r) { return r.json(); })]).then(function (res) {
    graves = res[0]; states = res[1];
    colours();
    graves.forEach(function (g) { if (g.p) counts[g.p] = (counts[g.p] || 0) + 1; });
    Object.keys(states).forEach(function (k) {
      var s = states[k];
      if (!s.r.length) return;
      var p = L.polygon(s.r, style(k)).addTo(map);
      tip(p, k);
      p.on('click', function (e) {
        if (current === k) return;             // inside the chosen state a click is for the map, not the shading
        L.DomEvent.stopPropagation(e);
        choose(k);
      });
      shapes[k] = p;
      // the 48 states and D.C. frame the opening view (Alaska and Hawaii are a pan away)
      if (k !== 'alaska' && k !== 'hawaii') US = US ? US.extend(p.getBounds()) : L.latLngBounds(p.getBounds().getSouthWest(), p.getBounds().getNorthEast());
    });
    graves.filter(function (g) { return !g.p; }).forEach(function (g) {
      L.marker([g.la, g.lo], { icon: GP.pinIcon(1), title: g.n, alt: g.n })
        .bindPopup(GP.popupHtml([g], false), { maxWidth: 320, minWidth: 220 }).addTo(abroad);
    });
    legend.addTo(map); drawLegend();
    new MutationObserver(function () { colours(); restyle(); drawLegend(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    var q = new URLSearchParams(location.search);
    var lat = parseFloat(q.get('lat')), lon = parseFloat(q.get('lon'));   // a bad lat/lon is ignored (B-71)
    if (isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      choose('', { keepView: true, noUrl: true });
      map.setView([lat, lon], 14);
      pinsWhenClose();
      // open the grave the link came from, when it is one of ours
      var hit = null;
      // (a pin may stand for several people buried together, at the first one's GPS)
      cluster.eachLayer(function (m) {
        (m._graves || []).forEach(function (g) { if (Math.abs(g.la - lat) < 1e-5 && Math.abs(g.lo - lon) < 1e-5) hit = m; });
      });
      if (hit) GP.reveal(map, cluster, hit, 14);
    } else {
      choose(q.get('state') || '', { noUrl: !q.get('state') });
    }
  }).catch(function () {
    var m = document.getElementById('map-note') || document.createElement('p');
    m.id = 'map-note'; m.textContent = "Couldn't load the graves. Please reload.";
    box.insertAdjacentElement('beforebegin', m);
  });

  sel.addEventListener('change', function () { choose(sel.value); });
  home.addEventListener('click', function () { choose(''); });

  // ------------------------------------------------------------ the list beside the map: the graves in view
  // (on phones a Map / List switch shows one or the other). Pointing at a name lights its pin; choosing it opens it.
  var wrap = document.querySelector('.gm-wrap'), people = document.querySelector('.gm-people'),
      count = document.querySelector('.gm-side-n'), rows = [], lit = null, MAX = 300;
  function surname(n) {
    // the last word, past nicknames, "Jr."-type endings, brackets and dates some page names carry ("John I. Rogers 1819 -1896")
    var w = n.replace(/["“”][^"“”]*["“”]|\([^)]*\)|[\d?–-]{4,}.*$/g, " ").replace(/,?\s+(Jr|Sr|II|III|IV)\.?\s*$/, "").trim().split(/\s+/);
    return (w[w.length - 1] || '').toLowerCase() + ' ' + n.toLowerCase();
  }
  function listInView() {
    if (!people) return;
    rows = [];
    if (map.hasLayer(cluster)) {
      var b = map.getBounds();
      cluster.eachLayer(function (m) {
        if (b.contains(m.getLatLng())) m._graves.forEach(function (g) { rows.push({ g: g, m: m, k: surname(g.n) }); });
      });
    }
    rows.sort(function (x, y) { return x.k < y.k ? -1 : x.k > y.k ? 1 : 0; });
    if (!map.hasLayer(cluster)) count.textContent = 'Choose a state, or zoom in, to list the graves here.';
    else if (!rows.length) count.textContent = 'No graves in this part of the map.';
    else count.textContent = rows.length.toLocaleString() + (rows.length === 1 ? ' grave' : ' graves') + ' in view' +
      (rows.length > MAX ? ', the first ' + MAX + ' by surname' : ', by surname') + '.';
    people.innerHTML = rows.slice(0, MAX).map(function (r, i) {
      var g = r.g;
      return '<li><button type="button" class="gm-person" data-k="' + i + '">' +
        (g.t ? '<img src="' + encodeURI(g.t) + '" alt="" width="36" height="45" loading="lazy">' : '<span class="gm-noface" aria-hidden="true"></span>') +
        '<span><span class="gm-pname">' + GP.esc(g.n) + '</span>' + (g.d ? '<span class="gm-pdates">' + GP.esc(g.d) + '</span>' : '') +
        (g.cg ? '<span class="gm-pdates">Cemetery only</span>' : '') + '</span></button></li>';
    }).join('');
  }
  map.on('moveend', listInView);
  function light(m) {
    if (lit) lit.classList.remove('sg-hl');
    lit = null;
    var p = m && cluster.getVisibleParent(m);
    if (p && p._icon) { lit = p._icon; lit.classList.add('sg-hl'); }
  }
  if (people) {
    people.addEventListener('mouseover', function (e) { var b = e.target.closest('.gm-person'); light(b && rows[b.dataset.k] && rows[b.dataset.k].m); });
    people.addEventListener('focusin', function (e) { var b = e.target.closest('.gm-person'); light(b && rows[b.dataset.k] && rows[b.dataset.k].m); });
    people.addEventListener('mouseleave', function () { light(null); });
    people.addEventListener('click', function (e) {
      var b = e.target.closest('.gm-person'), r = b && rows[b.dataset.k];
      if (!r) return;
      setView('map');
      light(null);
      GP.reveal(map, cluster, r.m, 13);
    });
  }
  function setView(v) {
    if (!wrap) return;
    wrap.dataset.view = v;
    document.querySelectorAll('.gm-view').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === v)); });
    if (v === 'map') map.invalidateSize({ pan: false });
  }
  document.querySelectorAll('.gm-view').forEach(function (b) { b.addEventListener('click', function () { setView(b.dataset.view); }); });
})();
