// Demo: theme switcher, mobile menu, one-open-at-a-time dropdowns.
(function () {
  var root = document.documentElement;
  var sel = document.getElementById('theme-select');
  if (sel) {
    sel.value = root.dataset.theme || 'oracles';
    if (!sel.value) {          // a ?theme= that isn't one of the styles (B-91): the default (Living Oracles), and it isn't kept
      root.dataset.theme = sel.value = 'oracles'; if (window.trmFonts) window.trmFonts('oracles');
      try { localStorage.removeItem('trm-theme'); } catch (e) {}
    }
    sel.addEventListener('change', function () {
      root.dataset.theme = sel.value;
      try { localStorage.setItem('trm-theme', sel.value); } catch (e) {}
      if (window.trmFonts) window.trmFonts(sel.value);
    });
  }
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('nav-list');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Close' : 'Menu';
    });
  }
  var groups = Array.prototype.slice.call(document.querySelectorAll('.nav-group details'));
  groups.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) groups.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });
  document.addEventListener('click', function (e) {
    if (window.matchMedia('(max-width: 860px)').matches) return;
    if (!e.target.closest('.nav-group')) groups.forEach(function (o) { o.open = false; });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') groups.forEach(function (o) { o.open = false; });
  });
})();

// "On This Site" on bios (details.bi-menu, tools/bio_icons.py). Esc goes back from an opened tile to the tiles, then closes the menu;
// a click elsewhere, or on a link to a place on the same page, closes it; closed, it starts at the tiles again. It opens
// at the grave for printing.
(function () {
  var m = document.querySelector('.bi-menu');
  if (!m) return;
  function tile() { return m.querySelector('.bi-d[open]'); }
  document.addEventListener('click', function (e) {
    if (m.open && (!m.contains(e.target) || e.target.closest('a[href^="#"]'))) m.open = false;
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !m.open) return;
    var d = tile() || m;
    d.open = false; d.querySelector('summary').focus();
  });
  function glow(el) { if (!el) return; el.classList.remove('bi-glow'); void el.offsetWidth; el.classList.add('bi-glow'); }
  m.addEventListener('click', function (e) {   // a gray tile opens nothing: it glows, and so does Send Us More
    var none = e.target.closest('.bi-none .bi-it');
    if (none) { glow(none); glow(m.querySelector('.bi-ask .bi-it')); }
  });
  m.addEventListener('animationend', function (e) { if (e.animationName === 'bi-glow') e.target.classList.remove('bi-glow'); });
  m.addEventListener('toggle', function () { var d = tile(); if (!m.open && d) d.open = false; });
  var was = false, had = null;
  window.addEventListener('beforeprint', function () { var g = m.querySelector('.bi-grave'); was = m.open; had = tile(); m.open = true; if (g) g.open = true; });
  window.addEventListener('afterprint', function () { var d = tile(); if (d) d.open = false; m.open = was; if (was && had) had.open = true; });
})();

// Curated Content row: Back/Next, loops, auto-advances every 22.5 s.
// Auto-advance waits until the row is on the screen (owner, 2026-12-31), and pauses while the pointer or keyboard focus is
// in the row, when the Pause button is pressed, when the tab is hidden, and never starts for visitors who ask their device to reduce motion.
(function () {
  var box = document.querySelector('.curated');
  if (!box) return;
  var DELAY = 22500;
  var slides = Array.prototype.slice.call(box.querySelectorAll('.slide'));
  var count = box.querySelector('.curated-count');
  var pauseBtn = box.querySelector('.curated-pause');
  var kicker = box.querySelector('.curated-kicker'), title = box.querySelector('#curated-title');
  var more = box.querySelector('.curated-more');
  var ICON_PAUSE = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><rect x="3" y="2" width="3.5" height="12" rx="0.8" fill="currentColor"/><rect x="9.5" y="2" width="3.5" height="12" rx="0.8" fill="currentColor"/></svg>';
  var ICON_PLAY = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M4 2.2v11.6c0 .6.6.9 1.1.6l9-5.8c.5-.3.5-.9 0-1.2l-9-5.8C4.6 1.3 4 1.6 4 2.2z" fill="currentColor"/></svg>';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var i = 0, timer = null, hovering = false, focused = false, paused = reduce;
  var inView = !('IntersectionObserver' in window);

  function show(n) {
    i = (n + slides.length) % slides.length;
    slides.forEach(function (s, k) {
      var on = k === i;
      if (on) { s.setAttribute('data-active', ''); s.removeAttribute('inert'); s.removeAttribute('aria-hidden'); }
      else { s.removeAttribute('data-active'); s.setAttribute('inert', ''); s.setAttribute('aria-hidden', 'true'); }
    });
    count.textContent = (i + 1) + ' / ' + slides.length;
    setHead(i);
    restart();
  }
  // the heading above the slides shows slide k's kicker, title and Explore link
  function setHead(k) {
    kicker.textContent = slides[k].getAttribute('data-kicker') || '';
    if (more) { var link = slides[k].querySelector('.slide-more-row a'); more.innerHTML = link ? link.outerHTML : ''; }
    title.textContent = slides[k].getAttribute('data-title') || '';
  }
  // The box keeps one size on every slide (owner, 2026-12-14; on computers only since 2026-12-17, phones fit each slide):
  // the slides are stacked in one grid cell (site.css), and
  // the heading is held at the height of its tallest title (some titles wrap to two lines), measured again on resize.
  var titles = box.querySelector('.curated-titles');
  function fitHead() {
    titles.style.minHeight = '';
    var tallest = 0;
    for (var k = 0; k < slides.length; k++) { setHead(k); tallest = Math.max(tallest, titles.getBoundingClientRect().height); }
    setHead(i);
    titles.style.minHeight = tallest + 'px';
  }
  var fitTimer = null;
  window.addEventListener('resize', function () { clearTimeout(fitTimer); fitTimer = setTimeout(fitHead, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHead);
  function restart() {
    clearTimeout(timer);
    if (inView && !paused && !hovering && !focused && !document.hidden) timer = setTimeout(function () { show(i + 1); }, DELAY);
  }
  function setPaused(p) {
    paused = p;
    // symbol only: ▶ when paused (press to play), ❚❚ while playing (press to pause); the label says it in words
    pauseBtn.innerHTML = p ? ICON_PLAY : ICON_PAUSE;
    pauseBtn.setAttribute('aria-label', p ? 'Play' : 'Pause');
    pauseBtn.title = p ? 'Play' : 'Pause';
    restart();
  }
  // A visitor who picks a slide (arrows, arrow keys or a swipe) stays on it: the show pauses, and the button turns to Play
  // (owner, 2026-12-31). Before, it stopped without saying so.
  function pick(n) { show(n); setPaused(true); }
  box.querySelector('.curated-prev').addEventListener('click', function () { pick(i - 1); });
  box.querySelector('.curated-next').addEventListener('click', function () { pick(i + 1); });
  pauseBtn.addEventListener('click', function () { if (paused) focused = false; setPaused(!paused); });
  box.addEventListener('mouseenter', function () { hovering = true; restart(); });
  box.addEventListener('mouseleave', function () { hovering = false; restart(); });
  box.addEventListener('focusin', function () { focused = true; restart(); });
  box.addEventListener('focusout', function (e) { if (!box.contains(e.relatedTarget)) { focused = false; restart(); } });
  document.addEventListener('visibilitychange', restart);
  box.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') pick(i - 1);
    if (e.key === 'ArrowRight') pick(i + 1);
  });
  // A swipe has to go mostly sideways: a scroll up or down that drifts doesn't change the slide, nor does a two-finger zoom
  var x0 = null, y0 = 0;
  box.addEventListener('touchstart', function (e) {
    x0 = e.touches.length > 1 ? null : e.touches[0].clientX; y0 = e.touches[0].clientY;
  }, { passive: true });
  box.addEventListener('touchcancel', function () { x0 = null; });
  box.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) pick(dx < 0 ? i + 1 : i - 1);
    x0 = null;
  });
  // On the screen: half the box, or, where the box is taller than the screen, half the screen
  if (!inView) new IntersectionObserver(function (es) {
    var e = es[es.length - 1], screen = e.rootBounds ? e.rootBounds.height : window.innerHeight;
    var now = e.intersectionRatio >= .5 || e.intersectionRect.height >= screen / 2;
    if (now !== inView) { inView = now; restart(); }
  }, { threshold: [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1] }).observe(box);
  fitHead();   // also fills in the first slide's heading and Explore link on load
  setPaused(reduce);
})();

// Today's Quote ("Words Fitly Spoken"): a quote at random on each page load, like the column pairs, never the same one
// twice running in a tab. Its "Refresh" button (I-191, 2026-12-17, owner's pick: option 2) no longer reloads the page:
// it fades in another quote, the box growing or shrinking smoothly to fit it (always shown in full), and sends the
// "trm-refresh" event, on which the epigraph, the engraving and the margin columns are picked again too: what a reload
// changed, without the flash or the jump to the top. One quote at a time, at random: no going back or through the list.
// The list is data/quotes.json (written by the build from planning/quotes/bank/). The quote written into the page (for
// visitors without JavaScript) is held back by .tq-wait until the random one is in, so it doesn't flash up first.
(function () {
  var box = document.querySelector('.tq');
  if (!box) return;
  var body = box.querySelector('.tq-body');
  var KEY = 'trm-tq';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function show(d) {
    var permalink = '<a href="/quotes.html#' + esc(d.i) + '" title="Open this quote on the Quotes page">Quotes</a>';
    var links = [];
    if (d.u) links.push('<a href="' + esc(d.u) + '">' + (d.u.indexOf('/transcripts/') === 0 ? 'Transcript' : 'Bio') + '</a>');
    if (d.l) links.push('<a href="' + esc(d.l) + '" title="The place: ' + esc(d.ln) + '">Location</a>');   // the place where the words were spoken
    if (d.w) links.push('<a href="' + esc(d.w) + '" rel="noopener">Wikipedia</a>');
    if (d.b) links.push('<a href="' + esc(d.b) + '">Book</a>');
    links.push(permalink);
    links.push('<button type="button" class="tq-new" title="Another quote">Refresh</button>');   // Bio · Location · Wikipedia · Book · Quotes · Refresh
    var src = d.src ? ', <cite>' + esc(d.src) + '</cite>' : '';
    body.innerHTML = '<blockquote class="tq-text"><p>' + esc(d.q) + '</p></blockquote>' +
      '<p class="tq-attrib">— ' + esc(d.s) + (d.y ? ' (' + esc(d.y) + ')' : '') +
      (d.a ? '<span class="tq-recorded">recorded by ' + esc(d.a) + src + '</span>' : src) + '</p>' +
      '<p class="q-links">' + links.join(' <span aria-hidden="true">·</span> ') + '</p>';
    try { sessionStorage.setItem(KEY, d.i); } catch (e) {}
    var old = box.querySelector('.tq-faces');
    if (old) old.remove();
    caps = d.c || {};
    if (d.sp !== undefined || d.t) box.insertAdjacentHTML('beforeend', '<div class="tq-faces">' +
      (d.h ? face('tq-author tq-secondary', d.h, d.hp, d.hu) : '') + (d.a ? face('tq-author', d.a, d.ap, d.au) : '') + (d.sp !== undefined ? face('tq-speaker', d.s, d.sp, d.su) : '') +
      (d.t ? face('tq-speaker tq-subject', d.t, d.tp, d.tu) : '') +
      (d.x || []).map(function (x) { return face('tq-author tq-subject2', x[0], x[1], x[2]); }).join('') + '</div>');
  }
  // Portraits on the panel's top edge: the same markup as quote_faces_html() in tools/site_quotes.py
  function initials(n) {
    var w = n.replace(/\([^)]*\)|\b(?:Jr|Sr)\b\.?/g, ' ').split(/\s+/).filter(function (x) { return /^[A-Za-z]/.test(x); });
    return w.length ? (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase() : '?';
  }
  var caps = {};   // what a picture shows, when it isn't a likeness
  function face(cls, name, img, url) {
    var inner = img ? '<img src="' + esc(img) + '" alt="" width="64" height="64" loading="lazy">'
                    : '<span class="tq-init">' + esc(initials(name)) + '</span>';
    name = caps[img] || name;
    var tag = url ? 'a' : 'span';
    return '<' + tag + (url ? ' href="' + esc(url) + '"' : '') + ' class="tq-face ' + cls + '" title="' + esc(name) +
      '" aria-label="' + esc(name) + '">' + inner + '</' + tag + '>';
  }
  var quotes = null, busy = false;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function pick(list) {
    var last = null, d;
    try { last = sessionStorage.getItem(KEY); } catch (e) {}
    do { d = list[Math.floor(Math.random() * list.length)]; } while (list.length > 1 && d.i === last);
    return d;
  }
  // Refresh: the old quote fades out (0.15 s), the new one is drawn and the box's height moves from the old size to the
  // new (0.3 s) as it fades in. Under reduced motion it is simply swapped. The button keeps the focus, and the new quote
  // is read out by screen readers (aria-live, set only now, so the first quote isn't announced on load).
  function refresh() {
    if (busy) return;
    var had = document.activeElement && document.activeElement.classList.contains('tq-new');
    var d = pick(quotes);
    body.setAttribute('aria-live', 'polite');
    function draw() {
      show(d);
      if (had) { var b = body.querySelector('.tq-new'); if (b) b.focus({ preventScroll: true }); }
      document.dispatchEvent(new Event('trm-refresh'));
    }
    function reveal() {   // keep the top of the box on screen when the quote was long and the page was scrolled
      var top = box.getBoundingClientRect().top;
      if (top < 0) window.scrollBy({ top: top - 12, behavior: reduce ? 'auto' : 'smooth' });
    }
    if (reduce) { draw(); reveal(); return; }
    busy = true;
    var h0 = body.offsetHeight;
    box.classList.add('tq-fading');
    setTimeout(function () {
      body.style.height = h0 + 'px'; body.style.overflow = 'hidden';
      draw();
      body.style.height = 'auto';
      var h1 = body.offsetHeight;   // the new quote's own height
      body.style.height = h0 + 'px';
      void body.offsetHeight;   // start the move from the old height
      body.style.transition = 'height .3s ease';
      body.style.height = h1 + 'px';
      box.classList.remove('tq-fading');
      setTimeout(function () {
        body.style.height = body.style.overflow = body.style.transition = '';
        busy = false;
        reveal();
      }, 320);
    }, 150);
  }
  box.addEventListener('click', function (e) {
    if (!e.target.closest('.tq-new')) return;
    if (quotes) refresh(); else location.reload();   // the list didn't load: a reload still brings another quote
  });
  fetch('/data/quotes.json').then(function (r) { return r.json(); }).then(function (list) {
    if (!list.length) return;
    quotes = list;
    show(pick(list));
  }).catch(function () { /* keep the quote written into the page */ })
    .then(function () { box.classList.remove('tq-wait'); });
})();

// Refresh also picks a new Harbinger epigraph (the first is drawn by the small script after it, from the same list,
// so it never flashes up; tools/home_page.py), never the one just shown
document.addEventListener('trm-refresh', function () {
  var b = document.querySelector('.mh-epigraph'), d = document.getElementById('mh-scripture'), k = 'trm-mh-scripture', p = -1, i, l;
  if (!b || !d) return;
  try { l = JSON.parse(d.textContent); } catch (e) { return; }
  if (!l.length) return;
  try { var s = sessionStorage.getItem(k); if (s !== null) p = +s; } catch (e) {}
  do { i = Math.floor(Math.random() * l.length); } while (l.length > 1 && i === p);
  b.innerHTML = l[i];
  try { sessionStorage.setItem(k, String(i)); } catch (e) {}
});

// Copy-link icon on the quotes page: copies the quote's full link and says "Link copied".
// On the homepage (Today's Quote) a "Quotes" text link opens the quote on the quotes page instead.
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('.q-permalink');
  if (!a || a.closest('.tq') || !navigator.clipboard) return;
  e.preventDefault();
  var href = a.getAttribute('href');
  var url = new URL(href, location.href).href;
  if (href.charAt(0) === '#') history.replaceState(null, '', href);
  navigator.clipboard.writeText(url).then(function () {
    a.classList.add('copied'); a.setAttribute('data-msg', 'Link copied');
    setTimeout(function () { a.classList.remove('copied'); }, 2000);
  }).catch(function () { location.href = href; });
});

// Title-plate engraving: a random scene on each page load, in the drawing made for the current design style
(function () {
  var box = document.querySelector('.tp-engraving[data-scenes]');
  if (!box) return;
  var img = box.querySelector('img'), scenes;
  try { scenes = JSON.parse(box.getAttribute('data-scenes')); } catch (e) { return; }
  if (!img || !scenes.length) return;
  var n = Math.floor(Math.random() * scenes.length);
  var root = document.documentElement;
  function src() { return '/assets/engravings/' + scenes[n][{ reading: 0, field: 1, lamplight: 2, sage: 0, pewter: 0, linen: 0, study: 2, creath: 0, moonlight: 2, colonnade: 0 }[root.dataset.theme] || 0]; }
  function draw() { img.src = src(); }
  draw();
  new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  // Refresh (Today's Quote): another scene, swapped in once it has loaded so the plate is never empty
  document.addEventListener('trm-refresh', function () {
    if (scenes.length < 2) return;
    var m;
    do { m = Math.floor(Math.random() * scenes.length); } while (m === n);
    n = m;
    var next = new Image(), url = src();
    next.onload = function () { if (src() === url) img.src = url; };
    next.src = url;
  });
})();

// Column styles: a column in each page margin, a pair chosen at random on each page load (never the same pair twice
// running in a tab). Lamplight Study (7) uses the gold columns (/assets/columns/columns.json); Moonlight Study (8)
// and Pewter Colonnade (6) the silver ones (columns-silver.json). A list is fetched only while its style is on.
// Moonlight Study is a dark page, so it skips the silver pairs drawn in dark charcoal ink ("ink", the art's mean
// lightness from tools/make_columns.py, below 100); the light Pewter Colonnade uses them all.
// The columns are a fixed size and start just under the menu. As the page scrolls they rise with the menu until they
// are 20px from the top of the window, then hold there, so the capital always shows (2026-11-20, owner's request);
// in a window shorter than a column the base runs off the bottom.
(function () {
  var SETS = {
    study: { list: 'columns.json', key: 'trm-study-col' },
    moonlight: { list: 'columns-silver.json', key: 'trm-moonlight-col', minInk: 100 },
    colonnade: { list: 'columns-silver.json', key: 'trm-colonnade-col' }
  };
  var root = document.documentElement, header = document.querySelector('.site-header'), cols = null, shown = null, loading = null;
  var lists = {};
  function place() {
    if (!cols) return;
    var drop = 20, start = (header ? header.offsetHeight : 52) + drop;   // viewport position at the top of the page
    root.style.setProperty('--study-top', Math.max(start - window.pageYOffset, drop) + 'px');   // highest: 20px from the top
  }
  function clear() {
    if (cols) cols.forEach(function (img) { img.remove(); });
    cols = null; shown = null;
  }
  // Refresh (Today's Quote): another pair; the old pair stays until the new one has loaded, so the margins never go empty
  document.addEventListener('trm-refresh', function () {
    var set = SETS[shown];
    if (!cols || !set || !lists[set.list]) return;
    var old = cols, left = 2;
    cols = null;
    show(shown, lists[set.list]);
    if (!cols) { cols = old; return; }
    cols.forEach(function (img) {
      var done = function () { if (--left === 0) old.forEach(function (o) { o.remove(); }); };
      if (img.complete) done(); else { img.addEventListener('load', done); img.addEventListener('error', done); }
    });
  });
  function show(theme, list) {
    var set = SETS[theme];
    if (set.minInk) list = list.filter(function (p) { return typeof p.ink !== 'number' || p.ink >= set.minInk; });
    if (!list.length) return;
    var last = -1, i;
    try { var v = sessionStorage.getItem(set.key); if (v !== null) last = +v; } catch (e) {}
    do { i = Math.floor(Math.random() * list.length); } while (list.length > 1 && i === last);
    try { sessionStorage.setItem(set.key, i); } catch (e) {}
    shown = theme;
    // clear space on the art's inner side (measured by tools/make_columns.py): the CSS stands every pair's art the
    // same distance from the page, so ornate capitals don't run under it and plain shafts don't drift away
    if (typeof list[i].inset === 'number') root.style.setProperty('--study-inset', list[i].inset);
    cols = ['left', 'right'].map(function (side) {
      var img = document.createElement('img');
      img.className = 'study-col study-col-' + side;
      img.alt = ''; img.setAttribute('aria-hidden', 'true'); img.decoding = 'async';
      img.onload = function () { img.classList.add('ready'); place(); };
      img.src = '/assets/columns/' + list[i][side];
      img.dataset.column = list[i].name;
      document.body.appendChild(img);
      return img;
    });
    place();
  }
  function check() {
    var theme = root.dataset.theme, set = SETS[theme];
    if (theme === shown) return;
    clear();
    if (!set) return;
    if (lists[set.list]) { show(theme, lists[set.list]); return; }
    if (loading === set.list) return;
    loading = set.list;
    fetch('/assets/columns/' + set.list).then(function (r) { return r.ok ? r.json() : []; })
      .then(function (list) {
        lists[set.list] = list || [];
        loading = null;
        check();   // shows whichever column style is on now (it may have changed while the list loaded)
      }).catch(function () { loading = null; });
  }
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, { passive: true });
  check();
  new MutationObserver(check).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
})();

// Harbinger style (3): SERIES / VOLUME / NUMBER = year / month / day in roman numerals from the reader's clock,
// the print year, and "Publication rendered in N seconds" (time from navigation start to the page's load event)
(function () {
  function roman(n) {
    var r = '', m = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
      [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    m.forEach(function (p) { while (n >= p[0]) { r += p[1]; n -= p[0]; } });
    return r;
  }
  var d = new Date();
  var v = { series: roman(d.getFullYear()), volume: roman(d.getMonth() + 1), number: roman(d.getDate()), year: String(d.getFullYear()) };
  document.querySelectorAll('[data-mh]').forEach(function (el) { var k = el.getAttribute('data-mh'); if (v[k]) el.textContent = v[k]; });
  function stamp() {
    var s = (performance.now() / 1000).toFixed(2);
    document.querySelectorAll('[data-mh-render]').forEach(function (el) { el.textContent = s; });
  }
  if (document.readyState === 'complete') stamp(); else window.addEventListener('load', stamp);
})();

// Search: a page opened from the search results (?highlight=word) marks the words (assets/search-highlight.js, a
// module, so browsers too old for modules simply skip it).
(function () {
  if (!/[?&]highlight=/.test(location.search) || !('noModule' in HTMLScriptElement.prototype)) return;
  var s = document.createElement('script');
  s.type = 'module'; s.src = '/assets/search-highlight.js';
  document.head.appendChild(s);
})();

// Church Ledger (5): the printed border and the red leather tips are drawn by /assets/ledger/frame.js, fetched the
// first time the style is on (it then follows style changes itself).
(function () {
  var root = document.documentElement, loaded = false;
  function check() {
    if (loaded || !/^ledger/.test(root.dataset.theme || '')) return;
    loaded = true;
    var s = document.createElement('script');
    s.src = '/assets/ledger/frame.js';
    document.body.appendChild(s);
  }
  check();
  new MutationObserver(check).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
})();

// Tour videos' chapters under the site's own player (tools/video_chapters.py, I-49): a chapter plays the player from
// that point instead of opening the file; elsewhere the link opens the video at the chapter (#t=seconds)
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.vc-player a[data-seek]');
    if (!a) return;
    var d = a.closest('.vc-player'), v = d && d.previousElementSibling;
    if (!v || v.tagName !== 'VIDEO') return;
    e.preventDefault();
    v.currentTime = +a.getAttribute('data-seek');
    v.play();
    v.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
})();
