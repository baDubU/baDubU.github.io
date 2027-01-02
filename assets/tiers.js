// The Era of Christian Reform (1878): zoomable print; faces glow and show their name on hover; click opens the page.
// Touch (B-216): the faces are about 5px wide on a phone, so a tap picks the nearest one. Zoomed out, the first tap zooms in
// there; after that a tap opens a card along the foot of the picture with the name and a Read more button. "Find a person": type a name, matches drop down, pick one
// (or press Enter for the first) and the picture zooms to that face.
// Placement helper: add ?edit to the address, pick a name in the list, then click the face; copy the lines shown
// into planning/tiers/tiers-people.csv (x_pct / y_pct columns) and rebuild.
(function () {
  var box = document.getElementById('tiers-viewer');
  if (!box || !window.OpenSeadragon) return;
  var tip = document.getElementById('tiers-tip'), list = document.getElementById('tiers-list'), q = document.getElementById('tiers-q');
  var EDIT = /[?&]edit\b/.test(location.search);
  var COARSE = !!window.matchMedia && matchMedia('(pointer: coarse)').matches && !EDIT;   // a finger, not a mouse
  var REACH = 32, FACE_MIN = 24, FACE_GOOD = 36;  // screen px: how near a tap must be; face width worth tapping; face width after a zoom
  if (COARSE) box.classList.add('tiers-touch');
  var RATIO = 2048 / 1853;                       // image height / width (viewport units)
  var viewer = OpenSeadragon({
    element: box, prefixUrl: '/assets/vendor/openseadragon-4.1.0/images/',
    tileSources: { type: 'image', url: '/assets/tiers/era-of-christian-reform-1878.jpg' },
    showNavigator: true, navigatorPosition: 'BOTTOM_RIGHT', maxZoomPixelRatio: 3, visibilityRatio: 0.6,
    gestureSettingsMouse: { clickToZoom: false }, gestureSettingsTouch: { clickToZoom: false, dblClickToZoom: false },
    clickTimeThreshold: COARSE ? 700 : 300, clickDistThreshold: COARSE ? 12 : 5      // a finger rests longer and slips more
  });
  // iPhone: a long press on the picture would start selecting the page's text. OpenSeadragon uses pointer events, which still come.
  viewer.canvas.addEventListener('touchstart', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function label(p) { return p.n === 'Unidentified' ? 'Unidentified' + (p.k ? ' (no. ' + p.k + ')' : '') + ': can you help?' : p.n; }
  function showTip(p, x, y) {
    tip.innerHTML = '<strong>' + esc(label(p)) + '</strong>' + (p.d ? '<span>' + esc(p.d) + '</span>' : '') +
      (p.u ? '<em>' + (p.w ? 'Click to read on Wikipedia' : 'Click to read more') + '</em>' :(p.n === 'Unidentified' ? '' : '<em>No page on this site yet</em>'));
    tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.min(window.innerWidth - w - 8, Math.max(8, x - w / 2)) + 'px';
    tip.style.top = Math.max(8, y - h - 16) + 'px';
  }
  function hideTip() { tip.hidden = true; }
  var spots = [], picked = null;
  var card = document.createElement('div');
  card.className = 'tiers-card'; card.hidden = true; card.setAttribute('role', 'status');
  box.appendChild(card);                                         // inside the viewer, so it is there in full page too
  function closeCard() { card.hidden = true; if (picked) picked.el.classList.remove('on'); picked = null; }
  function openCard(s) {
    var p = s.p;
    hideTip(); closeCard();
    picked = s; s.el.classList.add('on');
    card.innerHTML = '<div class="tiers-card-text"><strong>' + esc(label(p)) + '</strong>' + (p.d ? '<span>' + esc(p.d) + '</span>' : '') +
      (p.u || p.n === 'Unidentified' ? '' : '<em>No page on this site yet</em>') + '</div>' +
      (p.u ? '<a class="tiers-card-go" href="' + esc(p.u) + '"' + (p.w ? ' target="_blank" rel="noopener">Wikipedia' : '>Read more') + '</a>' : '') +
      '<button type="button" class="tiers-card-x" aria-label="Close">&times;</button>';
    card.hidden = false;
  }
  function clearOfCard(s) {                                      // move the picture up if the card covers the chosen face
    var vp = viewer.viewport, y = vp.pixelFromPoint(new OpenSeadragon.Point(s.cx, s.cy + s.r)).y;
    var over = y + 12 - (box.clientHeight - card.offsetHeight);
    if (over > 0) vp.panBy(vp.deltaPointsFromPixels(new OpenSeadragon.Point(0, over)));
  }
  card.addEventListener('click', function (e) { if (e.target.closest('.tiers-card-x')) closeCard(); });
  function tapAt(ev) {
    var b = viewer.canvas.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top, vp = viewer.viewport;
    var best = null, dist = Infinity;
    spots.forEach(function (s) {
      var c = vp.pixelFromPoint(new OpenSeadragon.Point(s.cx, s.cy), true), d = Math.hypot(c.x - x, c.y - y);
      if (d < dist) { dist = d; best = s; }
    });
    if (!best) return;
    var face = vp.deltaPixelsFromPoints(new OpenSeadragon.Point(2 * best.r, 0), true).x;
    if (dist > Math.max(REACH, face)) { closeCard(); return; }
    if (face < FACE_MIN) {                                       // too small to tell apart: bring this group up close
      closeCard();
      var w = 2 * best.r * vp.getContainerSize().x / FACE_GOOD, h = w / vp.getAspectRatio();
      var at = vp.pointFromPixel(new OpenSeadragon.Point(x, y), true);
      vp.fitBounds(new OpenSeadragon.Rect(at.x - w / 2, at.y - h / 2, w, h));
      return;
    }
    openCard(best); clearOfCard(best);
  }
  viewer.addHandler('canvas-click', function (e) {
    if (!EDIT && e.quick && e.originalEvent.pointerType === 'touch') tapAt(e.originalEvent);
  });
  fetch('/data/tiers.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (data) {
    viewer.addOnceHandler('open', function () {
      data.forEach(function (p, i) {
        var el = document.createElement('div');
        el.className = 'tiers-spot' + (p.u ? ' has-page' : '');
        el.setAttribute('aria-label', label(p) + (p.d ? ', ' + p.d : ''));
        var r = p.r / 100, cx = p.x / 100, cy = p.y / 100 * RATIO;
        viewer.addOverlay({ element: el, location: new OpenSeadragon.Rect(cx - r, cy - r, 2 * r, 2 * r) });
        var rect = function () { return el.getBoundingClientRect(); };
        new OpenSeadragon.MouseTracker({
          element: el,
          enterHandler: function (e) { if (e.pointerType === 'touch') return; el.classList.add('on'); var b = rect(); showTip(p, b.left + b.width / 2, b.top); },
          leaveHandler: function (e) { if (e.pointerType === 'touch') return; el.classList.remove('on'); hideTip(); },   // B-103: exitHandler is deprecated
          clickHandler: function (e) {
            if (EDIT) return;
            if (e.pointerType === 'touch') { if (e.quick) tapAt(e.originalEvent); return; }   // a touch screen that also has a mouse
            if (p.u && p.w) window.open(p.u, '_blank', 'noopener');   // Wikipedia: new tab, keep the picture open
            else if (p.u) location.href = p.u;
          }
        });
        spots.push({ p: p, el: el, cx: cx, cy: cy, r: r, i: i });
      });
      drawList('');
    });
  }).catch(function () {                                        // B-36: say so instead of leaving the faces silently dead
    var m = document.createElement('p');
    m.className = 'tiers-note'; m.setAttribute('role', 'alert');
    m.textContent = "Couldn't load the names for this picture. Please reload.";
    box.parentNode.parentNode.insertBefore(m, box.parentNode);
    q.disabled = true; q.placeholder = 'Names unavailable';
  });
  function drawList(term) {
    term = term.trim().toLowerCase();
    if (!term && !EDIT) { list.innerHTML = ''; return; }        // no standing list: names show only while searching
    var items = spots.filter(function (s) { return !term || (s.p.n + ' ' + s.p.as_).toLowerCase().indexOf(term) >= 0; })
      .sort(function (a, b) { return (a.p.n === 'Unidentified') - (b.p.n === 'Unidentified') || a.p.n.replace(/^\W+/, '').localeCompare(b.p.n.replace(/^\W+/, '')); });
    if (!EDIT) items = items.slice(0, 12);
    list.innerHTML = items.map(function (s) {
      return '<li><button type="button" data-i="' + s.i + '">' + esc(label(s.p)) + (s.p.d ? ' <span>' + esc(s.p.d) + '</span>' : '') + '</button></li>';
    }).join('');
  }
  var editTarget = null, edits = {};
  list.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var s = spots[+b.dataset.i];
    if (!EDIT) { q.value = s.p.n === 'Unidentified' ? '' : s.p.n; setTimeout(function () { list.innerHTML = ''; }, 0); }
    list.querySelectorAll('button.sel').forEach(function (x) { x.classList.remove('sel'); }); b.classList.add('sel');
    if (EDIT) { editTarget = s; }
    viewer.viewport.fitBounds(new OpenSeadragon.Rect(s.cx - s.r * 7, s.cy - s.r * 5, s.r * 14, s.r * 10));
    spots.forEach(function (o) { o.el.classList.remove('on', 'flash'); });
    s.el.classList.add('flash');
    if (COARSE) { q.blur(); openCard(s); return; }                // put the keyboard away and show the card
    setTimeout(function () { var r = s.el.getBoundingClientRect(); showTip(s.p, r.left + r.width / 2, r.top); }, 900);
  });
  q.addEventListener('input', function () { drawList(q.value); });
  q.addEventListener('keydown', function (e) {                   // Enter: go to the first match
    if (e.key === 'Enter') { var first = list.querySelector('button'); if (first) { e.preventDefault(); first.click(); } }
    if (e.key === 'Escape') { q.value = ''; drawList(''); }
  });
  document.addEventListener('click', function (e) {              // close the matches when clicking elsewhere
    if (!EDIT && !e.target.closest('.tiers-side')) list.innerHTML = '';
  });
  viewer.addHandler('canvas-drag', hideTip);
  viewer.addHandler('animation', hideTip);
  if (EDIT) {
    var out = document.createElement('textarea');
    out.className = 'tiers-edit'; out.rows = 6; out.readOnly = true;
    out.placeholder = 'Edit mode: pick a name in the list, then click the face. Lines to paste into tiers-people.csv appear here.';
    list.parentNode.appendChild(out);
    viewer.addHandler('canvas-click', function (e) {
      if (!editTarget || !e.quick) return;
      e.preventDefaultAction = true;
      var pt = viewer.viewport.pointFromPixel(e.position);
      var xp = (pt.x * 100).toFixed(3), yp = (pt.y / RATIO * 100).toFixed(3), s = editTarget;
      s.cx = pt.x; s.cy = pt.y;
      viewer.updateOverlay(s.el, new OpenSeadragon.Rect(s.cx - s.r, s.cy - s.r, 2 * s.r, 2 * s.r));
      edits[s.p.as_ + '|' + s.p.k] = s.p.as_ + ' (label ' + (s.p.k || '-') + '): x_pct=' + xp + ', y_pct=' + yp;
      out.value = Object.keys(edits).map(function (k) { return edits[k]; }).join('\n');
    });
  }
})();
