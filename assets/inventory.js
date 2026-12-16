// People page, Inventory view (X-21, DEMO 2026-12-11): what each biography has and what it still needs, as a table to
// sort and filter. Rows come from /data/inventory.json (tools/bio_inventory.py). people.js calls show() when the
// Inventory button is chosen and passes its Name, State and Born filters as `match`.
// Three designs to compare, ?opt=a|b|c: a the table as asked for, b a worklist, c tasks above the table. The bar that
// switches them is for choosing only and goes when one is picked.
window.BioInventory = (function () {
  var PAGE = 100, box, match, changed, rows = null, article = 150, loading = false;
  var opt = 'a', scope = 'page', needs = {}, sort = null, down = false, limit = PAGE, faces = {};

  function quotes(r) { return r.qb + r.qa; }
  // what can be missing: button, the word in the Needs column, the test
  var GAP = {
    pictures: ['No Pictures', 'pictures', function (r) { return !r.pi; }],
    quotes: ['No Quotes', 'quotes', function (r) { return !quotes(r); }],
    grave: ['No Grave', 'grave', function (r) { return !r.gr && !r.lv; }],
    article: ['No Article', 'article', function (r) { return r.w < article; }],
    portrait: ['No Portrait', 'portrait', function (r) { return !r.po; }],
    sources: ['No Sources', 'sources', function (r) { return !r.so; }],
    gps: ['Grave, No GPS', 'GPS', function (r) { return r.gr === 1; }]
  };
  var ASKED = ['pictures', 'quotes', 'grave'], ALL = ASKED.concat(['article', 'portrait', 'sources', 'gps']);
  function gaps(r) { return ['article', 'portrait', 'quotes', 'sources', 'grave', 'gps'].filter(function (k) { return GAP[k][2](r); }); }

  // columns: key, heading, value to sort by, what the first click puts first (counts: fewest, which is the work to do)
  var COLS = {
    name: ['Name', function (r) { return r.k; }],
    article: ['Article', function (r) { return r.w >= article ? 1 : 0; }],
    pictures: ['Pictures', function (r) { return r.pi; }],
    quotes: ['Quotes', quotes],
    sources: ['Sources', function (r) { return r.so; }],
    grave: ['Known Grave', function (r) { return opt === 'a' ? (r.gr ? 1 : 0) : r.gr; }],
    needs: ['Still Needs', function (r) { return -gaps(r).length; }]
  };
  function columns() { var c = ['name', 'article', 'pictures', 'quotes', 'sources', 'grave']; return opt === 'b' ? c.concat('needs') : c; }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(n) { return n.toLocaleString(); }
  function initials(n) {
    var w = n.replace(/\([^)]*\)|"[^"]*"|“[^”]*”/g, ' ').split(/\s+/).filter(function (x) { return /^[A-Z]/.test(x) && !/^(Jr|Sr|II|III|Dr|Rev)\.?,?$/.test(x); });
    return w.length ? w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '') : '?';
  }
  function face(r) {
    return r.t ? '<img src="' + esc(r.t) + '" width="44" height="55" alt="" loading="lazy">' : '<span class="pp-mono inv-mono" aria-hidden="true">' + esc(initials(r.n)) + '</span>';
  }
  function mark(yes, label, note) {
    return '<span role="img" aria-label="' + label + '" title="' + label + '">' + (yes ? '✅' : '❌') + '</span>' + (note ? '<small>' + note + '</small>' : '');
  }
  function count(n, title) { return '<span' + (title ? ' title="' + esc(title) + '"' : '') + (n ? '' : ' class="inv-zero"') + '>' + n + '</span>'; }

  function cell(k, r) {
    if (k === 'article') return mark(r.w >= article, r.np ? 'No page yet' : r.w >= article ? 'Has an article' : 'No article, or only a few lines');
    if (k === 'pictures') return count(r.pi, r.pi && !r.po ? 'None of them is a portrait' : '') + (opt !== 'a' && r.pi && !r.po ? '<small>no portrait</small>' : '');
    if (k === 'quotes') return count(quotes(r), quotes(r) ? r.qb + ' by, ' + r.qa + ' about' : '');
    if (k === 'sources') return count(r.so);
    if (k === 'grave' && r.lv) return '<span class="inv-zero" title="No death date on the page">–</span>';
    if (k === 'grave') return mark(r.gr, ['No known grave', 'Grave known, no GPS', 'Grave known, with GPS'][r.gr], opt !== 'a' && r.gr === 1 ? 'no GPS' : '');
    return gaps(r).map(function (g) { return '<span class="inv-need">' + GAP[g][1] + '</span>'; }).join(' ') || '<span class="inv-done">Complete</span>';
  }
  function row(r) {
    var name = r.u ? '<a href="' + esc(r.u) + '">' + esc(r.n) + '</a>' : esc(r.n);
    var under = [r.d, r.np ? (r.u ? 'told on another page' : r.pl ? 'buried: ' + r.pl : '') : ''].filter(Boolean).map(esc).join(' · ');
    return '<tr><td class="inv-face">' + face(r) + '</td>' + columns().map(function (k) {
      return k === 'name' ? '<th scope="row" class="inv-name">' + name + (under ? '<small>' + under + '</small>' : '') + '</th>'
        : '<td class="inv-' + k + '" data-label="' + COLS[k][0] + '">' + cell(k, r) + '</td>';
    }).join('') + '</tr>';
  }

  function inScope(r) { return scope === 'all' || (scope === 'none') === !!r.np; }
  function chosen() { return ALL.filter(function (k) { return needs[k]; }); }

  var TASKS = [
    ['Find a Portrait', 'A face for a page that has none. An old photograph, or a page from a lectureship book, will do.', 'page', 'portrait'],
    ['Find a Grave', 'The burial place is not known to us.', 'page', 'grave'],
    ['Pin a Grave', 'We know the cemetery. A visit, or a phone’s location, gives the exact spot.', 'page', 'gps'],
    ['Name a Source', 'A book, paper or obituary that backs up what the page says.', 'page', 'sources'],
    ['Write a First Article', 'Preachers whose graves are listed, but who have no page yet.', 'none', 'article']
  ];
  function tasks() {
    return '<div class="inv-tasks">' + TASKS.map(function (t, i) {
      var list = rows.filter(function (r) { return (t[2] === 'none') === !!r.np && GAP[t[3]][2](r) && match(r); });
      if (!faces[i] || faces[i].some(function (r) { return list.indexOf(r) < 0; }) || !faces[i].length) faces[i] = list.slice().sort(function () { return Math.random() - .5; }).slice(0, 3);
      return '<div class="panel inv-task"><h2>' + t[0] + '</h2><p>' + t[1] + '</p><p class="inv-eg">' +
        faces[i].map(function (r) { return r.u ? '<a href="' + esc(r.u) + '">' + esc(r.n) + '</a>' : esc(r.n); }).join(', ') +
        (list.length > 3 ? ' …' : '') + '</p><button type="button" data-task="' + i + '">Show all ' + num(list.length) + '</button></div>';
    }).join('') + '</div>';
  }

  function draw() {
    if (!rows) return;
    var base = rows.filter(function (r) { return inScope(r) && match(r); }), on = chosen();
    var list = base.filter(function (r) { return on.every(function (k) { return GAP[k][2](r); }); });
    var key = sort || (opt === 'b' ? 'needs' : 'name'), val = COLS[key][1], dir = down ? -1 : 1;
    list.sort(function (a, b) {
      var x = val(a), y = val(b);
      return (typeof x === 'string' ? x.localeCompare(y) : x - y) * dir || a.k.localeCompare(b.k) || a.n.localeCompare(b.n);
    });
    var html = '<div class="inv-demo" role="group" aria-label="Design options">Demo: compare <button type="button" data-opt="a">A. The table</button>' +
      '<button type="button" data-opt="b">B. Worklist</button><button type="button" data-opt="c">C. Tasks first</button></div>';
    if (opt === 'c') html += tasks();
    html += '<div class="inv-bar"><div class="pp-chips" role="group" aria-label="Show only people with">' +
      (opt === 'a' ? ASKED : ALL).map(function (k) {
        var n = base.filter(function (r) { return GAP[k][2](r) && on.every(function (o) { return GAP[o][2](r); }); }).length;
        return '<button type="button" data-need="' + k + '" aria-pressed="' + !!needs[k] + '">' + GAP[k][0] + ' <span class="inv-n">' + num(n) + '</span></button>';
      }).join('') + '</div><label>Who <select class="inv-scope"><option value="page">People with a page</option>' +
      '<option value="none">No page yet</option><option value="all">Everyone</option></select></label></div>';
    html += '<p class="inv-total" aria-live="polite">' + num(list.length) + (list.length === 1 ? ' person' : ' people') + '</p>';
    if (list.length) {
      html += '<div class="inv-wrap"><table class="inv"><thead><tr><td class="inv-face"></td>' + columns().map(function (k) {
        var mine = k === key;
        return '<th scope="col" class="inv-' + k + '"' + (mine ? ' aria-sort="' + (down ? 'descending' : 'ascending') + '"' : '') + '><button type="button" data-sort="' + k + '">' +
          COLS[k][0] + '<span class="inv-arrow" aria-hidden="true">' + (mine ? (down ? '▼' : '▲') : '') + '</span></button></th>';
      }).join('') + '</tr></thead><tbody>' + list.slice(0, limit).map(row).join('') + '</tbody></table></div>';
      if (list.length > limit) html += '<p class="inv-more"><button type="button" data-more>Show ' + Math.min(PAGE, list.length - limit) + ' more</button></p>';
    } else html += '<p>No one matches. Clear a filter, or try another name.</p>';
    box.innerHTML = html;
    box.querySelector('.inv-scope').value = scope;
    Array.prototype.forEach.call(box.querySelectorAll('[data-opt]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.opt === opt)); });
  }

  function again(sel) { limit = PAGE; draw(); changed(); var b = sel && box.querySelector(sel); if (b) b.focus(); }
  function listen() {
    if (box.dataset.inv) return;
    box.dataset.inv = '1';
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'), d = b && b.dataset;
      if (!b) return;
      if (d.opt) { opt = d.opt; sort = null; down = false; if (opt === 'a') needs = { pictures: needs.pictures, quotes: needs.quotes, grave: needs.grave }; again('[data-opt="' + opt + '"]'); }
      else if (d.need) { needs[d.need] = !needs[d.need]; again('[data-need="' + d.need + '"]'); }
      else if (d.sort) { var was = sort || (opt === 'b' ? 'needs' : 'name'); down = was === d.sort ? !down : false; sort = d.sort; again('[data-sort="' + d.sort + '"]'); }
      else if (d.task) { var t = TASKS[d.task]; scope = t[2]; needs = {}; if (t[2] === 'page') needs[t[3]] = true; again(); box.querySelector('.inv-bar').scrollIntoView({ block: 'start' }); }
      else if ('more' in d) { limit += PAGE; draw(); }
    });
    box.addEventListener('change', function (e) { if (e.target.matches('.inv-scope')) { scope = e.target.value; again('.inv-scope'); } });
  }

  return {
    // read the view's own part of the address once, at load
    start: function (p) {
      if (/^[abc]$/.test(p.get('opt'))) opt = p.get('opt');
      if (/^(page|none|all)$/.test(p.get('who'))) scope = p.get('who');
      (p.get('needs') || '').split('.').forEach(function (k) { if (GAP.hasOwnProperty(k)) needs[k] = true; });
      var s = p.get('sort') || ''; down = s[0] === '-'; s = s.replace('-', '');
      if (COLS.hasOwnProperty(s)) sort = s; else down = false;
    },
    params: function (p) {
      if (opt !== 'a') p.set('opt', opt); if (scope !== 'page') p.set('who', scope);
      if (chosen().length) p.set('needs', chosen().join('.')); if (sort) p.set('sort', (down ? '-' : '') + sort);
    },
    show: function (el, test, onChange) {
      box = el; match = test; changed = onChange; limit = PAGE; listen();
      if (rows) return draw();
      box.innerHTML = '<p>Loading…</p>';
      if (loading) return;
      loading = true;
      fetch('/data/inventory.json').then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (d) { rows = d.rows; article = d.article; if (box.dataset.on) draw(); })
        .catch(function () { loading = false; box.textContent = "Couldn't load the list. Please reload."; });
    }
  };
})();
