// The homepage's Journeys slide (2026-12-18; tools/home_page.py, tools/journeys.py): a journey at random each time the slide
// comes up, never the same one twice running, and its route draws itself. The maps are small files of their own
// (/journeys/maps/<slug>.svg), fetched one ahead, so the homepage carries none of them. Visitors who ask their device to
// reduce motion get the finished map.
(function () {
  var slide = document.querySelector('.jn-slide'), data = document.getElementById('jn-slide-list');
  if (!slide || !data) return;
  var LIST = JSON.parse(data.textContent), SECONDS = 3.6, WAIT = 500, NS = 'http://www.w3.org/2000/svg';
  var frame = slide.querySelector('.jn-slide-map'), name = slide.querySelector('.jn-slide-name'), go = slide.querySelector('.jn-slide-go');
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var last = null, next = null, run = 0, seen = !('IntersectionObserver' in window), up = false;
  try { last = sessionStorage.getItem('trm-journey-slide'); } catch (e) {}

  function pick() {                                       // the next journey, its map already on the way
    var j;
    do { j = LIST[Math.floor(Math.random() * LIST.length)]; } while (LIST.length > 1 && j.s === last);
    last = j.s;
    next = { j: j, map: fetch('/journeys/maps/' + j.s + '.svg').then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }) };
    next.map.catch(function () {});
  }

  function show() {
    var me = ++run, n = next;
    pick();
    n.map.then(function (svg) {
      if (me !== run) return;
      try { sessionStorage.setItem('trm-journey-slide', n.j.s); } catch (e) {}
      var u = '/journeys/' + n.j.s + '.html';
      frame.innerHTML = svg;
      frame.href = name.href = go.href = u;
      name.textContent = n.j.t;
      slide.querySelector('.jn-slide-when').textContent = n.j.w;
      slide.classList.add('jn-slide-on');
      if (!still) draw(me);
    }).catch(function () {});                             // no map came: the slide keeps what it had, and its words
  }

  // Each stretch of road is uncovered by a mask, one after another, and a dot goes along it. A place's name comes up when the
  // dot reaches it. Lines that are not the traveler's own (journeys.py: those without a .jn-under) come up at the end.
  function draw(me) {
    var svg = frame.querySelector('svg'), wide = svg.getBoundingClientRect().width;
    if (!wide) return;
    var view = svg.viewBox.baseVal, unit = view.width / wide, unders = [].slice.call(svg.querySelectorAll('.jn-under'));
    var rides = unders.map(function (p) { return p.getAttribute('data-under'); });
    var legs = [].slice.call(svg.querySelectorAll('.jn-leg')), mine = legs.filter(function (p) { return rides.indexOf(p.getAttribute('data-leg')) >= 0; });
    var later = mine.length ? legs.filter(function (p) { return mine.indexOf(p) < 0; }) : [];
    if (!mine.length) mine = legs;
    function make(tag, attrs, into) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); into.appendChild(e); return e; }
    var mask = make('mask', { id: 'jn-go-mask', maskUnits: 'userSpaceOnUse', x: view.x, y: view.y, width: view.width, height: view.height }, svg);
    var parts = [], total = 0;
    mine.forEach(function (p) {
      p.getAttribute('d').split(/(?=M)/).forEach(function (d) {
        var m = make('path', { d: d, fill: 'none', stroke: '#fff', 'stroke-width': 11 * unit }, mask), len = m.getTotalLength();
        if (!len) { m.remove(); return; }
        m.setAttribute('stroke-dasharray', len + ' ' + (len + 1)); m.setAttribute('stroke-dashoffset', len);
        parts.push({ path: m, from: total, len: len }); total += len;
      });
    });
    if (!total) { mask.remove(); return; }
    var masked = mine.concat(unders);
    masked.forEach(function (p) { p.setAttribute('mask', 'url(#jn-go-mask)'); });
    later.forEach(function (p) { p.classList.add('jn-later', 'jn-later-wait'); });
    function spot(s) {
      var q = parts[parts.length - 1];
      for (var k = 0; k < parts.length; k++) if (s <= parts[k].from + parts[k].len) { q = parts[k]; break; }
      return q.path.getPointAtLength(s - q.from);
    }
    var way = []; for (var n = 0; n <= 400; n++) way.push(spot(total * n / 400));
    var marks = [].map.call(svg.querySelectorAll('.jn-marks > g'), function (g) {
      var c = g.transform.baseVal.getItem(0).matrix, best = Infinity, when = 1;
      way.forEach(function (p, n) { var off = Math.hypot(p.x - c.e, p.y - c.f); if (off < best - unit) { best = off; when = n / 400; } });
      g.classList.add('jn-mark-wait');
      return { g: g, when: best < 12 * unit ? when : 1 };
    });
    var dot = make('g', { 'class': 'jn-go' }, svg), first = way[0], start = null;
    make('circle', { 'class': 'jn-go-ring', r: 8 * unit, 'vector-effect': 'non-scaling-stroke' }, dot);
    make('circle', { 'class': 'jn-go-dot', r: 3.5 * unit }, dot);
    dot.setAttribute('transform', 'translate(' + first.x + ' ' + first.y + ')');
    function step(now) {
      if (me !== run) return;
      if (!seen) return requestAnimationFrame(step);      // it waits until the slide is on the screen
      if (start === null) start = now;
      var t = Math.min(1, Math.max(0, (now - start - WAIT) / (SECONDS * 1000))), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, s = total * e, p = spot(s);
      parts.forEach(function (q) { q.path.setAttribute('stroke-dashoffset', q.len - Math.max(0, Math.min(q.len, s - q.from))); });
      dot.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
      marks.forEach(function (m) { if (e >= m.when - .004) m.g.classList.remove('jn-mark-wait'); });
      if (t < 1) return requestAnimationFrame(step);
      masked.forEach(function (q) { q.removeAttribute('mask'); });
      later.forEach(function (q) { q.classList.remove('jn-later-wait'); });
      mask.remove(); dot.style.opacity = 0;
    }
    requestAnimationFrame(step);
  }

  function look() {                                       // site.js marks the slide that is showing with data-active
    var on = slide.hasAttribute('data-active');
    if (on && !up) show();
    up = on;
  }
  pick();
  new MutationObserver(look).observe(slide, { attributes: true, attributeFilter: ['data-active'] });
  if (window.IntersectionObserver) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; }, { threshold: .5 }).observe(frame);
  look();
})();
