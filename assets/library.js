// The Library (library.html, 2026-11-29): the Audio & Video, Books and Lessons pages as one list, from
// /data/library.json (written by tools/library_page.py from the owner's three pages). Two rows of chips: what to show
// (All · Audio · Video · Books · Articles · Journals · Lessons) and how (Person · Year · Subject · Alphabetical). The "Original list" view (his pages as
// they were) was retired 2026-11-30; it is in archive/, and an old ?view=original opens Person. The choice is kept in
// the address (?kind=book&view=year&q=…) so it can be shared; the old addresses (audio/index.htm, books/books.htm,
// lessons/index.htm) arrive here with their kind. Drawn in the Audio page's style (au-* classes in site.css).
// ?person=<biography address> (C-12, 2026-12-02) shows only that person's card: the standard "Hear <Name>: Audio And
// Video In The Library" line at the foot of a biography links here (procedures/biography-rules.md). The card ids
// (p63 ...) are renumbered by each build, so a biography links by its own address instead. With &role=by only what the
// person wrote, with &role=about only what others wrote about the person, recordings left out (the Writings and Books
// About of a biography's "On This Site", tools/bio_icons.py, 2026-12-22).
// Journals (2026-12-12): each opens to its issues by year. Under the Journals button each has a card of the same size as the other
// kinds' (owner, 2027-01-01; plain rows before), and the Show by buttons are hidden there. In the other lists a journal stands with its editors.
(function () {
  var list = document.getElementById('lb-list');
  var jump = document.getElementById('lb-jump'), q = document.getElementById('lb-q'), total = document.getElementById('lb-total');
  var controls = document.querySelector('.lb-controls');
  var kindChips = Array.prototype.slice.call(document.querySelectorAll('.lb-kinds button'));
  var viewChips = Array.prototype.slice.call(document.querySelectorAll('.lb-views button'));
  var intros = Array.prototype.slice.call(document.querySelectorAll('.lb-intro'));
  var D = null, P = {}, kind = 'all', view = 'person';
  var only = null, onlyParam = '', onlyNote = null;   // ?person=: the ids of that biography's card(s)
  var role = '';                                       // &role=by or about (with ?person=)
  var KINDS = ['all', 'audio', 'video', 'book', 'article', 'journal', 'lesson'], VIEWS = ['person', 'year', 'subject', 'alpha'];
  var KIND_NAME = { audio: 'Audio', video: 'Video', book: 'Book', article: 'Article', journal: 'Journal', lesson: 'Lesson' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function initials(n) {
    var w = n.replace(/\([^)]*\)|"[^"]*"|“[^”]*”/g, ' ').split(/\s+/).filter(function (x) { return /^[A-Z]/.test(x) && !/^(Jr|Sr|II|III|Dr)\.?,?$/.test(x); });
    return w.length ? (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')) : '?';
  }
  // a small oval portrait (or initials), linked to the biography when there is one
  function face(n, img, url, size) {
    var pic = img ? '<img src="' + esc(img) + '" alt="" loading="lazy" width="' + (size === 'big' ? 72 : 34) + '" height="' + (size === 'big' ? 90 : 42) + '">'
                  : '<span class="pp-mono" aria-hidden="true">' + esc(initials(n)) + '</span>';
    var cls = 'au-face au-face-' + size;
    return url ? '<a class="' + cls + '" href="' + esc(url) + '" title="' + esc(n) + '" tabindex="-1" aria-hidden="true">' + pic + '</a>'
               : '<span class="' + cls + '" title="' + esc(n) + '" aria-hidden="true">' + pic + '</span>';
  }
  function faces(p, size) {                         // a group (the Open Forum): its people's portraits side by side
    if (!p.g) return face(p.n, p.i, p.p, size);
    if (!p.f.length) return '<span class="au-face au-face-' + size + ' lb-groupface" aria-hidden="true"><span class="pp-mono">' +
      (/book|histor|sermon|sketch|church|kentucky/i.test(p.n) ? '❦' : esc(initials(p.n))) + '</span></span>';
    return '<span class="au-faces">' + p.f.map(function (f) { return face(f.n, f.i, f.p, size); }).join('') + '</span>';
  }
  function pName(p) {
    if (p.g) return p.f.length ? p.f.map(pName).join(' &amp; ') : '';
    return p.p ? '<a href="' + esc(p.p) + '">' + esc(p.n) + '</a>' : esc(p.n);
  }
  function when(r) { return r.y ? String(r.y) : r.dc ? r.dc + 's' : ''; }
  function isKind(r, k) { return k === 'all' || r.k.indexOf(k) >= 0; }
  function kindTag(r) { return r.k.map(function (k) { return KIND_NAME[k]; }).join(' · '); }
  function fileBtn(f, label) {
    var z = f.z ? ' <span class="lb-z">' + esc(f.z.replace(/^(PDF|Word) /, '')) + '</span>' : '';
    return '<a class="ls-fmt" href="' + esc(f.u) + '"' + (f.x ? ' target="_blank" rel="noopener"' : '') +
      (f.z ? ' title="' + esc(f.z) + '"' : '') + '>' + esc(label || f.l) + z + (f.x ? ' <span aria-hidden="true">↗</span>' : '') + '</a>';
  }
  function buttons(r) { return '<span class="lb-files">' + r.f.map(function (f) { return fileBtn(f); }).join('') + '</span>'; }
  // a tour video's chapters (tools/video_chapters.py, I-49): each time opens the video at that point (#t=seconds)
  function clock(t) { var h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  function chapters(r) {
    if (!r.ch || !r.ch.length) return '';
    var v = r.f.filter(function (f) { return f.l === 'Video'; })[0] || r.f[0];
    return '<details class="video-chapters"><summary>Chapters (' + r.ch.length + ')</summary><ol>' + r.ch.map(function (c) {
      return '<li><a href="' + esc(v.u) + '#t=' + c[0] + '"><span class="vc-t">' + clock(c[0]) + '</span> ' + esc(c[1]) + '</a></li>';
    }).join('') + '</ol><p class="vc-note">Chapter titles written by Claude Opus 5.5 from the transcript.</p></details>';
  }
  function sub(bits) { bits = bits.filter(Boolean); return bits.length ? '<span class="au-sub">' + bits.join(' · ') + '</span>' : ''; }
  function side(bits) { bits = bits.filter(Boolean); return bits.length ? '<span class="au-side">' + bits.join(' · ') + '</span>' : ''; }
  // "by Robert Richardson" on a book on Alexander Campbell's card; not on the author's own card
  function byLine(r, cardId) { return !r.bl || !r.bl.length || r.au.indexOf(cardId) >= 0 ? '' : byText(r); }
  function byText(r) {
    var names = r.bl.map(function (b) { return b[1] ? '<a href="' + esc(b[1]) + '">' + esc(b[0]) + '</a>' : esc(b[0]); });
    if (names.length > 2) names = [names.slice(0, -1).join(', '), names[names.length - 1]];   // a journal's editors
    return names.length ? (r.js || r.ed ? 'edited by ' : 'by ') + names.join(' and ') : '';
  }
  function seeAlso(r) {
    return r.sa && r.sa.length ? '<span class="au-note">See also ' + r.sa.map(function (s) { return '<a href="' + esc(s[1]) + '">' + esc(s[0]) + '</a>'; }).join(', ') + '</span>' : '';
  }
  function marks(r) {
    return [esc(when(r)), esc(r.dur), esc(r.sz), r.du ? '<span title="The owner marked this date uncertain (*DU)">date uncertain</span>' : ''];
  }

  // a journal: its name, years and editors, opening to its own page and its issues by year. The issues (over 1,100 for
  // Word and Work) are written into the page only when it is first opened (the 'toggle' listener below)
  function scans(r) { return r.nj.toLocaleString('en-US') + ' ' + (r.nj === 1 ? r.un.replace(/s$/, '') : r.un); }
  function journalRow(r, opts) {
    var who = P[r.ps], bits = [esc(r.yr), esc(scans(r)), r.tx && r.un !== 'texts' ? 'Text' : ''], by = opts.card ? byLine(r, opts.card) : byText(r);
    if (!opts.card && kind === 'all') bits.push('<span class="lb-tag">Journal</span>');
    var lead = opts.card ? '' : '<span class="au-when">' + esc(when(r) || '—') + '</span>' + faces(who, 'small');
    var head = opts.card ? '<span class="au-sumline"><span class="au-t">' + esc(r.t) + '</span>' + side(bits) + '</span>' +
        (by ? '<span class="au-note">' + by + '</span>' : '')
      : '<span class="au-t">' + esc(r.t) + '</span>' + sub([by].concat(bits));
    return '<li class="au-rec au-series lb-journal' + (opts.card ? ' au-line' : '') + '">' + lead +
      '<details class="au-main" data-journal="' + r.o + '"><summary>' + head + '</summary><div class="lb-issues"></div></details></li>';
  }
  // the Journals button: a card for each, with its editors' portraits, as a person's card has (owner, 2027-01-01)
  function journalCard(r, n) {
    var eds = r.s.map(function (id) { return P[id]; }).filter(function (p) { return p && !p.g; });
    var pics = eds.length ? '<span class="au-faces">' + eds.map(function (p) { return face(p.n, p.i, p.p, 'big'); }).join('') + '</span>' : faces(P[r.ps], 'big');
    return '<section class="au-card lb-jcard" data-n="' + n + '"><div class="au-who">' + pics + '<div><h3 class="au-name"><a href="' + esc(r.f[0].u) + '">' + esc(r.t) +
      '</a></h3><p class="au-dates">' + [esc(r.yr), esc(scans(r)), r.tx && r.un !== 'texts' ? 'Text' : ''].filter(Boolean).join(' · ') + '</p></div></div>' +
      '<p class="au-note lb-jby">' + byText(r) + '</p><ul class="au-recs"><li class="au-rec au-series au-line lb-journal"><details class="au-main" data-journal="' + r.o +
      '"><summary><span class="au-t">' + (r.js.some(function (g) { return /^\d{4}$/.test(g[0]); }) ? 'Issues by year' : 'Issues') + '</span></summary><div class="lb-issues"></div></details></li></ul></section>';
  }
  function decade(g) { return /^\d{4}$/.test(g) ? g.slice(0, 3) + '0s' : ''; }
  function issuesHtml(r) {
    var seen = {}, jumps = [];
    var years = r.js.map(function (g) {
      var d = decade(g[0]), first = d && !seen[d];
      if (first) { seen[d] = 1; jumps.push('<button type="button" data-decade="' + d + '">' + d + '</button>'); }
      return '<li' + (first ? ' data-d="' + d + '"' : '') + '>' + (g[0] ? '<strong class="lb-year">' + esc(g[0]) + '</strong>' : '') + '<span class="lb-yearfiles">' +
        g[1].map(function (f) { return '<a class="ls-fmt" href="' + esc(f[1]) + '"' + (r.tx ? ' target="_blank" rel="noopener"' : '') + (g[0] ? ' aria-label="' + esc(f[0] + ', ' + g[0]) + '"' : '') + '>' + esc(f[0]) + '</a>'; }).join('') + '</span></li>';
    }).join('');
    return '<p class="lb-jpage"><a href="' + esc(r.f[0].u) + '">' + esc(r.t) + ': the journal’s page</a></p>' +
      (jumps.length > 3 ? '<p class="lb-decades"><span class="lb-label">Jump to</span> ' + jumps.join(' ') + '</p>' : '') +
      '<ul class="lb-yearlist">' + years + '</ul>';
  }
  list.addEventListener('toggle', function (e) {           // 'toggle' doesn't bubble: caught on the way down
    var d = e.target, box = d.open && d.dataset && d.dataset.journal && d.querySelector('.lb-issues');
    if (!box || box.firstChild) return;
    var r = D.items.filter(function (x) { return x.o === +d.dataset.journal; })[0];
    if (r) box.innerHTML = issuesHtml(r);
  }, true);
  list.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-decade]');
    if (!b) return;
    var li = b.closest('.lb-issues').querySelector('li[data-d="' + b.dataset.decade + '"]');
    li.scrollIntoView({ block: 'start' });
    li.querySelector('a').focus({ preventScroll: true });
  });

  // one item: on a card, the title then year · time · size in grey at the right; in a list, the year and who first
  function row(r, opts) {
    if (r.js) return journalRow(r, opts);
    var by = byLine(r, opts.card);
    if (opts.card) {
      return '<li class="au-rec au-line"><span class="au-main"><span class="au-t">' + esc(r.t) + '</span>' +
        (r.m ? '<span class="au-note">' + esc(r.m) + '</span>' : '') + (by ? '<span class="au-note">' + by + '</span>' : '') + seeAlso(r) + chapters(r) +
        '</span>' + side(marks(r)) + buttons(r) + '</li>';
    }
    var who = P[r.ps];
    var lead = '<span class="au-when">' + esc(when(r) || '—') + '</span>' + faces(who, 'small');
    // who: the person it is about or by, then "by …" when someone else wrote or gave it
    var bits = who.g ? [byText(r)] : [pName(who), byLine(r, r.ps)];
    if (kind === 'all') bits.push('<span class="lb-tag">' + esc(kindTag(r)) + '</span>');
    if (r.dur) bits.push(esc(r.dur));
    if (r.sz) bits.push(esc(r.sz));
    if (r.du) bits.push('<span title="The owner marked this date uncertain (*DU)">date uncertain</span>');
    var note = r.k.indexOf('lesson') >= 0 && r.cg ? r.cg + (r.m ? ' · ' + r.m : '') : r.m;
    return '<li class="au-rec">' + lead + '<span class="au-main"><span class="au-t">' + esc(r.t) + '</span>' +
      (note ? '<span class="au-note">' + esc(note) + '</span>' : '') + seeAlso(r) + sub(bits) + chapters(r) + '</span>' + buttons(r) + '</li>';
  }
  // a series (the Open Forum tapes of one year, Bolick's New Testament): one row that opens
  function seriesRow(rs, opts) {
    var r0 = rs[0], who = P[r0.ps];
    var lead = opts.card ? '' : '<span class="au-when">' + esc(when(r0) || '—') + '</span>' + faces(who, 'small');
    var bits = [];
    if (!opts.card) bits.push(pName(who)); else if (when(r0)) bits.push(esc(when(r0)));
    bits.push(rs.length + ' recordings');
    // each part: its recording, then its transcript's Text button when it has one (T-30)
    var parts = rs.map(function (r) {
      var tx = r.f.filter(function (f) { return f.l === 'Text'; })[0];
      return '<li>' + fileBtn(r.f[0], r.pt || r.t) + (tx ? fileBtn(tx) : '') + (r.dur ? '<span class="au-dur">' + esc(r.dur) + '</span>' : '') + '</li>';
    }).join('');
    var head = opts.card ? '<span class="au-sumline"><span class="au-t">' + esc(r0.sr) + '</span>' + side(bits) + '</span>'
                         : '<span class="au-t">' + esc(r0.sr) + '</span>' + sub(bits);
    return '<li class="au-rec au-series' + (opts.card ? ' au-line' : '') + '">' + lead + '<details class="au-main"><summary>' + head +
      '</summary><ul class="au-parts">' + parts + '</ul></details></li>';
  }
  // rows in order: consecutive parts of one series folded together; on cards, a run the owner headed with a line of
  // its own (a lecture series, "2001 Meeting At Bell Avenue …") is a small heading over ordinary rows
  function label(r, opts) { return r.sr || (!opts.card ? r.cg && r.k.indexOf('lesson') < 0 ? r.cg : '' : ''); }
  function rows(rs, opts) {
    var out = [], i = 0, head = '';
    while (i < rs.length) {
      var r = rs[i], lb = label(r, opts);
      if (opts.card && (r.cg || '') !== head) {
        head = r.cg || '';
        if (head) {
          var m = head.match(/^(.*?)\s*(\([^()]*\))$/);
          out.push('<li class="au-subhead">' + (m ? '<span class="au-subhead-t">' + esc(m[1]) + '</span> <span class="au-subhead-x">' + esc(m[2]) + '</span>'
                                                : '<span class="au-subhead-t">' + esc(head) + '</span>') + '</li>');
        }
      }
      if (lb) {
        var j = i; while (j < rs.length && label(rs[j], opts) === lb && rs[j].y === r.y && rs[j].ps === r.ps) j++;
        if (j - i > 1) {
          out.push(seriesRow(rs.slice(i, j).map(function (x) { return x.sr ? x : Object.assign({}, x, { sr: lb, pt: x.t }); }), opts));
          i = j; continue;
        }
      }
      out.push(row(r, opts)); i++;
    }
    return out;
  }

  function matches(r, term) {
    if (!isKind(r, kind)) return false;
    if (!term) return true;
    var names = r.s.map(function (id) { var p = P[id]; return p.n + ' ' + p.f.map(function (f) { return f.n; }).join(' '); }).join(' ');
    var by = (r.bl || []).map(function (b) { return b[0]; }).join(' ');
    return (r.t + ' ' + r.m + ' ' + (r.sr || '') + ' ' + (r.cg || '') + ' ' + (r.pt || '') + ' ' + by + ' ' + names + ' ' +
            when(r) + ' ' + (r.js ? r.yr + ' ' + r.js.map(function (g) { return g[0]; }).join(' ') + ' ' : '') + r.sj + ' ' + kindTag(r) + ' ' + (r.ch || []).map(function (c) { return c[1]; }).join(' ')).toLowerCase().indexOf(term) >= 0;
  }

  // Person: one card per person, every kind on it; on a card of several kinds, a heading for each
  var KIND_ORDER = { book: 0, journal: 1, article: 2, lesson: 3, audio: 4, video: 4 };
  var KIND_HEAD = ['Books and documents', 'Journals', 'Articles', 'Lessons', 'Recordings'];
  function kOrder(r) { return Math.min.apply(null, r.k.map(function (k) { return KIND_ORDER[k]; })); }
  function count(n, one, many) { return n ? n + ' ' + (n === 1 ? one : many) : ''; }
  // an item on person id's card: by or about the person; with &role=, only what the person wrote (by) or what is about
  // the person (about), and no recordings, which the biography lists itself (tools/bio_icons.py counts the same way)
  function mineFor(r, id) {
    var au = r.au || [];
    if (role && (r.k.indexOf('audio') >= 0 || r.k.indexOf('video') >= 0)) return false;
    if (role === 'by') return au.indexOf(id) >= 0;
    if (role === 'about') return r.s.indexOf(id) >= 0 && au.indexOf(id) < 0;
    return r.s.indexOf(id) >= 0 || r.ps === id;
  }
  function renderPeople(items) {
    var html = [], groups = [], cur = null, open = false, cardN = 0;
    // people A–Z, then the cards that are not one person's (a book's group, the Open Forum) at the end
    D.people.slice().sort(function (a, b) { return a.g - b.g || a.k.localeCompare(b.k); }).forEach(function (p) {
      if (only && only.indexOf(p.id) < 0) return;
      var mine = items.filter(function (r) { return mineFor(r, p.id); });
      if (!mine.length) return;
      mine.sort(function (a, b) { return kOrder(a) - kOrder(b) || (kOrder(a) === 0 ? (a.y || 9999) - (b.y || 9999) : 0) || a.o - b.o; });
      var g = p.g ? '…' : p.k.charAt(0).toUpperCase();
      if (g !== cur) {
        if (open) html.push('</div>');
        html.push('<h2 class="pp-group" id="g-' + (g === '…' ? 'other' : esc(g)) + '">' + (g === '…' ? 'Not by one person' : esc(g)) +
          '</h2><div class="au-cards">');
        groups.push([g === '…' ? 'Other' : g, g === '…' ? 'g-other' : 'g-' + g]); cur = g; open = true;
      }
      var parts = [], seen = {};
      mine.forEach(function (r) { var o = kOrder(r); (seen[o] = seen[o] || []).push(r); });
      var keys = Object.keys(seen);
      keys.forEach(function (o) {
        if (keys.length > 1) parts.push('<li class="au-subhead lb-kindhead"><span class="au-subhead-t">' + KIND_HEAD[o] + '</span></li>');
        parts = parts.concat(rows(seen[o], { card: p.id }));
      });
      var nb = mine.filter(function (r) { return r.k.indexOf('book') >= 0; }).length;
      var nj = mine.filter(function (r) { return r.js; }).length;
      var na = mine.filter(function (r) { return r.k.indexOf('article') >= 0; }).length;
      var nl = mine.filter(function (r) { return r.k.indexOf('lesson') >= 0; }).length;
      var nr = mine.filter(function (r) { return r.k.indexOf('audio') >= 0 || r.k.indexOf('video') >= 0; }).length;
      var counts = [count(nb, 'book', 'books'), count(nj, 'journal', 'journals'), count(na, 'article', 'articles'), count(nr, 'recording', 'recordings'), count(nl, 'lesson', 'lessons')].filter(Boolean).join(' · ');
      var dates = p.g ? pName(p) : esc(p.d);
      html.push('<section class="au-card" data-n="' + (++cardN) + '" id="' + esc(p.id) + '"><div class="au-who">' + faces(p, 'big') +
        '<div><h3 class="au-name">' + (p.g ? esc(p.n) : pName(p)) + '</h3><p class="au-dates">' + (dates ? dates + ' · ' : '') + counts +
        '</p></div></div><ul class="au-recs">' + parts.join('') + '</ul></section>');
    });
    if (open) html.push('</div>');
    return { html: html.join(''), groups: groups };
  }

  // Journals: as the Journals page lists them, each once (Scott Harp's five, then the old papers in plain text, T-58)
  function renderJournals(items) {
    function part(old) {
      var mine = items.filter(function (r) { return !!r.tx === old; }).sort(function (a, b) { return a.o - b.o; });
      return !mine.length ? '' : (old ? '<h2 class="pp-group" id="g-old-papers">Old Papers</h2><p class="au-hint">Plain-text copies, read from scans by computer. Oldest first.</p>' : '') +
        '<div class="au-cards">' + mine.map(journalCard).join('') + '</div>';
    }
    return { html: part(false) + part(true), groups: [] };
  }

  function sortKey(r) { return P[r.ps].g ? 'zzz' + P[r.ps].k : P[r.ps].k; }
  function renderYears(items) {
    var key = function (r) { return r.y || r.dc || 99999; };
    items = items.slice().sort(function (a, b) {
      return key(a) - key(b) || (a.y ? 1 : 0) - (b.y ? 1 : 0) || sortKey(a).localeCompare(sortKey(b)) || a.o - b.o;
    });
    var html = [], groups = [], cur = null, bucket = [];
    function flush() { if (bucket.length) html.push('<ul class="au-recs au-years">' + rows(bucket, {}).join('') + '</ul>'); bucket = []; }
    items.forEach(function (r) {
      var d = r.y ? Math.floor(r.y / 10) * 10 : r.dc;
      var g = d ? d + 's' : 'Date not known';
      if (g !== cur) {
        flush();
        var id = d ? 'g-' + d : 'g-undated';
        html.push('<h2 class="pp-group" id="' + id + '">' + esc(g) + '</h2>');
        if (!d) html.push('<p class="au-hint">No date on the page or in the file. Listed by person.</p>');
        groups.push([d ? g : 'Undated', id]); cur = g;
      }
      bucket.push(r);
    });
    flush();
    return { html: html.join(''), groups: groups };
  }

  var SHORT = { 'Biographies and Memoirs': 'Biographies', 'Collected Sketches of Preachers': 'Sketches',
                'Histories of the Movement': 'Histories', 'Church and County Histories': 'Churches',
                'Kentucky and Frontier History': 'Frontier', 'Early Baptist Histories': 'Baptists', 'Sermons, Doctrine and Debates': 'Sermons & debates' };
  function renderSubjects(items) {
    var html = [], groups = [];
    D.subjects.forEach(function (sj, n) {
      var mine = items.filter(function (r) { return r.sj === sj; });
      if (!mine.length) return;
      mine.sort(function (a, b) { return kOrder(a) - kOrder(b) || sortKey(a).localeCompare(sortKey(b)) || (a.y || 9999) - (b.y || 9999) || a.o - b.o; });
      var id = 'g-s' + n;
      html.push('<h2 class="pp-group" id="' + id + '">' + esc(sj) + ' <span class="lb-gn">' + mine.length + '</span></h2><ul class="au-recs au-years">' +
        rows(mine, {}).join('') + '</ul>');
      groups.push([SHORT[sj] || sj, id]);
    });
    return { html: html.join(''), groups: groups };
  }

  // Alphabetical (2026-11-30; a sortable grid since 2026-12-01): one row per item, with columns Title, Author or
  // Speaker, Year, Kind (when All is chosen), Subject, About, Length and Files. It starts A–Z by title; a click on a
  // heading sorts by that column and a second click reverses it (kept in the address as &sort=year or &sort=-year).
  // A leading quote mark and "The", "A" or "An" don't count in titles, as in a library catalogue; empty cells go last.
  function alphaKey(t) { return t.replace(/^[\s"'“‘(\[]+/, '').replace(/^(the|an?)\s+/i, ''); }
  var COLS = [['title', 'Title'], ['by', 'Author or Speaker'], ['year', 'Year'], ['kind', 'Kind'], ['subject', 'Subject'],
    ['about', 'About'], ['length', 'Length'], ['files', 'Files']];
  var sortCol = 'title', sortDir = 1;
  function personLink(id) { var p = P[id]; return p.p ? '<a href="' + esc(p.p) + '">' + esc(p.n) + '</a>' : esc(p.n); }
  function heard(r) { return r.k.indexOf('audio') >= 0 || r.k.indexOf('video') >= 0; }
  // who wrote it ("by …"); for a recording with no "by", who speaks on it (null: use the "by" line). r.ab: the person
  // it is listed under is not the speaker (a funeral), so only r.au is
  function byIds(r) { return r.bl && r.bl.length ? null : r.ab ? r.au : heard(r) ? r.s : []; }
  function byCell(r) {
    var ids = byIds(r);
    return ids === null ? byText(r).replace(/^(edited )?by /, '') : ids.map(personLink).join(' and ');
  }
  function lastFirst(n) { var w = n.replace(/,?\s+(Jr|Sr|II|III)\.?$/, '').split(/\s+/); return (w.pop() + ' ' + w.join(' ')).toLowerCase(); }
  function bySort(r) {
    var ids = byIds(r);
    return ids === null ? r.bl.map(function (b) { return lastFirst(b[0]); }).join(' ') : ids.map(function (id) { return P[id].k; }).join(' ');
  }
  // whom it is about: the people it names who are not its author or speaker
  function aboutIds(r) { if (r.ab === 2) return []; var by = byIds(r) || r.au; return r.s.filter(function (id) { return by.indexOf(id) < 0; }); }
  function pages(r) { var m = /([\d,]+) pages/.exec(r.sz || ''); return m ? +m[1].replace(/,/g, '') : 0; }
  function secs(d) {                                  // "31:06", "1:02:10" or "43 min"
    var m = /^(\d+) min/.exec(d || ''); if (m) return +m[1] * 60;
    return d ? d.split(':').reduce(function (a, b) { return a * 60 + (+b || 0); }, 0) : 0;
  }
  function lengthText(r) { if (r.js) return scans(r); var n = pages(r); return n ? n + (n === 1 ? ' page' : ' pages') : r.dur || ''; }
  function sizeOf(f, r) { if (f.z) return f.z; var m = /^\S+ ([\d.]+ [KMG]B)/.exec(r.f.length === 1 ? r.sz || '' : ''); return m ? m[1] : ''; }
  function fileCell(r) {
    return r.f.map(function (f) {
      var z = sizeOf(f, r).replace(/^(PDF|Word) /, '').replace(/ · .*$/, '');
      return '<a href="' + esc(f.u) + '"' + (f.x ? ' target="_blank" rel="noopener"' : '') + '>' + esc(f.l) +
        (f.x ? ' <span aria-hidden="true">↗</span>' : '') + '</a>' + (z ? ' <span class="lb-z">' + esc(z) + '</span>' : '');
    }).join('<br>');
  }
  function sortVal(r, c) {
    switch (c) {
      case 'title': return alphaKey(r.t);
      case 'by': return bySort(r);
      case 'year': return r.y || r.dc || 0;
      case 'kind': return kindTag(r);
      case 'subject': return r.sj || '';
      case 'about': return aboutIds(r).map(function (id) { return P[id].k; }).join(' ');
      case 'length': return pages(r) ? 1e6 + pages(r) : secs(r.dur);   // recordings by time, then books by pages
      case 'files': return r.f.map(function (f) { return f.l; }).join(' ');
    }
  }
  function cmpText(x, y) { return String(x).localeCompare(String(y), undefined, { sensitivity: 'base', numeric: true }); }
  function renderAlpha(items) {
    var cols = COLS.filter(function (c) { return c[0] !== 'kind' || kind === 'all'; });
    if (!cols.some(function (c) { return c[0] === sortCol; })) { sortCol = 'title'; sortDir = 1; }
    items = items.slice().sort(function (a, b) {
      var x = sortVal(a, sortCol), y = sortVal(b, sortCol);
      if (!x !== !y) return x ? -1 : 1;                                      // empty cells last, either way round
      var d = typeof x === 'number' ? x - y : cmpText(x, y);
      return d * sortDir || cmpText(alphaKey(a.t), alphaKey(b.t)) || a.o - b.o;
    });
    var head = cols.map(function (c) {
      var on = c[0] === sortCol;
      return '<th scope="col" class="lb-c-' + c[0] + '"' + (on ? ' aria-sort="' + (sortDir > 0 ? 'ascending' : 'descending') + '"' : '') +
        '><button type="button" data-sort="' + c[0] + '">' + esc(c[1]) +
        '<span class="lb-arrow" aria-hidden="true">' + (on ? (sortDir > 0 ? ' ▲' : ' ▼') : '') + '</span></button></th>';
    }).join('');
    var body = items.map(function (r) {
      var f = r.f[0];
      return '<tr>' + cols.map(function (c) {
        var v;
        switch (c[0]) {
          case 'title': v = f ? '<a href="' + esc(f.u) + '"' + (f.x ? ' target="_blank" rel="noopener"' : '') + '>' + esc(r.t) + '</a>' : esc(r.t); break;
          case 'by': v = byCell(r); break;
          case 'year': v = esc(when(r)); break;
          case 'kind': v = esc(kindTag(r)); break;
          case 'subject': v = esc(r.sj || ''); break;
          case 'about': v = aboutIds(r).map(personLink).join(', '); break;
          case 'length': v = esc(lengthText(r)); break;
          case 'files': v = fileCell(r); break;
        }
        return '<td class="lb-c-' + c[0] + '">' + v + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return { html: '<div class="lb-gridwrap"><table class="lb-grid"><thead><tr>' + head + '</tr></thead><tbody>' + body +
      '</tbody></table></div>', groups: [] };
  }
  list.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('th button[data-sort]');
    if (!b) return;
    var c = b.dataset.sort;
    sortDir = c === sortCol ? -sortDir : 1; sortCol = c;
    render();
    var nb = list.querySelector('th button[data-sort="' + c + '"]'); if (nb) nb.focus();
  });

  function render() {
    kindChips.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.kind === kind)); });
    viewChips.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === view)); });
    // the owner's introduction to what is shown (the Audio page's for audio and video)
    var introKind = kind === 'video' ? 'audio' : kind, journals = kind === 'journal';
    document.querySelector('.lb-views').classList.toggle('lb-one-view', journals);
    intros.forEach(function (d) { d.hidden = d.dataset.kind !== introKind; });
    var head = document.querySelector('.lb-head');
    if (head) head.hidden = !intros.some(function (d) { return !d.hidden; });
    var term = q.value.trim().toLowerCase();
    var params = new URLSearchParams();
    if (kind !== 'all') params.set('kind', kind);
    if (view !== 'person' && !journals) params.set('view', view);
    if (term) params.set('q', term);
    if (view === 'alpha' && !journals && (sortCol !== 'title' || sortDir < 0)) params.set('sort', (sortDir < 0 ? '-' : '') + sortCol);
    if (only) params.set('person', onlyParam);
    if (only && role) params.set('role', role);
    var qs = params.toString(); history.replaceState(null, '', qs ? '?' + qs + location.hash : location.pathname + location.hash);
    var items = D.items.filter(function (r) {
      return matches(r, term) && (!only || only.some(function (id) { return mineFor(r, id); }));
    });
    var out = journals ? renderJournals(items) : view === 'year' ? renderYears(items) : view === 'subject' ? renderSubjects(items) : view === 'alpha' ? renderAlpha(items) : renderPeople(items);
    var outside = D.outside.filter(function (o) { return kind === 'all' || (o.k === 'book' ? kind === 'book' : kind === 'audio' || kind === 'video'); });
    var elsewhere = outside.length ? '<p class="au-elsewhere"><strong>Elsewhere:</strong> ' + outside.map(function (o) {
      return '<a href="' + esc(o.u) + '" target="_blank" rel="noopener"' + (o.m ? ' title="' + esc(o.m) + '"' : '') + '>' + esc(o.t) +
        ' <span aria-hidden="true">↗</span></a>'; }).join(' · ') + '</p>' : '';
    list.innerHTML = items.length ? out.html + elsewhere : '<p>Nothing matches. Try another word, choose All, or clear the box.</p>';
    var people = {}; items.forEach(function (r) { if (!P[r.ps].g) people[r.ps] = 1; });
    total.textContent = journals ? items.length + (items.length === 1 ? ' journal' : ' journals') : items.length + (items.length === 1 ? ' item' : ' items') + ' · ' + Object.keys(people).length + ' people';
    jump.innerHTML = out.groups.length > 3 ? '<strong>Jump to:</strong> ' + out.groups.map(function (g) {
      return '<a href="#' + esc(g[1]) + '">' + esc(g[0]) + '</a>'; }).join(' · ') : '';
    if (view === 'person' || journals) pack();
  }

  // Person view: a letter's cards go, in A–Z order, each into whichever column is shorter so far, so short cards
  // don't leave holes beside long ones. Columns: as many 480px-wide ones as fit (one on phones).
  var packedCols = 0;
  function pack() {
    var cols = Math.max(1, Math.floor((list.clientWidth + 14) / (480 + 14)));
    packedCols = cols;
    Array.prototype.forEach.call(list.querySelectorAll('.au-cards'), function (box) {
      var cards = Array.prototype.slice.call(box.querySelectorAll('.au-card'))
        .sort(function (a, b) { return a.dataset.n - b.dataset.n; });
      box.innerHTML = ''; box.classList.toggle('au-packed', cols > 1);
      if (cols === 1) { cards.forEach(function (c) { box.appendChild(c); }); return; }
      var cs = [];
      for (var i = 0; i < cols; i++) { var d = document.createElement('div'); d.className = 'au-col'; box.appendChild(d); cs.push(d); }
      cards.forEach(function (c) {
        var low = cs.reduce(function (a, b) { return b.offsetHeight < a.offsetHeight - 1 ? b : a; });
        low.appendChild(c);
      });
    });
  }
  var lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if ((view !== 'person' && kind !== 'journal') || window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    if (Math.max(1, Math.floor((list.clientWidth + 14) / (480 + 14))) !== packedCols) pack();
  });

  kindChips.forEach(function (b) { b.addEventListener('click', function () { kind = b.dataset.kind; render(); }); });
  viewChips.forEach(function (b) { b.addEventListener('click', function () { view = b.dataset.view; render(); }); });
  q.addEventListener('input', render);

  // the address: ?kind=…&view=…&q=…; the old Audio page's ?view=speaker and ?video=1 still work
  var p0 = new URLSearchParams(location.search);
  var k0 = (p0.get('kind') || '').replace(/^books?$/, 'book').replace(/^articles?$/, 'article').replace(/^lessons?$/, 'lesson').replace(/^journals?$/, 'journal');
  kind = KINDS.indexOf(k0) >= 0 ? k0 : p0.get('video') === '1' ? 'video' : 'all';
  var v0 = p0.get('view') === 'speaker' ? 'person' : p0.get('view');
  view = VIEWS.indexOf(v0) >= 0 ? v0 : 'person';
  q.value = p0.get('q') || '';
  var s0 = (p0.get('sort') || '').match(/^(-?)(\w+)$/);
  if (s0 && COLS.some(function (c) { return c[0] === s0[2]; })) { sortCol = s0[2]; sortDir = s0[1] ? -1 : 1; }
  // a biography's address, as written on the page (".htm") or as served (".html", or none on Cloudflare Pages)
  function pageKey(u) {
    try { u = decodeURIComponent(u); } catch (e) {}
    return u.split('#')[0].replace(/^\/+/, '').replace(/\.html?$/i, '').toLowerCase();
  }
  function showOnly(ids) {
    only = ids;
    if (!onlyNote) { onlyNote = document.createElement('p'); onlyNote.className = 'lb-only'; list.parentNode.insertBefore(onlyNote, list); }
    onlyNote.hidden = !ids;
    if (ids) {
      onlyNote.innerHTML = 'Showing only ' + (role === 'by' ? 'the writings of ' : role === 'about' ? 'the books and articles about ' : '') +
        ids.map(function (id) { return pName(P[id]); }).join(' and ') +
        '. <button type="button" class="lb-all">Show the whole Library</button>';
      onlyNote.querySelector('button').addEventListener('click', function () { role = ''; showOnly(null); render(); });
    }
  }
  fetch('/data/library.json').then(function (r) { return r.json(); }).then(function (d) {
    D = d; d.people.forEach(function (p) { P[p.id] = p; });
    onlyParam = p0.get('person') || '';
    role = /^(by|about)$/.test(p0.get('role') || '') ? p0.get('role') : '';
    if (onlyParam) {
      var want = pageKey(onlyParam);
      var ids = d.people.filter(function (p) { return !p.g && p.p && pageKey(p.p) === want; }).map(function (p) { return p.id; });
      if (ids.length) showOnly(ids);
    }
    controls.hidden = false; render();
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }).catch(function () {
    var plain = list.querySelector('.plain-list');          // the build's plain list (tools/plain_lists.py), still there
    if (plain) plain.classList.add('plain-list-on');
    else list.innerHTML = '<p>The Library\'s list could not be loaded. Try reloading the page.</p>';
  });
})();
