// Church Ledger (5): the cover's printed border round the whole page, and the red leather tips at its right-hand
// corners. Loaded by site.js while the style is on.
//
// The border is the ledger's own (tools/ledger_skin.py, key.json): a heavy rule and a Greek key, one closed 12-point
// hook outline per period, interlocking. As on the cover, the corners on the spine side (left) are square and those on
// the fore-edge (right) are cut at 45 degrees for the leather tips, and each upright side turns back at its middle.
// Every turn is a mirror: the run after a joint is the run before it reflected in the joint's mitre line, so the lines
// always meet (the printer's corners and the little triangle at the middle of each side are such reflections).
// The key is scaled by up to a few per cent per page so the top runs a whole number of periods: then the corners look
// the same on every page. Units: "cover px" (the photographs' scale), times --lg-k CSS px (set per screen in site.css).
(function () {
  var KEY = { P: 42.625, w: 2.0, rule: 5.47, depth: 32.53,
    loop: [[26.053, 31.434], [60.334, 31.533], [66.97, 16.659], [84.011, 16.565], [82.5, 21.811], [91.499, 21.196],
      [95.837, 10.97], [61.027, 10.97], [54.138, 26.456], [38.339, 26.581], [38.0, 21.797], [30.286, 21.859]] };
  var NS = 'http://www.w3.org/2000/svg';
  var root = document.documentElement, body = document.body, layer = null, last = '', timer = 0;
  function on() { return /^ledger/.test(root.dataset.theme || ''); }
  function num(name, dflt) { var v = parseFloat(getComputedStyle(root).getPropertyValue(name)); return isNaN(v) ? dflt : v; }

  // 2x3 affine maps: [a, b, c, d, e, f] means x' = a x + c y + e, y' = b x + d y + f
  function mul(m, n) { return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]; }
  function ap(m, p) { return [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]]; }
  function inv(m) { var det = m[0] * m[3] - m[1] * m[2]; var a = m[3] / det, b = -m[1] / det, c = -m[2] / det, d = m[0] / det; return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])]; }
  function reflect(q, u) {   // reflection in the line through q along unit u
    var a = 2 * u[0] * u[0] - 1, b = 2 * u[0] * u[1], d = 2 * u[1] * u[1] - 1;
    return [a, b, b, d, q[0] - (a * q[0] + b * q[1]), q[1] - (b * q[0] + d * q[1])];
  }
  function unit(v) { var l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; }
  function f2(v) { return Math.round(v * 100) / 100; }
  function inset(poly, dist) {   // the polygon (clockwise on screen) moved inwards by dist, mitred
    var n = poly.length, out = [];
    for (var i = 0; i < n; i++) {
      var p = poly[(i + n - 1) % n], q = poly[i], r = poly[(i + 1) % n];
      var d1 = unit([q[0] - p[0], q[1] - p[1]]), d2 = unit([r[0] - q[0], r[1] - q[1]]);
      var n1 = [-d1[1], d1[0]], n2 = [-d2[1], d2[0]];
      var cr = d1[0] * d2[1] - d1[1] * d2[0];
      if (Math.abs(cr) < 1e-9) { out.push([q[0] + n1[0] * dist, q[1] + n1[1] * dist]); continue; }
      // intersection of the two offset lines
      var a = [p[0] + n1[0] * dist, p[1] + n1[1] * dist], b = [q[0] + n2[0] * dist, q[1] + n2[1] * dist];
      var t = ((b[0] - a[0]) * d2[1] - (b[1] - a[1]) * d2[0]) / cr;
      out.push([a[0] + d1[0] * t, a[1] + d1[1] * t]);
    }
    return out;
  }
  function pathOf(pts) { return 'M' + pts.map(function (p) { return f2(p[0]) + ' ' + f2(p[1]); }).join('L') + 'Z'; }

  function build() {
    var k = num('--lg-k', 1), m = num('--lg-margin', 22), Lg = num('--lg-tip', 0);
    // the body's own box (offsetHeight: the frame, absolutely placed inside it, never counts towards it)
    var W = body.offsetWidth, H = Math.max(body.offsetHeight, root.clientHeight);
    var sig = [W, H, k, m, Lg, num('--lg-phase', 0), num('--lg-stroke', KEY.w)].join(',');
    if (sig === last && layer && layer.isConnected) return;
    last = sig;
    var Wc = W / k, Hc = H / k, x0 = m, y0 = m, x1 = Wc - m, y1 = Hc - m;
    // the key's scale: the top run (from the square corner to the start of the cut corner, c = 5 periods / sqrt 2) a
    // whole number of periods
    var P = KEY.P, c0 = 5 * P / Math.SQRT2;
    var n = Math.max(2, Math.round((x1 - x0 - c0) / P));
    var g = (x1 - x0) / (n * P + c0), c = c0 * g;
    var A = [x1 - c, y0], B = [x1, y0 + c], Bp = [x1, y1 - c], Ap = [x1 - c, y1];
    var outer = [[x0, y0], A, B, [x1, Hc / 2], Bp, Ap, [x0, y1], [x0, Hc / 2]];
    var ruleOut = [[x0, y0], A, B, Bp, Ap, [x0, y1]];
    var inner = inset(outer, 46 * g);
    // the runs' maps, by reflection round the frame (clockwise from the top)
    var phase = num('--lg-phase', 0);
    var M = [[g, 0, 0, g, x0 + phase * g, y0]];
    for (var i = 0; i < 7; i++) {
      var a = unit([outer[(i + 1) % 8][0] - outer[i][0], outer[(i + 1) % 8][1] - outer[i][1]]);
      var b = unit([outer[(i + 2) % 8][0] - outer[(i + 1) % 8][0], outer[(i + 2) % 8][1] - outer[(i + 1) % 8][1]]);
      var u = unit([-(a[1] + b[1]), a[0] + b[0]]);
      M.push(mul(reflect(outer[(i + 1) % 8], u), M[i]));
    }
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'lg-frame');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.setAttribute('viewBox', '0 0 ' + f2(Wc) + ' ' + f2(Hc));
    // the leather's grain (leather.webp, 256 px drawn over 128 cover px: 2x) and the shadow its edge casts on the cloth;
    // then the key as one pattern tile (a period wide, in the key's own coordinates: the loops of the period and of the
    // two before it, which reach into it), and per run a rect in the run's coordinates filled with it, clipped to the
    // run's region between its mitres. Long pages stay light: the Quotes page's border is a few KB, not 1.6 MB.
    var sw = num('--lg-stroke', KEY.w), tile = '';
    for (var j = -2; j <= 0; j++) tile += pathOf(KEY.loop.map(function (v) { return [v[0] + j * P, v[1]]; }));
    var defs = '<defs><pattern id="lgLeather" patternUnits="userSpaceOnUse" width="128" height="128">' +
      '<image href="/assets/ledger/leather.webp" width="128" height="128"/></pattern>' +
      '<filter id="lgShadow" x="-10%" y="-10%" width="130%" height="130%"><feDropShadow dx="-1.2" dy="1.2" stdDeviation="1.4" flood-color="#000" flood-opacity=".45"/></filter>' +
      '<pattern id="lgKey" patternUnits="userSpaceOnUse" x="0" y="0" width="' + P + '" height="60">' +
      '<path class="lg-keyline" fill="none" stroke-width="' + sw + '" stroke-linejoin="round" d="' + tile + '"/></pattern>',
      ink = '';
    for (i = 0; i < 8; i++) {
      var clip = [outer[i], outer[(i + 1) % 8], inner[(i + 1) % 8], inner[i]];
      defs += '<clipPath id="lgc' + i + '"><path d="' + pathOf(clip) + '"/></clipPath>';
      // the run's extent along the key: its clip region back in the key's own coordinates
      var im = inv(M[i]), lo = 1e9, hi = -1e9;
      clip.forEach(function (p) { var q = ap(im, p); lo = Math.min(lo, q[0]); hi = Math.max(hi, q[0]); });
      lo = Math.floor(lo / P) * P; hi = Math.ceil(hi / P) * P;
      ink += '<g clip-path="url(#lgc' + i + ')"><rect transform="matrix(' + M[i].map(function (v) { return Math.round(v * 1e5) / 1e5; }).join(' ') +
        ')" x="' + f2(lo) + '" y="0" width="' + f2(hi - lo) + '" height="50" fill="url(#lgKey)"/></g>';
    }
    defs += '</defs>';
    var rule = pathOf(ruleOut) + pathOf(inset(ruleOut, KEY.rule * g).reverse());
    var tips = '';
    if (Lg > 0) {   // the red leather tips, over the cover's upper and lower right corners
      var r = 9, sh = 'M' + f2(Wc - Lg) + ' 0H' + f2(Wc - r) + 'Q' + f2(Wc) + ' 0 ' + f2(Wc) + ' ' + r + 'V' + f2(Lg) + 'Z';
      // the leather, its turned edge catching the light, and the corner rubbed paler (as the front's tips)
      var edge = 'M' + f2(Wc - Lg + 2.5) + ' 0L' + f2(Wc) + ' ' + f2(Lg - 2.5);
      var one = '<g filter="url(#lgShadow)"><path d="' + sh + '" fill="url(#lgLeather)"/></g>' +
        '<path d="' + sh + '" fill="url(#lgRub)"/>' +
        '<path d="' + edge + '" fill="none" stroke="rgba(255, 214, 200, .22)" stroke-width="1.3"/>';
      tips = '<radialGradient id="lgRub" gradientUnits="userSpaceOnUse" cx="' + f2(Wc) + '" cy="0" r="70">' +
        '<stop offset="0" stop-color="#e8b0a0" stop-opacity=".32"/><stop offset=".55" stop-color="#d89888" stop-opacity=".08"/>' +
        '<stop offset="1" stop-color="#d89888" stop-opacity="0"/></radialGradient>' +
        '<g class="lg-tips">' + one + '<g transform="matrix(1 0 0 -1 0 ' + f2(Hc) + ')">' + one + '</g></g>';
    }
    svg.innerHTML = defs + tips + '<g class="lg-ink"><path fill-rule="evenodd" d="' + rule + '"/>' + ink + '</g>';
    if (layer) layer.remove();
    layer = svg;
    body.insertBefore(svg, body.firstChild);
  }
  // Text on the ruling: the page's reading text has a line height of one ruled line (--lg-lh, site.css), and each block
  // in it (paragraph, heading, picture, table) is made a whole number of lines tall by adding to its bottom margin, so
  // the lines of every paragraph sit on the blue rules as a clerk's writing would. Measured all at once, then set.
  var snapped = [];
  function unsnap() {
    snapped.forEach(function (el) { el.style.marginBottom = el.dataset.lgMb || ''; delete el.dataset.lgMb; });
    snapped = [];
  }
  function snap() {
    unsnap();
    var main = document.querySelector('main.mh-page'), content = main && main.querySelector('.content');
    // the page's heading row: as on the ledger's pages, the rules start at its double red rule (the breadcrumbs' border)
    var crumbs = main && main.querySelector(':scope > .crumbs');
    if (crumbs) main.style.setProperty('--lg-head', Math.round(crumbs.getBoundingClientRect().bottom - main.getBoundingClientRect().top) + 'px');
    if (!content) return;
    var lh = num('--lg-lh', 32), base = num('--lg-baseline', 24);
    var kids = Array.prototype.filter.call(content.children, function (el) {
      var cs = getComputedStyle(el);
      return cs.display !== 'none' && cs.float === 'none' && cs.position !== 'absolute' && cs.position !== 'fixed';
    });
    var plan = kids.map(function (el) {
      var h = el.getBoundingClientRect().height, mb = parseFloat(getComputedStyle(el).marginBottom) || 0;
      return [el, Math.ceil((h + mb - 0.5) / lh) * lh - h];
    });
    plan.forEach(function (p) {
      p[0].dataset.lgMb = p[0].style.marginBottom;
      p[0].style.marginBottom = Math.max(0, p[1]).toFixed(2) + 'px';
      snapped.push(p[0]);
    });
    // the rules: one at each line's baseline
    var top = content.getBoundingClientRect().top - main.getBoundingClientRect().top;
    main.style.setProperty('--lg-rule-top', (((top + base + 1 - lh) % lh) + lh) % lh + 'px');
  }
  function clear() {
    if (layer) { layer.remove(); layer = null; last = ''; }
    unsnap();
    var main = document.querySelector('main.mh-page');
    if (main) { main.style.removeProperty('--lg-rule-top'); main.style.removeProperty('--lg-head'); }
  }
  function check() { if (on()) { snap(); build(); } else clear(); }
  function soon() { clearTimeout(timer); timer = setTimeout(check, 120); }
  check();
  window.addEventListener('resize', soon);
  window.addEventListener('load', check);
  if (window.ResizeObserver) new ResizeObserver(soon).observe(body);
  new MutationObserver(check).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  window.trmLedgerFrame = check;
})();
