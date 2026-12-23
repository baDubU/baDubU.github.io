// Journeys (/journeys/<name>.html, 2026-12-12; tools/journeys.py): the page arrives with the map drawn and the whole
// story under it. This shows one stop at a time beside the map, moves the traveler (a glowing dot) along the trail and follows it, keeps
// the trail log, and puts the stop in the address (#memphis), so a stop can be linked and Back works. The chips are the
// People page's: Start · Who They Were (where the journey has it) · the chapters · The Company · What They Read · Full Text (every stop; the map follows the reading).
(function () {
  var root = document.getElementById('jn'), dataEl = document.getElementById('jn-data'), svg = document.getElementById('jn-svg');
  if (!root || !dataEl || !svg) return;
  var D = JSON.parse(dataEl.textContent), W = 1000, H = 760;
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, box) { return Array.prototype.slice.call((box || document).querySelectorAll(sel)); };
  var calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var stops = D.stops, byId = {}, marks = {}, controls = document.querySelector('.jn-controls');
  var kinds = {}, close = {}, Z = D.zoom || 1, U = Math.min(1, Z);                                   // Z: the camera's distances, for a map that draws a mile smaller
  D.chapters.forEach(function (c) { kinds[c.id] = c.k; close[c.id] = c.close || 270; });
  stops.forEach(function (s, i) { s.i = i; s.k = kinds[s.ch]; byId[s.id] = s; });
  var groups = all('.jn-mk', svg).map(function (g) {
    var m = { el: g, x: +g.getAttribute('data-x'), y: +g.getAttribute('data-y') };
    if (g.hasAttribute('data-stop')) { m.stop = g.getAttribute('data-stop'); marks[m.stop] = m; }
    if (g.hasAttribute('data-legs')) m.way = g.getAttribute('data-legs').split(' ');                 // a small dot: a place on the way, with no stop of its own
    m.side = g.getAttribute('data-at') || 'e';
    return m;
  });
  var you = $('jn-you'), log = $('jn-log'), navs = all('.jn-nav', root), panels = {}, stage = svg.parentNode, zoomBar = stage.querySelector('.jn-zoom');
  ['who-they-were', 'company', 'what-they-read'].forEach(function (k) { if ($(k)) panels[k] = $(k); });      // the pages without the map; a journey with no books has one
  function panel(name) { Object.keys(panels).forEach(function (k) { panels[k].hidden = !(view === 'story' || k === name); }); }
  // the pieces of line the traveler goes along, in story order, one per stop to stop; spot[stop] is how far along all
  // of them a stop is. Between two rides there is a step of 1, so the dot is put down at the next ride and does not glide to it.
  // run: the same pieces whole, to move along. A road gone over twice is drawn once, so a piece may show only part of itself, or nothing.
  var legs = [], run = [], spot = {}, starts = [], lens = [], order = [], end = 0;
  (D.rides || [D.train]).forEach(function (k) {
    all('.jn-leg[data-leg="' + k + '"]', svg).forEach(function (p, i) {
      var a = p.getAttribute('data-from'), b = p.getAttribute('data-to'), way = p.getAttribute('data-way'), w = p, n;
      if (way) { w = document.createElementNS('http://www.w3.org/2000/svg', 'path'); w.setAttribute('d', way); }
      n = w.getTotalLength();
      if (!i && legs.length) end += 1;
      if (a && !(a in spot)) spot[a] = end;                                             // a shared road may begin before the first stop: no name there
      if (D.count.indexOf(k) >= 0) { if (a && !order.length) order.push(a); if (b) order.push(b); }
      legs.push(p); run.push(w); starts.push(end); lens.push(n); end += n; if (b) spot[b] = end;
    });
  });
  var last = order[order.length - 1];

  var key = document.querySelector('.jn-key');
  if (key) key.querySelector('summary').addEventListener('click', function () { key = null; });      // the reader's own choice holds
  var cur = '', view = 'stop', box = { x: 0, y: 0, w: W }, goal = null, at = 0, frame = 0;

  // ---- the camera: a box on the map, always the shape of the picture; markers and lettering keep their size on screen
  function ratio() { var b = svg.getBoundingClientRect(); return b.width ? b.height / b.width : H / W; }
  function look(b) {
    box = b;
    var h = b.w * ratio(), k = b.w / (svg.clientWidth || W);
    svg.setAttribute('viewBox', b.x.toFixed(3) + ' ' + b.y.toFixed(3) + ' ' + b.w.toFixed(3) + ' ' + h.toFixed(3));
    svg.style.setProperty('--jn-k', k.toFixed(4));                                                 // map units to a pixel: roads that share a trail are drawn side by side
    svg.style.setProperty('--jn-g', Math.min(1, b.w / (270 * Z)).toFixed(3));                    // the little trees and hills do not grow into big ones
    groups.forEach(function (m) { m.el.setAttribute('transform', 'translate(' + m.x + ' ' + m.y + ') scale(' + k.toFixed(4) + ')'); });
    place(at, k);
  }
  function place(d, k) {
    if (!legs.length) return;
    at = d;
    var i = 0;
    while (i < legs.length - 1 && d >= starts[i + 1] - .01 * U && (d > starts[i] + lens[i] + .01 * U || lens[i + 1] > .5 * U)) i++;
    var m = Math.min(lens[i], Math.max(0, d - starts[i]));
    var p = run[i].getPointAtLength(m), s = k || box.w / (svg.clientWidth || W);
    you.setAttribute('transform', 'translate(' + p.x.toFixed(3) + ' ' + p.y.toFixed(3) + ') scale(' + s.toFixed(4) + ')');
  }
  function fit(list, min, pad) {
    var at = list.map(function (p) { return p.x == null ? marks[p] : p; }), xs = at.map(function (p) { return p.x; }), ys = at.map(function (p) { return p.y; }), r = ratio();
    var x1 = Math.min.apply(0, xs), x2 = Math.max.apply(0, xs), y1 = Math.min.apply(0, ys), y2 = Math.max.apply(0, ys);
    pad = Math.max(pad, (x2 - x1) * 44 / Math.max(200, (svg.clientWidth || W) - 88));                                                // room for the dot and its glow when the two ends are far apart
    var f = Math.min(.2, 56 / ((svg.clientWidth || W) * r));                             // the strip the zoom buttons take at the top
    var w = Math.max(min, x2 - x1 + 2 * pad, (y2 - y1 + 2 * pad * .8) / (r * (1 - f)));
    return { x: (x1 + x2 - w) / 2, y: (y1 + y2) / 2 - w * r * (1 + f) / 2, w: w };
  }
  // ---- several trips on one map (journey.json "trips"): only the one being told is drawn, and the start shows those marked "start"
  function tripOf(s) { return D.trips && s ? D.trips[s.tr] : null; }
  function also(s, x) { return (D.trips[s.tr].also || []).indexOf(x.id) >= 0; }                         // a stop of another trip where this one began
  function legsOf(s) {
    if (s) return tripOf(s).legs;
    return D.trips.reduce(function (a, t) { return t.start ? a.concat(t.legs) : a; }, []);
  }
  function showTrip(s) {
    if (!D.trips) return;
    var on = legsOf(s);
    svg.classList.toggle('jn-roads', on.length > 1);
    all('.jn-legs path', svg).forEach(function (p) { p.classList.toggle('jn-off', on.indexOf(p.getAttribute('data-leg') || p.getAttribute('data-under')) < 0); });
    var ends = {};                                                 // a stop of another trip where one of these lines begins or ends: no line stops at nothing
    all('.jn-leg:not(.jn-off)', svg).forEach(function (p) { ends[p.getAttribute('data-from')] = ends[p.getAttribute('data-to')] = 1; });
    stops.forEach(function (x) { marks[x.id].el.classList.toggle('jn-off', !ends[x.id] && (s ? x.tr !== s.tr && !also(s, x) : !D.trips[x.tr].start)); });
    groups.forEach(function (m) { if (m.way) m.el.classList.toggle('jn-off', !m.way.some(function (k) { return on.indexOf(k) >= 0; })); });
    road = null;                                                   // the names keep clear of the lines that show
  }
  function reach(keys) {                                           // the corners of what these lines cover
    var b = [1e9, 1e9, -1e9, -1e9];
    all('.jn-leg', svg).forEach(function (p) {
      if (keys.indexOf(p.getAttribute('data-leg')) < 0 || !p.getTotalLength()) return;
      for (var i = 0, n = p.getTotalLength(); i <= 12; i++) { var q = p.getPointAtLength(n * i / 12); b = [Math.min(b[0], q.x), Math.min(b[1], q.y), Math.max(b[2], q.x), Math.max(b[3], q.y)]; }
    });
    return [{ x: b[0], y: b[1] }, { x: b[2], y: b[3] }];
  }
  function ids(ch) { return stops.filter(function (s) { return s.ch === ch; }).map(function (s) { return s.id; }); }
  function whole() { return fit(stops.map(function (s) { return s.id; }), 600 * Z, 50 * Z); }
  function frameFor(id) {
    var s = byId[id], near, t = tripOf(s);
    if (D.trips && (!s || t.whole)) return fit(reach(legsOf(s)), 300 * Z, 46 * Z);
    if (t && t.frame) return fit(t.frame, close[s.ch] * Z, close[s.ch] / 4.5 * Z);
    if (!s && run.length) return fit(reach(D.open), 400 * Z, Math.max(46 * Z, 30));                    // the start: every line, or those the card shows (card_legs)
    if (!s || s.many) return fit(order.length ? order : stops.map(function (x) { return x.id; }), 400 * Z, Math.max(70 * Z, 75));   // many: it happened all along the road
    if (s.k === 'trail' || id in spot) {
      near = [stops[s.i - 1], s, stops[s.i + 1]].filter(function (x) { return x && (x.k === 'trail' || x.id in spot) && x.k === s.k && x.tr === s.tr; });
      return fit(near.map(function (x) { return x.id; }), close[s.ch] * Z, close[s.ch] / 4.5 * Z);
    }
    if (s.k === 'after' && order.length) return fit([last, id], 430 * Z, 90 * Z);
    return fit([id].concat(order.length ? [order[0]] : []), 430 * Z, 90 * Z);
  }
  function seat(on) { you.classList.toggle('jn-on', on); svg.classList.toggle('jn-with', on); }      // the dot shows at a stop on the line, and only there
  function move(to, d) {                                           // the camera and the dot go together
    cancelAnimationFrame(frame); names(to);
    var from = box, d0 = at, far = Math.abs(d - d0), ms = calm ? 0 : Math.min(3200, far > 1.5 * U ? 1300 + far * 5 / Z : 900), t0 = 0;
    goal = to;
    if (!ms || !svg.clientWidth) { goal = null; at = d; look(to); you.classList.remove('jn-roll'); return; }
    you.classList.toggle('jn-roll', far > 1.5 * U);
    (function step(now) {
      if (!t0) t0 = now || performance.now();
      var t = Math.min(1, ((now || t0) - t0) / ms), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      at = d0 + (d - d0) * e;
      look({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e });
      if (t < 1) frame = requestAnimationFrame(step); else { goal = null; you.classList.remove('jn-roll'); }
    })();
  }

  // ---- names: each stop's name goes on the side of its dot where there is room (its own side first, then the others), in
  // order of importance; a name with no room is left off until the map comes closer, and so is a region or river name
  // that a stop's name or the traveler would cover
  var SIDES = { e: [13, 5, 'start'], w: [-13, 5, 'end'], ne: [12, -8, 'start'], se: [12, 20, 'start'], nw: [-12, -8, 'end'], sw: [-12, 20, 'end'], s: [0, 25, 'middle'], n: [0, -14, 'middle'] };
  var road = null;
  function through(r, b, k) {                                      // how much of the road, in pixels, runs through a name's box
    if (!road) {
      road = [];
      all('.jn-legs .jn-leg:not(.jn-off)', svg).forEach(function (p) {
        var m, x = 0, y = 0, re = /([MCL])([^MCL]+)/g, d = p.getAttribute('d');
        while ((m = re.exec(d))) {
          var v = m[2].trim().split(/[ ,]+/).map(Number), n = v.length, ex = v[n - 2], ey = v[n - 1], i, t, u, px = x, py = y, qx, qy;
          if (m[1] === 'L') road.push([x, y, ex, ey]);
          if (m[1] === 'C') for (i = 1; i < 5; i++) {
            t = i / 4; u = 1 - t;
            qx = u * u * u * x + 3 * u * u * t * v[0] + 3 * u * t * t * v[2] + t * t * t * ex; qy = u * u * u * y + 3 * u * u * t * v[1] + 3 * u * t * t * v[3] + t * t * t * ey;
            road.push([px, py, qx, qy]); px = qx; py = qy;
          }
          x = ex; y = ey;
        }
      });
    }
    var sum = 0, x1 = r[0] / k + b.x, y1 = r[1] / k + b.y, x2 = r[2] / k + b.x, y2 = r[3] / k + b.y;
    road.forEach(function (s) {
      if ((s[0] < x1 && s[2] < x1) || (s[0] > x2 && s[2] > x2) || (s[1] < y1 && s[3] < y1) || (s[1] > y2 && s[3] > y2)) return;
      var a = 0, c = 1, dx = s[2] - s[0], dy = s[3] - s[1];
      [[-dx, s[0] - x1], [dx, x2 - s[0]], [-dy, s[1] - y1], [dy, y2 - s[1]]].forEach(function (e) {
        if (!e[0]) { if (e[1] < 0) c = -1; return; }
        var q = e[1] / e[0];
        if (e[0] < 0) a = Math.max(a, q); else c = Math.min(c, q);
      });
      if (c > a) sum += (c - a) * Math.sqrt(dx * dx + dy * dy) * k;
    });
    return sum;
  }
  function names(b) {
    var k = (svg.clientWidth || W) / b.w, wide = svg.clientWidth || W, high = wide * ratio(), taken = [], said = [];
    var hit = function (r) { return taken.some(function (o) { return r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]; }); };
    var at = function (m) { return { x: (m.x - b.x) * k, y: (m.y - b.y) * k }; };
    var seen = groups.filter(function (m) { return (m.stop || m.way) && !m.el.classList.contains('jn-off') && getComputedStyle(m.el).display !== 'none'; });
    var named = seen.filter(function (m) { return m.way || m.el.classList.contains('jn-inview') || m.el.classList.contains('jn-here'); });
    groups.forEach(function (m) { if (m.stop && named.indexOf(m) < 0) m.el.querySelector('.jn-label').style.display = ''; });      // the names of the last view are put away
    var rank = function (m) { return (m.el.classList.contains('jn-here') ? 0 : m.way ? 3 : m.el.classList.contains('jn-major') ? 1 : 2); };
    taken.push([wide - 180, 0, wide, 50]);                                             // the zoom buttons
    seen.forEach(function (m) { var c = at(m), n = m.way || named.indexOf(m) < 0 ? 5 : 8; taken.push([c.x - n, c.y - n, c.x + n, c.y + n]); });
    var on = you.classList.contains('jn-on') && marks[cur in spot ? cur : order[0]];        // the stop the dot is at
    if (on) {
      var oc = at(on), w = on.el.querySelector('.jn-label').textContent.trim() ? 14 : 30;   // a stop with no name of its own: keep the others' names off it, or one reads as its name
      taken.push([oc.x - w, oc.y - w + 4, oc.x + w, oc.y + w - 4]);
    }
    named.sort(function (p, q) { return rank(p) - rank(q); }).forEach(function (m) {
      var tx = m.el.querySelector('.jn-label'), n, c = at(m), here = m.el.classList.contains('jn-here'), done = false;
      if (said.some(function (o) { return o.t === tx.textContent && Math.abs(o.x - c.x) < 60 && Math.abs(o.y - c.y) < 60; })) { tx.style.display = 'none'; return; }   // the story comes back to this place: one name is enough
      tx.style.display = 'inline';
      n = tx.getComputedTextLength() || tx.textContent.length * 7.5;
      (here ? [0, 1] : [0]).some(function (over) {                                      // this stop's own name may cover another
       var best = null;                                                                // of the sides with room, the one where the least of the road runs under the name
       [m.side].concat(Object.keys(SIDES)).some(function (s, i) {
        var o = SIDES[s], far = m === on ? 5 : 0; if (far) o = [o[0] + far * Math.sign(o[0]), o[1] + (o[0] ? 0 : far * Math.sign(o[1])), o[2]];      // clear of the dot
        var x = c.x + o[0] - (o[2] === 'end' ? n : o[2] === 'middle' ? n / 2 : 0), r = [x - 3, c.y + o[1] - 13, x + n + 3, c.y + o[1] + 4];
        if (r[0] < 2 || r[2] > wide - 2 || r[1] < 2 || r[3] > high - 2 || (!over && hit(r))) return false;
        var under = through(r, b, k) + (i ? 5 : 0);
        if (!best || under < best.u - 1) best = { u: under, o: o, r: r };
        return under <= (i ? 5 : 0);
       });
       if (!best || m.way && best.u > 12) return false;
       tx.setAttribute('x', best.o[0]); tx.setAttribute('y', best.o[1]); tx.setAttribute('text-anchor', best.o[2]);
       taken.push(best.r);
       return (done = true);
      });
      if (!done && here) {                                                              // a long name on a small map: under the dot, kept inside the edges
        tx.setAttribute('x', Math.max(4 - c.x, Math.min(wide - 4 - n - c.x, -n / 2)).toFixed(1)); tx.setAttribute('y', m === on ? 30 : 25); tx.setAttribute('text-anchor', 'start');
      }
      if (!done && !here) tx.style.display = 'none'; else said.push({ t: tx.textContent, x: c.x, y: c.y });
    });
    groups.forEach(function (m) {                                                       // region and river names
      var tx = m.stop || m.way ? null : m.el.querySelector('text'), c = at(m), n, turn = /rotate\((-?\d+)/.exec(tx && tx.getAttribute('transform') || ''), a = turn ? turn[1] * Math.PI / 180 : 0;
      if (!tx) return;                                                                  // a stop, or one of the small rings (halts)
      tx.style.display = '';                                                            // a hidden name measures nothing
      n = tx.getComputedTextLength() / 2;
      var dx = Math.abs(Math.cos(a)) * n + 7, dy = Math.abs(Math.sin(a)) * n + 7, parts = 5, clash = false, cut = 0, i, px, py;
      for (i = 0; i < parts; i++) {                                                      // along the name, so a slanted one is not judged by its corners
        px = c.x + Math.cos(a) * n * (2 * i / (parts - 1) - 1); py = c.y + Math.sin(a) * n * (2 * i / (parts - 1) - 1) - 4;
        if (hit([px - n / parts - 3, py - 7, px + n / parts + 3, py + 7])) clash = true;
        cut += through([px - n / parts, py - 3, px + n / parts, py + 3], b, k);
      }
      if (cut > 9 && (turn || tx.classList.contains('jn-t-river'))) clash = true;                // half a river's name under the road is no name
      if (c.x - dx < 0 || c.x + dx > wide || c.y - dy < 0 || c.y + dy > high) clash = true;
      tx.style.display = clash ? 'none' : '';
      if (clash) return;
      var own = [c.x - dx + 7, c.y - dy, c.x + dx - 7, c.y + dy];
      if (!turn && !tx.classList.contains('jn-t-river')) {                                // a road through the name of a state or a sea: the nearest clear place, if there is one close by
        var up = tx.classList.contains('jn-t-big') ? 17 : 13, moves = tx.classList.contains('jn-t-sea') ? [[0, -16], [0, 16], [0, -30], [0, 30], [0, 46], [0, -46], [20, 0], [-20, 0]]
          : [[0, -13], [0, 13], [-18, 0], [18, 0], [0, -22], [0, 22], [-18, -13], [18, -13], [-18, 13], [18, 13]];
        var put = function (o) { return [c.x + o[0] - n - 3, c.y + o[1] - up, c.x + o[0] + n + 3, c.y + o[1] + 4]; }, to = [0, 0];
        if (through(put(to), b, k) > 8) moves.some(function (o) {
          var r = put(o);
          if (r[0] < 2 || r[2] > wide - 2 || r[1] < 2 || r[3] > high - 2 || hit(r) || through(r, b, k) > 0) return false;
          to = o; own = r;
          return true;
        });
        tx.setAttribute('x', to[0]); tx.setAttribute('y', to[1]);
      }
      taken.push(own);
    });
  }

  // ---- what is shown
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function nextOf(s) { return s ? stops[s.i + 1] : stops[0]; }
  function placeOf(s) { return s.l || s.p; }                                   // a stop with no label on a crowded map goes by its place
  function trailLog(s) {
    log.hidden = !s || !!panels[view];
    if (!s) return;
    log.textContent = '';
    var dl = el('dl'), n = nextOf(s);
    function row(a, b, c) { dl.append(el('dt', c, a), el('dd', c, b)); }
    row('Date', s.d, 'jn-twice'); row('Place', s.p, 'jn-twice');              // also over the story, so left out on phones
    if (s.m != null && s.k === 'trail') {
      var lost = s.c === 'unknown';                                                  // nobody wrote down where, so no miles
      while (n && n.k === 'trail' && (n.m == null || n.c === 'unknown')) n = nextOf(n);   // a stop off the road, or at no known place, is not the next landmark on it
      row(D.gone, lost ? 'Not recorded' : s.m ? D.far.replace('{m}', s.m.toLocaleString('en-US')).replace('{from}', placeOf(byId[order[0]])) : D.zero);
      if (n && n.k === 'trail') row('Next landmark', lost ? placeOf(n) : placeOf(n) + (n.later ? ', on a later trip' : n.m > s.m + 4 ? ', about ' + (n.m - s.m).toLocaleString('en-US') + ' miles' : ', close by'));
      else row('Next landmark', D.end);
      log.append(dl);
      if (lost) { log.classList.remove('jn-twice'); return; }
      var bar = el('div', 'jn-bar'), fill = el('i');
      bar.setAttribute('aria-hidden', 'true');
      order.forEach(function (id) { if (byId[id].c === 'unknown') return; var t = el('b'); t.style.left = (100 * (byId[id].m || 0) / D.total) + '%'; bar.append(t); });
      fill.style.width = (100 * s.m / D.total) + '%'; bar.append(fill);
      log.append(bar);
    } else log.append(dl);
    log.classList.toggle('jn-twice', !dl.querySelector(':not(.jn-twice)'));
  }
  // the stop's wide picture stands under the map, the next one is fetched ahead; in Full Text each stays with its stop
  var shelf = $('jn-view'), left = root.querySelector('.jn-left');
  function wide(s) { return s ? $(s.id).querySelector('.jn-wide') : null; }
  function picture(s) {
    var f = view === 'stop' ? wide(s) : null, n = wide(nextOf(s));
    shelf.textContent = ''; shelf.hidden = !f;
    if (f) { f = f.cloneNode(true); f.querySelector('img').loading = 'eager'; shelf.appendChild(f); }
    if (n) new Image().src = n.querySelector('img').src;
    settle();
  }
  // beside the story the map stays in sight; where map and picture together are taller than the window, the page scrolls to the picture's foot first
  function settle() { left.style.setProperty('--jn-top', Math.min(12, window.innerHeight - left.offsetHeight - 12) + 'px'); }
  if (window.ResizeObserver) new ResizeObserver(settle).observe(left);
  function buttons(s) {
    navs.forEach(function (n) {                                                         // the same pair above and below the story
      n.hidden = view !== 'stop';
      n.querySelector('.jn-prev').disabled = !s; n.querySelector('.jn-next').disabled = !nextOf(s);
    });
  }
  function step(way) {                                                                  // one stop on, or one back; false when there is none
    var s = byId[cur], to = way > 0 ? nextOf(s) : s ? stops[s.i - 1] || { id: 'start' } : null;
    if (to) go(to.id, { push: 1, scroll: 1, focus: 1 });
    return !!to;
  }
  function press(name) { all('.pp-chips button', controls).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-set') === name)); }); }
  function go(id, o) {
    o = o || {};
    var s = byId[id], before = byId[cur];
    if (!s) id = 'start';
    cur = id;
    if (!o.keep) view = 'stop';
    root.hidden = false; panel('');
    root.classList.toggle('jn-all', view === 'story');
    all('.jn-stop').forEach(function (x) { x.classList.toggle('jn-shown', x.id === id); });
    Object.keys(marks).forEach(function (k) {
      var m = marks[k].el, x = byId[k], big = m.classList.contains('jn-major');
      m.classList.toggle('jn-here', k === id);
      if (D.trips) m.classList.toggle('jn-inview', s ? also(s, x) || x.tr === s.tr && (big || Math.abs(x.i - s.i) < 2) : big);
      else m.classList.toggle('jn-inview', s ? x.ch === s.ch || (s.k === 'after' && k === last) || (s.k === 'trail' && x.k === 'trail' && Math.abs(x.i - s.i) < 2) : x.k === 'trail' && big);
    });
    svg.classList.toggle('jn-many', !!(s && s.many));
    if (marks[id]) svg.querySelector('.jn-marks').appendChild(marks[id].el);          // on top of its neighbours
    var more = s && stops.some(function (x) { return x.i > s.i && x.id in spot && spot[x.id] > (spot[id] || 0); }), prior = s && stops.filter(function (x) { return x.i < s.i && x.id in spot; }).pop();
    var past = s && s.k === 'after' && !more;                          // after the journey, every line is behind the traveler, unless the roads go on (Raccoon Smith rode for forty years more)
    var d = id in spot ? spot[id] : past ? end : s && s.k === 'after' && prior ? spot[prior.id] : s && s.k === 'trail' ? at : spot[order[0]] || 0;      // a stop away from the road: the dot waits, unseen, where it was
    var onRoad = !s ? !!order.length : id in spot;                     // before the road, after it, or away from it: the stop's own ring marks the place
    showTrip(s);
    var trip = tripOf(s), fresh = trip && before && before.tr !== s.tr && id in spot;
    if (trip) {
      past = !!trip.done;
      if (fresh) legs.some(function (p, i) { if (trip.legs.indexOf(p.getAttribute('data-leg')) < 0) return false; at = starts[i]; return true; });   // a new trip begins at its own beginning
    }
    legs.forEach(function (p, i) { if (trip && trip.legs.indexOf(p.getAttribute('data-leg')) < 0) { p.classList.remove('jn-done'); return; } p.classList.toggle('jn-done', !!s && (past || ((id in spot || s.k === 'after') && starts[i] + lens[i] <= d + .01 * U))); });
    seat(onRoad);
    if (!fresh && trip && before && before.tr !== s.tr) at = d;
    if (o.still || !before && !o.push) { at = d; look(frameFor(id)); names(box); } else move(frameFor(id), d);
    if (key && root.clientWidth >= 820) key.open = !s;                               // on a wide screen the start has room for the key
    trailLog(s); buttons(s); picture(s);
    press(view === 'story' ? 'story' : s ? s.ch : 'start');
    $('jn-go').value = s ? id : '';
    if (o.push) history.pushState(null, '', s ? '#' + id : location.pathname + location.search);
    if (o.scroll) {
      var top = root.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * .5) window.scrollBy({ top: top - 8, behavior: calm ? 'auto' : 'smooth' });
    }
    if (o.focus) { var h = document.querySelector('#' + id + ' h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  }
  var watcher = null;
  function unwatch() { if (watcher) window.removeEventListener('scroll', watcher); watcher = null; }
  function show(name) {
    unwatch();
    if (!cur) cur = 'start';                                       // the address opened this view itself
    if (panels[name]) {
      view = name; root.hidden = true; panel(name); press(name);
      history.pushState(null, '', '#' + name);
    } else if (name === 'story') {
      view = 'story'; go(cur === 'start' ? stops[0].id : cur, { keep: 1 });
      history.pushState(null, '', '#story');
      var due = 0;                                                  // the map follows the reading: the stop at two fifths of the window
      watcher = function () {
        if (due) return;
        due = setTimeout(function () {
          due = 0;
          if (view !== 'story') return;
          var line = window.innerHeight * .4, now = stops[0].id;
          stops.forEach(function (s) { if ($(s.id).getBoundingClientRect().top <= line) now = s.id; });
          if (now !== cur) go(now, { keep: 1 });
        }, 150);
      };
      window.addEventListener('scroll', watcher, { passive: true });
    } else if (name === 'start') go('start', { push: 1 });
    else go(ids(name)[0], { push: 1 });
  }
  function fromAddress() {
    var h = location.hash.slice(1);
    try { h = decodeURIComponent(h); } catch (e) { h = ''; }                              // a mangled address opens the start
    if (panels[h] || h === 'story') { var was = history.pushState; history.pushState = function () {}; show(h); history.pushState = was; }
    else if (/^chapter-/.test(h) && ids(h.slice(8))[0]) go(ids(h.slice(8))[0], {});      // a search result can open a chapter
    else if (byId[h]) go(h, {}); else if (!h || h === 'start' || !cur) {
      go('start', {});
      if ($(h)) $(h).scrollIntoView();                                                   // an address farther down the page, the list of sources for one
    }
  }

  // ---- hooks
  controls.hidden = false; zoomBar.hidden = false; root.classList.add('jn-live');
  all('.pp-chips button', controls).forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-set')); }); });
  navs.forEach(function (n) {
    n.querySelector('.jn-prev').addEventListener('click', function () { step(-1); });
    n.querySelector('.jn-next').addEventListener('click', function () { step(1); });
  });
  $('jn-go').addEventListener('change', function () { if (this.value) { unwatch(); go(this.value, { push: 1 }); } });
  var ride = $('jn-ride');
  function riding() { root.classList.toggle('jn-no-ride', !ride.checked); }
  if (ride) { riding(); ride.addEventListener('change', function () { riding(); names(box); }); }
  all('[data-go]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); unwatch(); go(b.getAttribute('data-go'), { push: 1, scroll: 1, focus: 1 }); }); });
  svg.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.jn-stopmk');
    if (!a) return;
    e.preventDefault();
    if (!dragged) go(a.getAttribute('data-stop'), { push: 1, keep: view === 'story' });
    if (view === 'story') $(cur).scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  });
  all('.jn-stopmk a', svg).forEach(function (a) { a.setAttribute('tabindex', '-1'); });       // Go to and Next are the keyboard's way
  zoomBar.addEventListener('click', function (e) {
    var t = e.target.closest('[data-zoom]'), z = t && t.getAttribute('data-zoom'), r = ratio();
    if (!z) return;
    cancelAnimationFrame(frame); you.classList.remove('jn-roll');
    if (z === 'all') { move(whole(), at); return; }
    var b = goal || box, w = Math.max(Math.min(90 * Z, b.w), Math.min(1500, b.w * (z === 'in' ? .62 : 1.6)));      // a quick second press goes on from where the first was going
    move({ x: b.x + (b.w - w) / 2, y: b.y + (b.w - w) * r / 2, w: w }, at);
  });
  var drag = null, dragged = false;                                            // a mouse can push the map about; a finger scrolls the page
  svg.addEventListener('pointerdown', function (e) { dragged = false; if (e.pointerType === 'mouse' && e.button === 0) drag = { x: e.clientX, y: e.clientY, b: box }; });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var k = drag.b.w / svg.clientWidth, dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!dragged && Math.abs(dx) + Math.abs(dy) < 5) return;
    dragged = true; goal = null; cancelAnimationFrame(frame);
    look({ x: drag.b.x - dx * k, y: drag.b.y - dy * k, w: drag.b.w }); names(box);
  });
  window.addEventListener('pointerup', function () { drag = null; });
  svg.addEventListener('dragstart', function (e) { e.preventDefault(); });
  document.addEventListener('keydown', function (e) {                          // the left and right arrows, as in the old games
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || view !== 'stop' || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    if (e.target.closest && e.target.closest('input, select, textarea')) return;
    if (step(e.key === 'ArrowRight' ? 1 : -1)) e.preventDefault();
  });
  window.addEventListener('popstate', fromAddress);
  var wait = 0;
  window.addEventListener('resize', function () { clearTimeout(wait); wait = setTimeout(function () { settle(); look(frameFor(cur)); names(box); }, 150); });
  fromAddress();
  if (!cur) go('start', {});
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function () { names(box); });   // widths change with the style's fonts
})();
