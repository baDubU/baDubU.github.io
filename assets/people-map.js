// The People page's State view (N-10, 2026-12-07): a U.S. map with each state shaded by its number of people, as the Grave
// Map shades graves (map.js). Choosing a state outlines it; people.js shows that state's people as cards underneath.
// Drawn as an SVG from the Grave Map's own outlines (/data/us-states.json), so it needs no map tiles and takes every
// style's colours. People are counted by the state their page is filed under, graves with no GPS included.
// PeopleMap(box, counts, names, onChoose) -> { show(state) }. The State drop-down is the same choice for keyboards and
// screen readers, so the states aren't each a tab stop.
window.PeopleMap = function (box, counts, names, onChoose) {
  var NS = 'http://www.w3.org/2000/svg', STEPS = [1, 5, 20, 50, 150], W = 960, H = 600;   // the Grave Map's five shades
  var shapes = {}, links = {}, current = '', R = Math.PI / 180;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function shade(n) { var k = 0; STEPS.forEach(function (s, i) { if (n >= s) k = i + 1; }); return k; }
  function label(k) {
    var n = counts[k] || 0;
    return (names[k] || k) + ': ' + (n ? n.toLocaleString() + (n === 1 ? ' person' : ' people') : 'no one yet');
  }
  // Albers equal-area, the usual U.S. map; Alaska and Hawaii have parallels of their own and sit at the lower left
  function albers(p1, p2, lat0, lon0, scale, x0, y0) {
    var n = (Math.sin(p1 * R) + Math.sin(p2 * R)) / 2, c = Math.pow(Math.cos(p1 * R), 2) + 2 * n * Math.sin(p1 * R);
    function rho(lat) { return Math.sqrt(c - 2 * n * Math.sin(lat * R)) / n; }
    var r0 = rho(lat0);
    return function (lat, lon) {
      if (lon > 0) lon -= 360;                       // the Aleutians past the date line
      var t = n * (lon - lon0) * R, r = rho(lat);
      return [x0 + scale * r * Math.sin(t), y0 - scale * (r0 - r * Math.cos(t))];
    };
  }
  var LOWER = albers(29.5, 45.5, 38, -96, 1240, 486, 290),
      SPOT = { alaska: albers(55, 65, 62, -152, 400, 125, 505), hawaii: albers(8, 18, 20.6, -157.4, 1240, 305, 548) };

  var bar = el('div', 'gm-bar ppm-bar'), crumbs = el('nav', 'gm-crumbs'), home = el('button', 'gm-home', 'United States'),
      here = el('span', 'gm-here'), graves = el('a', 'gm-list'), abroad = el('button', 'ppm-abroad', 'Outside the U.S.');
  crumbs.setAttribute('aria-label', 'Where you are on the map');
  here.setAttribute('aria-live', 'polite');
  home.type = abroad.type = 'button';
  crumbs.append(home, here);
  bar.append(crumbs, graves);

  var stage = el('div', 'ppm-stage'), tip = el('div', 'ppm-tip'), legend = el('div', 'ppm-legend');
  tip.hidden = true; tip.setAttribute('aria-hidden', 'true'); legend.setAttribute('aria-hidden', 'true');
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 -24 ' + W + ' ' + (H + 24));   // room above for Washington's top edge
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Map of the United States, each state shaded by its number of people. The State list above makes the same choice.');
  legend.append(el('strong', '', 'People'));
  STEPS.forEach(function (s, i) {
    var row = el('span'); row.append(el('i', 'ppm-' + (i + 1)), s + (STEPS[i + 1] ? '–' + (STEPS[i + 1] - 1) : ' and more'));
    legend.append(row);
  });
  stage.append(svg, tip);
  var foot = el('div', 'ppm-foot'); foot.append(legend, abroad);
  box.append(bar, stage, foot);

  function pick(k) {
    onChoose(k);
    // the cards are under the map: bring the first of them into sight when they are off the screen
    var grid = document.getElementById('pp-grid');
    if (k && grid && grid.getBoundingClientRect().top > window.innerHeight - 220) {
      var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollBy({ top: grid.getBoundingClientRect().top - window.innerHeight + 260, behavior: calm ? 'auto' : 'smooth' });
    }
  }
  function show(k) {
    current = k || '';
    Object.keys(shapes).forEach(function (s) { shapes[s].classList.toggle('ppm-on', s === current); });
    svg.classList.toggle('ppm-chosen', !!shapes[current]);
    if (shapes[current]) svg.appendChild(shapes[current]);      // last, so its outline isn't cut by its neighbours'
    here.hidden = !current; here.textContent = current ? label(current) : '';
    home.setAttribute('aria-current', current ? 'false' : 'page');
    abroad.setAttribute('aria-pressed', String(current === 'abroad'));
    graves.hidden = !shapes[current] || !counts[current];
    if (shapes[current]) { graves.href = '/map.html?state=' + current; graves.textContent = names[current] + ' on the Grave Map'; }
  }
  home.addEventListener('click', function () { pick(''); });
  abroad.hidden = !counts.abroad;
  abroad.textContent = label('abroad');
  abroad.addEventListener('click', function () { pick('abroad'); });

  function target(e) { var p = e.target.closest && e.target.closest('path[data-k]'); return p ? p.getAttribute('data-k') : ''; }
  svg.addEventListener('click', function (e) { var k = target(e); if (k && counts[k]) pick(k); });
  svg.addEventListener('pointermove', function (e) {
    var k = e.pointerType === 'touch' ? '' : target(e);
    tip.hidden = !k;
    if (!k) return;
    tip.textContent = label(k);
    var b = stage.getBoundingClientRect(), x = e.clientX - b.left, half = tip.offsetWidth / 2;
    tip.style.left = Math.max(half, Math.min(b.width - half, x)) + 'px';
    tip.style.top = (e.clientY - b.top) + 'px';
  });
  svg.addEventListener('pointerleave', function () { tip.hidden = true; });

  fetch('/data/us-states.json').then(function (r) { return r.json(); }).then(function (states) {
    Object.keys(states).forEach(function (k) {
      var proj = SPOT[k] || LOWER;
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', states[k].r.map(function (ring) {
        return 'M' + ring.map(function (q) { var v = proj(q[0], q[1]); return v[0].toFixed(1) + ' ' + v[1].toFixed(1); }).join('L') + 'Z';
      }).join(''));
      p.setAttribute('data-k', k);
      p.setAttribute('class', 'ppm-st ppm-' + shade(counts[k] || 0));
      svg.appendChild(p); shapes[k] = p;
    });
    show(current);
  }).catch(function () { stage.textContent = "Couldn't load the map. The State list above works the same."; });
  show('');
  return { show: show };
};
