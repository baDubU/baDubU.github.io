// Locations and Events (locations-events.html, 2026-12-03), modelled on the People page (people.js). Ways to choose:
// Show: All · Churches · Historic Sites · Schools & Colleges · Cemeteries · Events · Families & Other;
// Picks: Key Places & Events (default) · 3D Models · Recently Updated · Random. Then narrow by a word, a state or
// country, or when; order by the choice's own order (Key: curated, Recently Updated: newest first, Random: shuffled),
// by title (first, and the default where a choice has no order of its own), state or country (groups) or year (groups by period). Two views of the same choice (I-136, 2026-12-12):
// Cards (pictures) and List (rows; the old Locations page). Both give the same facts. The entries come from
// planning/locations.csv, built into the page by tools/special_pages.py. The current choice is kept in the address
// (?set=church&state=kentucky&view=list…) so a view can be shared.
(function () {
  var D = JSON.parse(document.getElementById('le-data').textContent);
  var grid = document.getElementById('le-grid'), jump = document.getElementById('le-jump');
  var q = document.getElementById('le-q'), st = document.getElementById('le-state'), era = document.getElementById('le-era');
  var sort = document.getElementById('le-sort');
  var total = document.getElementById('le-total');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.le-sets button'));
  var views = Array.prototype.slice.call(document.querySelectorAll('.le-views button'));
  var KIND = { church: 'Meetinghouse or church', site: 'Historic site', school: 'School or college', cemetery: 'Cemetery',
               event: 'Event', uncatalogued: 'Family or other' };
  var SETS = ['key', 'random', 'model', 'recent', 'all'].concat(Object.keys(KIND));
  var OWN = { key: 'Curated order', recent: 'Newest first', random: 'Shuffled' };   // sets with an order of their own
  var ERAS = [[0, 1799, 'Before 1800'], [1800, 1839, '1800–1839'], [1840, 1879, '1840–1879'], [1880, 1919, '1880–1919'],
              [1920, 9999, '1920 or later']];
  var set = 'key', view = 'cards', shuffled = null;
  var ownOpt = document.createElement('option'); ownOpt.value = 'set';
  function defOrder() { return OWN[set] ? 'set' : 'name'; }
  function syncOrder() {                      // the "own order" choice is offered only on sets that have one
    if (OWN[set]) { ownOpt.textContent = OWN[set]; if (ownOpt.parentNode !== sort) sort.insertBefore(ownOpt, sort.options[1]); }   // under Title A–Z
    else { if (sort.value === 'set') sort.value = 'name'; if (ownOpt.parentNode) sort.removeChild(ownOpt); }
  }
  function columns() {                        // how many cards fit in a row right now
    var ul = document.createElement('ul'); ul.className = 'place-list'; ul.style.visibility = 'hidden';
    grid.appendChild(ul); var n = getComputedStyle(ul).gridTemplateColumns.split(' ').length || 1; grid.removeChild(ul); return n;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bare(t) { return t.replace(/^["“]|^(The|A|An) /, '').toLowerCase(); }   // "The Campbell Mansion" under C
  function eraOf(y) { for (var i = 0; i < ERAS.length; i++) if (y >= ERAS[i][0] && y <= ERAS[i][1]) return ERAS[i][2]; return 'Year not given'; }
  function card(c) {
    var pic = c.i ? '<img src="' + esc(c.i) + '" width="360" height="270" alt="" loading="lazy">'
                  : '<span class="place-blank" aria-hidden="true"></span>';
    return '<li><a class="place" href="' + esc(c.u) + '">' + pic +
      '<span class="place-name">' + esc(c.t) + '</span><span class="place-meta">' + esc(facts(c, c.p).join(' · ')) + '</span>' +
      (c.n ? '<span class="place-note">' + esc(c.n) + '</span>' : '') + (KIND[set] ? '' : tag(c)) + '</a>' +
      (c.m ? '<a class="place-3d" href="' + esc(c.m) + '" aria-label="' + esc(c.t) + ': 3D model">3D model</a>' : '') + '</li>';
  }
  function facts(c, place) { return [place, c.yd, set === 'recent' && c.rd ? 'Updated ' + c.rd : ''].filter(Boolean); }
  function tag(c) { return KIND[c.k] ? '<span class="lb-tag">' + KIND[c.k] + '</span>' : ''; }   // left out when one kind is chosen
  function row(c, underState) {               // List: the same facts on a line; under a state's heading only the town
    var sub = facts(c, underState ? c.pl : c.p).map(esc).concat(KIND[set] ? [] : tag(c)).filter(Boolean).join(' · ');
    return '<li class="au-rec"><span class="au-main"><a class="au-t" href="' + esc(c.u) + '">' + esc(c.t) + '</a>' +
      (c.n ? '<span class="au-note">' + esc(c.n) + '</span>' : '') + (sub ? '<span class="au-sub">' + sub + '</span>' : '') + '</span>' +
      (c.m ? '<a class="ls-fmt" href="' + esc(c.m) + '" aria-label="' + esc(c.t) + ': 3D model">3D model</a>' : '') + '</li>';
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function render() {
    var term = q.value.trim().toLowerCase(), s = st.value, e = era.value.split('-').map(Number);
    var list = D.filter(function (c) {
      if (set === 'key' && !c.f) return false;
      if (set === 'model' && !c.m) return false;
      if (set === 'recent' && !c.r) return false;
      if (set === 'random' && !c.i) return false;             // Random: cards with a picture
      if (KIND[set] && c.k !== set) return false;
      if (term && (c.t + ' ' + c.p + ' ' + c.n + ' ' + c.yd + ' ' + (KIND[c.k] || '')).toLowerCase().indexOf(term) < 0) return false;
      if (s && c.s !== s) return false;
      if (era.value && !(c.y && c.y >= e[0] && c.y <= e[1])) return false;
      return true;
    });
    syncOrder();
    if (set === 'random') {                   // Random: a shuffled draw of exactly 3 full rows, however many columns fit
      shuffled = shuffled || shuffle(D); var ids = new Map(shuffled.map(function (c, i) { return [c, i]; }));
      list.sort(function (a, b) { return ids.get(a) - ids.get(b); }); list = list.slice(0, view === 'list' ? 12 : columns() * 3);
    }
    if (sort.value === 'set') {
      if (set === 'key') list.sort(function (a, b) { return a.f - b.f; });
      else if (set === 'recent') list.sort(function (a, b) { return a.r - b.r; });
    }
    else if (sort.value === 'year') list.sort(function (a, b) { return (a.y || 9999) - (b.y || 9999) || bare(a.t).localeCompare(bare(b.t)); });
    else if (sort.value === 'name') list.sort(function (a, b) { return bare(a.t).localeCompare(bare(b.t)); });
    else list.sort(function (a, b) { return a.x - b.x || a.sn.localeCompare(b.sn) || bare(a.t).localeCompare(bare(b.t)); });

    // headings: by state or country, or by period for the year order: always in the List, in Cards once there are
    // enough to need them
    var asList = view === 'list', grouped = (asList || list.length > 12) && (sort.value === 'state' || sort.value === 'year');
    var html = [], groups = [], cur = null, open = false, n = {};
    function head(c) { return !grouped ? '' : sort.value === 'year' ? eraOf(c.y || 0) : c.sn; }
    list.forEach(function (c) { var g = head(c); n[g] = (n[g] || 0) + 1; });
    list.forEach(function (c) {
      var g = head(c);
      if (g !== cur || !open) {
        if (open) html.push('</ul>');
        if (g) { html.push('<h2 class="pp-group" id="g-' + groups.length + '">' + esc(g) + ' <span class="lb-gn">' + n[g] + '</span></h2>'); groups.push(g); }
        html.push(asList ? '<ul class="au-recs au-years">' : '<ul class="place-list">'); open = true; cur = g;
      }
      html.push(asList ? row(c, grouped && sort.value === 'state') : card(c));
    });
    if (open) html.push('</ul>');
    grid.innerHTML = list.length ? html.join('') : '<p>Nothing matches. Try another word or clear a filter' +
      (set !== 'all' ? ', or <button type="button" class="pp-everyone">look in All</button>' : '') + '.</p>';
    jump.innerHTML = groups.length > 3 ? '<strong>Jump to:</strong> ' + groups.map(function (g, i) {
      return '<a href="#g-' + i + '">' + esc(g) + '</a>'; }).join(' · ') : '';
    chips.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.set === set)); });
    views.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === view)); });
    total.textContent = list.length === D.length ? 'All ' + D.length + ' pages' : list.length + ' of ' + D.length + ' pages';
    var params = new URLSearchParams();
    if (set !== 'key') params.set('set', set);
    if (term) params.set('q', term); if (s) params.set('state', s); if (era.value) params.set('when', era.value);
    if (sort.value !== defOrder()) params.set('order', sort.value);   // each view's own default order is left out
    if (view !== 'cards') params.set('view', view);
    var qs = params.toString(); history.replaceState(null, '', qs ? '?' + qs : location.pathname);
  }

  var lastW = window.innerWidth;                 // keep Random at 3 rows when the column count changes
  window.addEventListener('resize', function () { if (set === 'random' && view === 'cards' && window.innerWidth !== lastW) { lastW = window.innerWidth; render(); } });
  chips.forEach(function (b) {
    b.addEventListener('click', function () { if (b.dataset.set === 'random') shuffled = null; set = b.dataset.set; syncOrder(); sort.value = defOrder(); render(); });
  });
  views.forEach(function (b) { b.addEventListener('click', function () { view = b.dataset.view; render(); }); });
  [q, st, era].forEach(function (el) { el.addEventListener(el === q ? 'input' : 'change', render); });
  sort.addEventListener('change', render);
  grid.addEventListener('click', function (e) {     // "look in All" when a filter empties a smaller set
    if (!e.target.closest('.pp-everyone')) return;
    set = 'all'; syncOrder(); sort.value = defOrder(); render();
  });

  var p0 = new URLSearchParams(location.search);
  set = SETS.indexOf(p0.get('set')) >= 0 ? p0.get('set') : 'key';
  view = p0.get('view') === 'list' ? 'list' : 'cards';
  q.value = p0.get('q') || ''; st.value = p0.get('state') || ''; era.value = p0.get('when') || '';
  syncOrder();
  sort.value = ['state', 'name', 'year'].indexOf(p0.get('order')) >= 0 ? p0.get('order') : defOrder();
  if (st.selectedIndex < 0) st.value = ''; if (era.selectedIndex < 0) era.value = '';
  document.querySelector('.le-controls').hidden = false;
  render();
})();
