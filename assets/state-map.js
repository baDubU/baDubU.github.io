// Graves by State maps (X-16, 2026-11-30). Each state's "Grave Locations" list has a map of its graves at the top
// (tools/state_maps.py writes the block, a pin button before each listed name that has GPS, and
// /data/state-graves/<state>.json: the state's outline and one pin per grave). Drawn with the site's own copy of
// Leaflet and its clustering add-on.
//   - A pin button in the list finds that grave on the map. When the map is scrolled out of sight it comes along as
//     a small floating map in the corner (a sheet along the bottom on phones); "Put the map back" or Esc returns it.
//   - Opening a pin marks that person's line in the list; its "Find in the list" scrolls to it.
//   - People buried at the same spot share one pin with a count; its pop-up lists them all.
//   - The address #sg-<n> opens grave n (the pop-up's link), so a grave can be shared.
(function () {
  var sec = document.querySelector('.sg-map[data-state]');
  if (!sec) return;
  var box = sec.querySelector('.sg-box'), frame = sec.querySelector('.sg-frame'), slot = sec.querySelector('.sg-slot');
  var dock = sec.querySelector('.sg-dock'), all = sec.querySelector('.sg-all');
  function fail(msg) { box.classList.add('failed'); box.textContent = msg; }
  if (!window.L || !L.markerClusterGroup || !window.GravePins) { fail('The map could not load. Every grave is in the list below.'); return; }
  L.Icon.Default.imagePath = '/assets/vendor/leaflet-1.9.4/images/';

  var GP = window.GravePins;
  function cssVar(n, dflt) { return GP.cssVar(sec, n, dflt); }

  var map = GP.baseMap(box, { zoomSnap: 0.25 });
  var cluster = L.markerClusterGroup(GP.clusterOptions());
  map.addLayer(cluster);
  var stateBounds = null, byId = {}, markers = [], touched = false;
  ['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach(function (ev) {
    box.addEventListener(ev, function () { touched = true; }, { passive: true });
  });

  // ------------------------------------------------------------ the person's line in the list
  var lit = null;
  function lineRange(btn) {
    // from the pin button to the next line break (or the end of its paragraph)
    var r = document.createRange();
    r.setStartBefore(btn);
    var end = null, n = btn;
    while (n && !end) {
      if (n.nextSibling) {
        n = n.nextSibling;
        if (n.nodeName === 'BR' || (n.nodeType === 1 && n.querySelector && n.querySelector('br'))) {
          end = n.nodeName === 'BR' ? n : n.querySelector('br');
        } else if (n.nodeType === 1 && n.classList && n.classList.contains('sg-pin')) {
          end = n;
        }
      } else {
        n = n.parentNode;
        if (!n || /^(P|LI|DIV|TD|ARTICLE)$/.test(n.nodeName)) { r.setEndAfter(n && n.lastChild ? n.lastChild : btn); return r; }
      }
    }
    if (end) r.setEndBefore(end);
    return r;
  }
  function mark(i) {
    if (lit) lit.classList.remove('sg-on');
    lit = document.getElementById('sg-' + i);
    if (!lit) return null;
    lit.classList.add('sg-on');
    if (window.CSS && CSS.highlights && window.Highlight) {
      try { CSS.highlights.set('sg-line', new Highlight(lineRange(lit))); } catch (e) { /* the button's own mark is enough */ }
    }
    return lit;
  }

  // ------------------------------------------------------------ floating map
  var floating = false;
  function inView(el) {
    var r = el.getBoundingClientRect();
    return r.bottom > 80 && r.top < (window.innerHeight || document.documentElement.clientHeight) - 80;
  }
  function setFloat(on) {
    if (on === floating) return;
    floating = on;
    if (on) slot.style.height = slot.offsetHeight + 'px';
    frame.classList.toggle('sg-floating', on);
    if (!on) slot.style.height = '';
    dock.hidden = !on;
    map.invalidateSize({ pan: false });     // at once: a zoom that follows must work on the new size
  }
  dock.addEventListener('click', function () { setFloat(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && floating) setFloat(false); });
  if (window.IntersectionObserver) {     // scrolled back up to the map's place: it goes home
    new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting && en.intersectionRatio > 0.6 && floating) setFloat(false); });
    }, { threshold: [0.6] }).observe(slot);
  }

  var chosen = null;       // the list line a pin was opened from (several people can share one pin)
  function show(i, fromList) {
    var m = byId[i];
    if (!m) return;
    touched = true;
    chosen = i;
    if (fromList && !inView(slot)) setFloat(true);
    map.closePopup();
    GP.reveal(map, cluster, m, 11);
  }

  // ------------------------------------------------------------ data
  fetch('/data/state-graves/' + encodeURIComponent(sec.dataset.state) + '.json').then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(function (data) {
    var line = cssVar('--accent', '#7a2e2a');
    if (data.outline && data.outline.length) {
      // the world dimmed a little outside the state, and the state's border drawn in the style's accent
      var world = [[-89, -360], [-89, 360], [89, 360], [89, -360]];
      var veil = L.polygon([world].concat(data.outline), { interactive: false, stroke: false, fillColor: cssVar('--surface', '#fffdf8'),
        fillOpacity: 0.5 }).addTo(map);
      var edge = L.polygon(data.outline, { interactive: false, color: line, weight: 2.5, opacity: 0.85, fill: false }).addTo(map);
      stateBounds = edge.getBounds();
      new MutationObserver(function () {        // a change of style recolours them
        veil.setStyle({ fillColor: cssVar('--surface', '#fffdf8') });
        edge.setStyle({ color: cssVar('--accent', '#7a2e2a') });
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    }
    GP.groups(data.pins).forEach(function (g) {
      var m = L.marker([g[0].la, g[0].lo], { icon: GP.pinIcon(g.length), title: g.map(function (p) { return p.n; }).join(', '),
                                             alt: g.length > 1 ? g.length + ' graves' : g[0].n, riseOnHover: true });
      m.bindPopup(GP.popupHtml(g, true), { maxWidth: 320, minWidth: 220, autoPanPadding: [20, 20] });
      m.on('popupopen', function () {
        // the person chosen from the list, when the pin is shared; else the pin's first person
        var i = g.some(function (p) { return String(p.i) === String(chosen); }) ? chosen : g[0].i;
        chosen = null;
        mark(i);
        if (history.replaceState) history.replaceState(null, '', '#sg-' + i);
      });
      g.forEach(function (p) { byId[p.i] = m; });
      markers.push(m);
    });
    cluster.addLayers(markers);
    var fit = stateBounds || cluster.getBounds();
    // the state, or the graves if a few lie over its line
    if (cluster.getBounds().isValid() && stateBounds) fit = L.latLngBounds(stateBounds.getSouthWest(), stateBounds.getNorthEast()).extend(cluster.getBounds());
    function fitAll() { map.invalidateSize(); map.fitBounds(fit, { padding: [12, 12] }); }
    fitAll();
    // the page may still be settling (fonts, the style's frame): fit again while nobody has moved the map
    if (window.ResizeObserver) new ResizeObserver(function () { if (!touched && !floating) fitAll(); }).observe(box);
    window.addEventListener('load', function () { if (!touched) fitAll(); });
    all.addEventListener('click', function () { map.closePopup(); fitAll(); });
    var h = /^#sg-(\d+)$/.exec(location.hash);
    if (h && byId[h[1]]) {
      mark(h[1]);
      var b = document.getElementById('sg-' + h[1]);
      if (b) b.scrollIntoView({ block: 'center' });
      show(h[1], true);
    }
  }).catch(function () { fail("Couldn't load the map. Every grave is in the list below; please reload to try again."); });

  // ------------------------------------------------------------ list → map, pop-up → list
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.sg-pin');
    if (b) { e.preventDefault(); mark(b.dataset.sg); show(b.dataset.sg, true); return; }
    var f = e.target.closest && e.target.closest('.sg-find');
    if (f) {
      e.preventDefault();
      var el = mark(f.dataset.sg);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        // keep the map at hand while reading the list, once the scroll has taken its place off the screen
        if (!floating && window.innerWidth >= 700) setTimeout(function () { if (!inView(slot)) setFloat(true); }, 700);
        el.focus({ preventScroll: true });
      }
    }
  });
})();
