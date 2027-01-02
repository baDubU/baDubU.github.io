// Grave pins shared by the Grave Map (assets/map.js) and the Graves by State maps (assets/state-map.js), X-16/X-17
// (2026-11-30): the pin in the style's accent colour (with a count when several people share one spot), the cluster
// circle, and the pop-up: portrait, name, dates, place, the person's page, Google and Apple Maps, the GPS.
// A grave is {i?, n, d, c?, u, la, lo, t?}: i its number on a state list (for "Find in the list"), c the place, t a
// portrait thumbnail, cg 1 when the position is the cemetery's and not the grave's (I-226).
window.GravePins = (function () {
  function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }

  function pinIcon(n) {
    return L.divIcon({ className: 'sg-marker', iconSize: [30, 40], iconAnchor: [15, 38], popupAnchor: [0, -34],
      html: '<svg viewBox="0 0 24 32" width="30" height="40" aria-hidden="true"><path d="M12 1C6 1 1.5 5.4 1.5 11.1 1.5 18.6 12 31 12 31s10.5-12.4 10.5-19.9C22.5 5.4 18 1 12 1z"/><circle cx="12" cy="11" r="4.2"/></svg>' +
            (n > 1 ? '<b>' + n + '</b>' : '') });
  }

  // from this zoom (streets and houses) every pin stands alone: two graves a few steps apart would otherwise stay one
  // cluster to the last zoom, and a pin chosen from the list could not open
  var UNCLUSTER = 16;
  function clusterOptions() {
    return { showCoverageOnHover: false, maxClusterRadius: 42, disableClusteringAtZoom: UNCLUSTER, iconCreateFunction: clusterIcon };
  }

  function clusterIcon(c) {
    var n = c.getChildCount();
    return L.divIcon({ html: '<span>' + n + '</span>', className: 'sg-cluster' + (n >= 25 ? ' sg-big' : ''), iconSize: [40, 40] });
  }

  function personHtml(p, many, inList) {
    var name = p.u ? '<a href="' + encodeURI(p.u) + '">' + esc(p.n) + '</a>' : esc(p.n);
    var face = p.t && !many ? '<img class="sg-face" src="' + encodeURI(p.t) + '" alt="" width="64" height="80">' : '';
    var links = (p.u && !many ? '<a href="' + encodeURI(p.u) + '">Read their story</a>' : '') +
      (inList && p.i ? '<a href="#sg-' + p.i + '" class="sg-find" data-sg="' + p.i + '">Find in the list</a>' : '');
    return '<div class="sg-person">' + face + '<div><strong class="sg-name">' + name + '</strong>' +
      (p.d ? '<span class="sg-dates">' + esc(p.d) + '</span>' : '') +
      (p.c ? '<span class="sg-place">' + esc(p.c) + '</span>' : '') +
      (p.cg ? '<span class="sg-cem">This pin marks the cemetery, not the grave.</span>' : '') +
      (links ? '<span class="sg-links">' + links + '</span>' : '') + '</div></div>';
  }

  // group: the graves at one spot (one or more); inList: the map sits on a state list (offer "Find in the list")
  function popupHtml(group, inList) {
    var g = group[0], many = group.length > 1;
    var q = g.la.toFixed(6) + ',' + g.lo.toFixed(6);
    return '<div class="sg-pop">' + (many ? '<p class="sg-here">' + group.length + (group.some(function (p) { return p.cg; }) ? ' people at this pin</p>' : ' graves here</p>') : '') +
      group.map(function (p) { return personHtml(p, many, inList); }).join('') +
      '<p class="sg-dir"><a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&amp;query=' + q + '">Google Maps</a> ' +
      '<a class="btn" target="_blank" rel="noopener" href="https://maps.apple.com/?ll=' + q + '&amp;q=' + encodeURIComponent(many ? 'Graves' : g.n) + '">Apple Maps</a></p>' +
      '<p class="sg-gps">' + q.replace(',', ', ') + '</p></div>';
  }

  // people buried at the same spot (to about 10 m) share one pin
  function groups(graves) {
    var by = {}, out = [];
    graves.forEach(function (p) {
      var k = p.la.toFixed(4) + ',' + p.lo.toFixed(4);
      if (!by[k]) { by[k] = []; out.push(by[k]); }
      by[k].push(p);
    });
    return out;
  }

  // the street map, quiet (assets/site.css .sg-box), and a pop-up never taller than the map
  function baseMap(box, opts) {
    var map = L.map(box, opts || {});
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    map.on('popupopen', function (e) {
      var h = Math.max(150, box.clientHeight - 64);
      if (e.popup.options.maxHeight !== h) { e.popup.options.maxHeight = h; e.popup.update(); }
      box.classList.add('sg-popup-open');      // on a narrow map the zoom buttons would sit on the pop-up
    });
    map.on('popupclose', function () { box.classList.remove('sg-popup-open'); });
    // a scroll-wheel turn over the map zooms it only once the map has been clicked (the page keeps scrolling otherwise)
    map.scrollWheelZoom.disable();
    map.on('focus click', function () { map.scrollWheelZoom.enable(); });
    map.on('blur mouseout', function () { map.scrollWheelZoom.disable(); });
    return map;
  }

  function cssVar(el, n, dflt) { return getComputedStyle(el).getPropertyValue(n).trim() || dflt; }

  // Bring a marker out of its cluster and open its pop-up. (The add-on's zoomToShowLayer waits for a 'moveend' that
  // never comes when the map needs no panning, so a pin chosen from the list sometimes never opened.)
  function reveal(map, cluster, m, minZoom) {
    map.setView(m.getLatLng(), Math.max(map.getZoom(), minZoom || 11), { animate: false });
    var tries = 0;
    (function step() {
      var p = cluster.getVisibleParent(m);
      if (!p || p === m) { m.openPopup(); return; }
      if (++tries > 6) { m.openPopup(); return; }
      // clustering stops at UNCLUSTER, so this ends there at the latest
      map.setView(m.getLatLng(), Math.min(UNCLUSTER, map.getZoom() + 2), { animate: false });
      setTimeout(step, 60);            // the add-on re-clusters after the zoom
    })();
  }

  return { esc: esc, pinIcon: pinIcon, clusterIcon: clusterIcon, popupHtml: popupHtml, groups: groups,
           baseMap: baseMap, cssVar: cssVar, reveal: reveal,
           clusterOptions: clusterOptions };
})();
