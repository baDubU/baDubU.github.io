// People page: browse every person by portrait. Ways to choose: Key Figures · Random (default) · Women ·
// Black & Other Heritage · Songwriters · Recently Updated · State (N-10: a U.S. map, people-map.js) · Everyone · Inventory (X-21: inventory.js), then narrow by name, state, birth era within that choice; order by the
// choice's own order (Key Figures: curated, Recently Updated: newest first, Random: shuffled), surname (A–Z groups on
// Everyone), birth or death year (decade groups on Everyone), or
// the date the page was last updated, newest first (year groups on Everyone; pages with no date recorded come last). Every choice offers every filter and order.
// The current choice is kept in the address (?set=all&state=texas…) so a view can be shared.
(function () {
  var grid = document.getElementById('pp-grid'), jump = document.getElementById('pp-jump');
  var q = document.getElementById('pp-q'), st = document.getElementById('pp-state'), era = document.getElementById('pp-era');
  var sort = document.getElementById('pp-sort');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.pp-chips button'));
  var people = [], set = 'random', shuffled = null;
  var PICK = {};                    // which of a set's intros was picked this visit
  var title = document.getElementById('pp-title'), lede = document.getElementById('pp-default'), TITLE = title.textContent;
  var GROUPS = { women: 1, heritage: 1, songwriters: 1 };   // sets drawn from planning/people-groups.csv
  var OWN = { key: 'Curated order', recent: 'Newest first', random: 'Shuffled' };   // sets with an order of their own
  var ownOpt = document.createElement('option'); ownOpt.value = 'set';
  function defOrder() { return OWN[set] ? 'set' : 'name'; }
  function syncOrder() {                      // the "own order" choice is offered only on sets that have one
    if (OWN[set]) { ownOpt.textContent = OWN[set]; if (ownOpt.parentNode !== sort) sort.insertBefore(ownOpt, sort.firstChild); }
    else { if (sort.value === 'set') sort.value = 'name'; if (ownOpt.parentNode) sort.removeChild(ownOpt); }
  }
  function columns() {                        // how many cards fit in a row right now
    var ul = document.createElement('ul'); ul.className = 'face-list pp-list'; ul.style.visibility = 'hidden';
    grid.appendChild(ul); var n = getComputedStyle(ul).gridTemplateColumns.split(' ').length || 1; grid.removeChild(ul); return n;
  }
  var STATES = {};
  Array.prototype.forEach.call(st.options, function (o) { if (o.value) STATES[o.value] = o.textContent; });

  // State (N-10, 2026-12-07): the map above the cards. A state chosen on it is the State filter's, so the map, the filter
  // and the address always agree.
  var mapBox = document.getElementById('pp-map'), usMap = null;
  function inState(p, s) { return s === 'abroad' ? !p.s : p.s === s; }
  function stateMap() {
    mapBox.hidden = set !== 'state';
    if (mapBox.hidden || !window.PeopleMap) return;
    if (!usMap) {
      var n = {};
      people.forEach(function (p) { if (!p.x) { var k = p.s || 'abroad'; n[k] = (n[k] || 0) + 1; } });
      usMap = window.PeopleMap(mapBox, n, STATES, function (k) { st.value = k; render(); });
    }
    usMap.show(st.value);
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function initials(n) {
    var w = n.replace(/\([^)]*\)|"[^"]*"|“[^”]*”/g, ' ').split(/\s+/).filter(function (x) { return /^[A-Z]/.test(x) && !/^(Jr|Sr|II|III)\.?,?$/.test(x); });
    return w.length ? (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')) : '?';
  }
  function card(p, plain) {                  // plain: no group headings above the cards
    var pic = p.t ? '<img src="' + esc(p.t) + '" width="120" height="150" alt="" loading="lazy"' + (p.a ? ' title="No portrait available: a related picture"' : '') + '>'
                  : '<span class="pp-mono" aria-hidden="true">' + esc(initials(p.n)) + '</span>';
    var meta = p.d || '';                 // dates only under each portrait (no state name)
    if (set === 'recent' && p.ad) meta = p.ad;     // Recently Updated: only the date the page was updated
    if (sort.value === 'updated') meta = p.up ? 'Updated ' + p.up : plain ? 'Date not recorded' : meta;   // under that heading: the life dates
    return '<li><a class="face" href="' + esc(p.u) + '">' + pic + '<span class="face-name">' + esc(p.n) + '</span>' +
      (meta ? '<span class="face-dates">' + esc(meta) + '</span>' : '') + '</a></li>';
  }
  // death year from the dates line ("1854–1942", "d. 1892", "d. c. 1840"); a lone year, or an open "1942–" (living),
  // is not taken as a death
  function died(p) { var d = p.d || '', m = d.match(/(\d{4})(?!.*\d{4})/); return m && /–\D*\d{4}|d\./.test(d) ? +m[1] : 0; }
  // "10/08/2014", "10/2014" or "2014" (people_cards.show_date) -> 20141008, 20141000, 20140000; 0 when not recorded
  function updated(p) { var a = (p.up || '').split('/').map(Number), y = a.pop(); return y ? y * 10000 + (a[0] || 0) * 100 + (a[1] || 0) : 0; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // the address of the view on screen, so it can be shared; the Inventory adds its own filters and order
  function address() {
    var params = new URLSearchParams(), term = q.value.trim().toLowerCase();
    if (set !== 'random') params.set('set', set);
    if (term) params.set('q', term); if (st.value) params.set('state', st.value); if (era.value) params.set('born', era.value);
    if (set === 'inventory') window.BioInventory.params(params);
    else if (sort.value !== defOrder()) params.set('order', sort.value);   // each view's own default order is left out
    var qs = params.toString(); history.replaceState(null, '', qs ? '?' + qs : location.pathname);
  }

  function render() {
    var term = q.value.trim().toLowerCase(), s = st.value, e = era.value.split('-').map(Number);
    var inv = set === 'inventory' && !!window.BioInventory;   // the Inventory draws its own table (inventory.js, X-21)
    function narrow(p) {                      // the Name, State and Born filters
      // the name as shown, or one of its other forms (N-07: "Raccoon Smith", "Wm. Pendleton", a maiden name)
      if (term && p.n.toLowerCase().indexOf(term) < 0 && (p.v || '').toLowerCase().indexOf(term) < 0) return false;
      if (s && !inState(p, s)) return false;
      return !era.value || !!(p.b && p.b >= e[0] && p.b <= e[1]);
    }
    var group = GROUPS[set];
    var list = people.filter(function (p) {
      // extra cards (e.g. a wife on her husband's page) only in their group; x=2 cards (people described on another
      // page, people-groups.csv group "everyone") only under Everyone
      if (p.x && !group && !(p.x === 2 && set === 'all')) return false;
      if (group && (!p.g || p.g.indexOf(set) < 0)) return false;
      if (set === 'key' && !p.f) return false;
      if (set === 'recent' && !p.r) return false;
      if (set === 'random' && (!p.t || p.a)) return false;   // Random: real portraits only (not graves or other photos)
      return narrow(p);
    });
    var groups = [];
    var ask = set === 'state' && !s && !term && !era.value;   // State, nothing chosen yet: the map alone
    if (ask || inv) list = [];
    sort.parentNode.hidden = inv;             // its columns sort instead
    grid.dataset.on = inv ? '1' : '';
    syncOrder(); stateMap();
    if (set === 'random') {                   // Random: a shuffled draw of exactly 3 full rows, however many columns fit
      shuffled = shuffled || shuffle(people); var ids = new Map(shuffled.map(function (p, i) { return [p, i]; }));
      list.sort(function (a, b) { return ids.get(a) - ids.get(b); }); list = list.slice(0, columns() * 3);
    }
    if (sort.value === 'set') {
      if (set === 'key') list.sort(function (a, b) { return a.f - b.f; });
      else if (set === 'recent') list.sort(function (a, b) { return a.r - b.r; });
    }
    else if (sort.value === 'died') list.sort(function (a, b) { return (died(a) || 9999) - (died(b) || 9999) || a.k.localeCompare(b.k); });
    else if (sort.value === 'born') list.sort(function (a, b) { return (a.b || 9999) - (b.b || 9999) || a.k.localeCompare(b.k); });
    else if (sort.value === 'updated') list.sort(function (a, b) { return updated(b) - updated(a) || a.k.localeCompare(b.k) || a.n.localeCompare(b.n); });
    else list.sort(function (a, b) { return a.k.localeCompare(b.k) || a.n.localeCompare(b.n); });

    var html = [], cur = null, open = false;
    var grouped = (set === 'all' || set === 'state') && list.length > 30;
    list.forEach(function (p) {
      var y = sort.value === 'died' ? died(p) : p.b;
      var g = !grouped ? '' : sort.value === 'updated' ? (updated(p) ? p.up.slice(-4) : 'Date not recorded') : sort.value !== 'name' ? (y ? Math.floor(y / 10) * 10 + 's' : 'Year unknown') : p.k.charAt(0).toUpperCase();
      if (g !== cur) {
        if (open) html.push('</ul>');
        if (g) { html.push('<h2 class="pp-group" id="g-' + esc(g) + '">' + esc(g) + '</h2>'); groups.push(g); }
        html.push('<ul class="face-list pp-list">'); open = true; cur = g;
      }
      html.push(card(p, !grouped));
    });
    if (open) html.push('</ul>');
    if (inv) window.BioInventory.show(grid, narrow, address);
    else grid.innerHTML = list.length ? html.join('') : ask ? '<p>Choose a state on the map, or from the State list.</p>' : '<p>No one matches. Try another name or clear a filter' +
      (set !== 'all' ? ', or <button type="button" class="pp-everyone">search everyone</button>' : '') + '.</p>';
    jump.innerHTML = groups.length > 3 ? '<strong>Jump to:</strong> ' + groups.map(function (g) { return '<a href="#g-' + esc(g) + '">' + esc(g) + '</a>'; }).join(' · ') : '';
    chips.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.set === set)); });
    var intro = null;                 // a set with its own intro (Women) replaces the page title and lede
    var mine = Array.prototype.filter.call(document.querySelectorAll('.pp-intro'), function (el) { return el.dataset.for === set; });
    if (mine.length) { if (!(set in PICK)) PICK[set] = Math.floor(Math.random() * mine.length); intro = mine[PICK[set]]; }   // several (Key Figures quotes): one at random per visit
    Array.prototype.forEach.call(document.querySelectorAll('.pp-intro'), function (el) { el.hidden = el !== intro; });
    shown = intro; fitMore();
    title.textContent = intro && intro.dataset.title || TITLE; lede.hidden = !!intro;
    address();
  }

  // a Read more with nothing under it (a Key Figures quote) shows only while the quote is cut at 3 lines. Checked
  // again whenever that can change after the first look: the box resized (window, zoom, style), a web font arriving
  // late, Read more closed. Otherwise a quote measured in a narrow window kept an empty Read more once widened.
  var shown = null;                              // the intro in the box now
  function fitMore() {
    if (!shown) return;
    var d = shown.querySelector('details'), p = shown.querySelector('p');
    if (d && !d.querySelector('p') && !d.open) d.hidden = p.scrollHeight <= p.clientHeight + 1;
  }
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () { fitMore(); });
    Array.prototype.forEach.call(document.querySelectorAll('.pp-intro > p:first-child'), function (p) { ro.observe(p); });
  }
  if (document.fonts) document.fonts.addEventListener('loadingdone', fitMore);
  document.addEventListener('toggle', function (e) { if (e.target.closest && e.target.closest('.pp-intro')) fitMore(); }, true);

  var lastW = window.innerWidth;                 // keep Random at 3 rows when the column count changes
  window.addEventListener('resize', function () { if (set === 'random' && window.innerWidth !== lastW) { lastW = window.innerWidth; render(); } });
  chips.forEach(function (b) {
    b.addEventListener('click', function () { if (b.dataset.set === 'random') shuffled = null;
      if (set === 'state') st.value = '';       // a state picked on the map is left behind with it (and State again: the whole map)
      set = b.dataset.set; syncOrder(); sort.value = defOrder(); render(); });
  });
  // name, state and era narrow the current choice (Key Figures in Texas, a random draw of 1800s births, …)
  [q, st, era].forEach(function (el) { el.addEventListener(el === q ? 'input' : 'change', render); });
  sort.addEventListener('change', render);
  grid.addEventListener('click', function (e) {     // "search everyone" when a filter empties a small set
    if (!e.target.closest('.pp-everyone')) return;
    set = 'all'; syncOrder(); sort.value = 'name'; render();
  });

  var p0 = new URLSearchParams(location.search);
  var s0 = p0.get('set') === 'minorities' ? 'heritage' : p0.get('set');   // old name of Black & Other Heritage
  set = ['key', 'all', 'recent', 'random', 'women', 'heritage', 'songwriters', 'state', 'inventory'].indexOf(s0) >= 0 ? s0 : 'random'; q.value = p0.get('q') || ''; st.value = p0.get('state') || '';
  era.value = p0.get('born') || ''; syncOrder();
  sort.value = ['name', 'born', 'died', 'updated'].indexOf(p0.get('order')) >= 0 ? p0.get('order') : defOrder();
  if (window.BioInventory) window.BioInventory.start(p0);
  if (st.selectedIndex < 0) st.value = ''; if (era.selectedIndex < 0) era.value = '';
  // the counts in the line under the title are written by the build; recount from the same list the cards use
  function counts() {
    var all = people.filter(function (p) { return !p.x; }), faces = all.filter(function (p) { return p.t && !p.a; });
    var na = document.getElementById('pp-n-all'), nf = document.getElementById('pp-n-faces');
    if (na) na.textContent = all.length.toLocaleString(); if (nf) nf.textContent = faces.length.toLocaleString();
  }
  fetch('/data/people.json').then(function (r) { return r.json(); }).then(function (d) { people = d; counts(); render(); })
    .catch(function () {
      var plain = grid.querySelector('.plain-list');         // the build's plain list (tools/plain_lists.py), still there
      if (plain) plain.classList.add('plain-list-on');
      else grid.textContent = "Couldn't load the list. Please reload.";
    });
})();
