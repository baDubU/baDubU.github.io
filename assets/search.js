// Site search (search.html): full text of every page and of the PDFs, with Pagefind (indexes built by
// tools/build_search.py into /pagefind/ and /pagefind-pdf/). No server: the browser downloads only the small index
// pieces a search needs. Buttons in the People page's style choose what to show: All (web pages and PDFs in one list),
// Web Pages, Documents (PDF, Word and PowerPoint files; its address is still ?show=pdf), or one section (People, Graves, Journals, Books & Lessons, Articles: the "Section" filter, in both
// indexes). Old Papers: the plain texts of the old papers (T-58), an index of their own. Filters with counts, Order (best match, oldest or newest first), "Did you mean" from the site's own words
// (/data/search-words.json); the address keeps the search so it can be shared.
// ?noworker=1 runs Pagefind on the main thread (headless tests: their virtual clock stalls Web Workers).
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var form = $('search-form'), qEl = $('q'), stEl = $('state'), orderEl = $('sx-order'), out = $('results');
  var status = $('search-status'), total = $('sx-total'), more = $('sx-more'), obitsEl = $('sx-obits'), papersEl = $('sx-papers'), sugg = $('sx-suggest'), other = $('sx-other');
  var filt = $('sx-filters'), dyn = $('sx-dyn'), stateLab = $('sx-state');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.pp-chips [data-show]'));
  var params = new URLSearchParams(location.search);
  var PAGE = 20;

  // what each button shows: the indexes it searches, the section (filter value) and the filters offered
  var SHOW = {
    all: { eng: ['pages'], filters: ['State', 'Born', 'Decade'] },
    // the recordings are records in the web-page index (tools/build_search.py media_jobs), left out of Web Pages
    pages: { eng: ['pages'], not: 'Audio & Video', filters: ['State', 'Born'] },
    pdf: { eng: ['pdf'], filters: ['Collection', 'Decade'] },
    people: { eng: ['pages'], sec: 'People', filters: ['State', 'Born'] },
    graves: { eng: ['pages'], sec: 'Graves', filters: ['State', 'Born'] },
    // the Gospel Advocate obituaries (B-134) have an index of their own; All and People only say how many match (obitLine)
    obits: { eng: ['obits'], filters: ['Decade'] },
    // the old papers in plain text (T-58), an index of their own, loaded only when asked for (papersLine)
    papers: { eng: ['papers'], filters: ['Collection', 'Decade'] },
    journals: { eng: ['pdf'], sec: 'Journals', filters: ['Collection', 'Decade'] },
    books: { eng: ['pages'], sec: 'Books & Lessons', filters: ['Collection', 'Decade'] },
    articles: { eng: ['pages'], sec: 'Articles', filters: ['Decade'] },
    media: { eng: ['pages'], sec: 'Audio & Video', filters: [] }
  };
  var MEDIA = 'Audio & Video';
  // the filters each index has (a filter the other index lacks leaves that index out: PDFs have no state)
  var HAS = { pages: ['State', 'Born', 'Section'], pdf: ['Collection', 'Decade', 'Section'], obits: ['Decade'], papers: ['Collection', 'Decade'] };
  // words for the count beside the buttons: [one, many]
  var UNIT = {
    pages: { all: ['web page', 'web pages'], people: ['person', 'people'], graves: ['grave', 'graves'],
      books: ['web page', 'web pages'], articles: ['web page', 'web pages'], media: ['recording', 'recordings'] },
    obits: { obits: ['obituary', 'obituaries'] },
    papers: { papers: ['text', 'texts'] },
    pdf: { journals: ['journal issue', 'journal issues'], books: ['book or lesson file', 'book and lesson files'] }
  };
  var URLKEY = { Born: 'born', Collection: 'coll', Decade: 'decade' };
  var LABEL = { Born: 'Born', Collection: 'Collection', Decade: 'Published' };
  var ALL = { Born: 'Any time', Collection: 'All collections', Decade: 'Any decade' };
  var ORDER = { Born: ['Before 1800', '1800–1839', '1840–1879', '1880–1919', '1920 or later'] };
  var WHY = { State: 'state', Born: 'birth year', Collection: 'collection', Decade: 'date of issue' };

  // older addresses: ?tab=pdf and ?kind=People
  var show = params.get('show') || (params.get('tab') === 'pdf' ? 'pdf' : params.get('kind') === 'People' ? 'people' : 'all');
  var st = {
    q: params.get('q') || '', state: params.get('state') || '', show: SHOW[show] ? show : 'all',
    order: /^(asc|desc)$/.test(params.get('sort') || '') ? params.get('sort') : '',
    f: { Born: params.get('born') || '', Collection: params.get('coll') || '', Decade: params.get('decade') || '' }
  };
  var engines = {}, res = {}, runId = 0, feed = null;
  qEl.value = st.q; stEl.value = st.state; if (stEl.selectedIndex < 0) stEl.value = st.state = '';
  orderEl.value = st.order;

  function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }   // also safe inside attribute values (B-60)
  function n(x) { return x.toLocaleString('en-US'); }
  function plural(c, w) { return n(c) + ' ' + w[c === 1 ? 0 : 1]; }
  function stateName() { return stEl.value ? stEl.options[stEl.selectedIndex].text.replace(/\s*\(\d[\d,]*\)$/, '') : ''; }

  // the two indexes whose records are parts of a longer document, a sub-result for each page
  function isDocs(e) { return e === 'pdf' || e === 'papers'; }
  function engine(name) {
    if (!engines[name]) {
      var base = { pdf: '/pagefind-pdf/', obits: '/pagefind-obits/', papers: '/pagefind-papers/' }[name] || '/pagefind/';
      // the old papers' parts are folders named by their contents: shards.json lists them all, the first one included
      var parts = name !== 'papers' ? Promise.resolve([]) : fetch(base + 'shards.json').then(function (r) {
        if (!r.ok) throw new Error('no index of the old papers');
        return r.json();
      });
      engines[name] = parts.then(function (list) { return import(base + (list[0] || '') + 'pagefind.js').then(function (pf) {
        var o = { excerptLength: isDocs(name) ? 34 : 28 };
        if (name === 'pages') o.highlightParam = 'highlight';   // the opened page marks the words (site.js); a PDF can't
        if (params.get('noworker')) o.noWorker = true;
        // the PDF index is built in parts (too big for one Pagefind run, tools/build_search.py); shards.json lists the
        // others, and mergeIndex joins them to the first, so one search covers every PDF
        function joinParts() {
          if (name === 'papers') return Promise.all(list.slice(1).map(function (s) { return pf.mergeIndex(base + s); }));
          if (name !== 'pdf') return null;
          return fetch(base + 'shards.json').then(function (r) { return r.ok ? r.json() : []; }, function () { return []; })
            .then(function (list) {
              return list.reduce(function (p, s) { return p.then(function () { return pf.mergeIndex(base + s); }); }, Promise.resolve());
            });
        }
        // filters() loads the filter lists; without it a search returns no counts for the drop-downs
        return pf.options(o).then(joinParts).then(function () { return pf.filters(); }).then(function () { return pf; });
      }); });
    }
    return engines[name];
  }
  // start loading as soon as someone might search
  qEl.addEventListener('focus', function () { engine('pages'); }, { once: true });

  // the filters chosen that the current button offers: { State: 'Tennessee', Decade: '1910s' }
  function chosen() {
    var f = {};
    SHOW[st.show].filters.forEach(function (k) {
      if (k === 'State') { if (st.state) f.State = stateName(); } else if (st.f[k]) f[k] = st.f[k];
    });
    return f;
  }
  // the indexes searched: the button's, less any that lacks a chosen filter; and the ones left out, with the reason
  function plan() {
    var f = chosen(), use = [], left = [];
    SHOW[st.show].eng.forEach(function (e) {
      var miss = Object.keys(f).filter(function (k) { return HAS[e].indexOf(k) < 0; });
      if (miss.length) left.push({ e: e, why: miss }); else use.push(e);
    });
    return { f: f, use: use, left: left };
  }

  function saveUrl() {
    var u = new URL(location.href);
    ['q', 'state', 'tab', 'kind', 'show', 'sort', 'born', 'coll', 'decade'].forEach(function (k) { u.searchParams.delete(k); });
    if (st.q) u.searchParams.set('q', st.q);
    if (st.show !== 'all') u.searchParams.set('show', st.show);
    var f = chosen();
    if (f.State) u.searchParams.set('state', st.state);
    Object.keys(URLKEY).forEach(function (k) { if (f[k]) u.searchParams.set(URLKEY[k], f[k]); });
    if (st.order) u.searchParams.set('sort', st.order);
    history.replaceState(null, '', u);
  }
  // the address of this search with one thing changed (real links, so they wrap on phones and open in a new tab)
  function linkFor(change) {
    var u = new URL(location.href);
    if ('q' in change) u.searchParams.set('q', change.q);
    if (change.show) { if (change.show === 'all') u.searchParams.delete('show'); else u.searchParams.set('show', change.show); }
    return u.pathname + u.search;
  }

  // ------------------------------------------------------------ run a search
  function run() {
    if (/^(pdf|obits|papers|journals)$/.test(st.show)) {
      var gone = st.show; st.show = run.last || 'all';
      location[runId ? 'assign' : 'replace']('/not-on-the-beta/' + gone);
      return;
    }
    run.last = st.show;
    var id = ++runId, retried = st.retried;
    st.retried = null;
    if (st.q !== qEl.value.trim()) st.showPartial = false;
    st.q = qEl.value.trim(); st.state = stEl.value; st.order = orderEl.value;
    saveUrl();
    out.innerHTML = ''; more.hidden = true; sugg.innerHTML = ''; obitsEl.innerHTML = ''; papersEl.innerHTML = ''; other.innerHTML = ''; total.textContent = '';
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.show === st.show)); });
    document.title = (st.q ? st.q + ' · ' : '') + 'Search · RM History';
    var term = st.q || null, p = plan(), sec = SHOW[st.show].sec, not = SHOW[st.show].not;
    res = {};
    // without words, an index is listed only when something narrows it: a filter, or a section of the web pages
    // (People, Graves); the PDFs are too long to list without words or a filter
    var use = p.use.filter(function (e) { return term || Object.keys(p.f).length || (sec && e === 'pages'); });
    drawFilters();
    if (!use.length) {
      status.textContent = p.use.length || !p.left.length ? 'Type a name, place or topic, or choose a state.' : leftOut(p.left, true);
      return;
    }
    status.textContent = 'Searching…';
    // Pagefind answers a word it doesn't have with the pages for the word's first letters ("xylophonic" finds "X."),
    // so each search is checked (partial()) and such results are held back behind "Show partial matches".
    Promise.all(use.map(function (e) {
      var f = {}; Object.keys(p.f).forEach(function (k) { f[k] = p.f[k]; });
      if (sec) f.Section = sec;
      else if (not && e === 'pages') f.Section = { none: [not] };
      var o = { filters: f };
      if (st.order) o.sort = { year: st.order };
      return engine(e).then(function (pf) {
        return pf.search(term, o).then(function (r) { r.pf = pf; r.opts = o; return r; });
      }).then(function (r) {
        r.top = r.results.length ? r.results[0].score || 1 : 1;   // the best score before nearFirst marks any down
        return (st.order ? Promise.resolve() : nearFirst(term, r).then(function () {
          return isDocs(e) ? null : promoteTitle(term, r).then(function () { return e === 'pages' ? promoteName(term, r) : null; });
        })).then(function () {
          return partial(term, r);
        }).then(function (x) { r.partial = x; res[e] = r; });
      });
    })).then(function () {
      if (id !== runId) return;
      drawFilters();
      var shown = use.filter(function (e) { return res[e] && (!res[e].partial || st.showPartial); });
      var found = shown.reduce(function (s, e) { return s + count(e); }, 0);
      if (term && !(st.show === 'obits' && liveAll())) suggest(term, id, liveAll() < 3);   // the site's words don't know every name in the obituaries
      // B-77: several words and nothing found: search again without the word that matches least, and say so
      if (term && !retried && !liveAll() && term.trim().split(/\s+/).length >= 3) {
        retryWithout(term, id);
        return;
      }
      if (term) { papersLine(retried ? retried.from : term); }
      if (use.every(function (e) { return res[e].partial; }) && !st.showPartial && use.some(function (e) { return res[e].results.length; })) {
        var c = use.reduce(function (s, e) { return s + res[e].results.length; }, 0);
        status.innerHTML = esc('No exact matches for “' + st.q + '”' + where() + '.') +
          ' <button type="button" class="linkish" data-partial="1">Show partial matches</button> (words that only begin the same way).';
        seeAll(0);
        return;
      }
      total.textContent = found ? summary(shown) : '';
      var notes = [];
      if (retried) notes.push('Nothing was found for “' + retried.from + '”, so these are the results without “' + retried.dropped + '”.');
      if (p.left.length && term) notes.push(leftOut(p.left));
      if (!found) notes.push(noneMessage(p.f));
      else if (use.every(function (e) { return res[e].partial; })) notes.push('Partial matches only.');
      if (found && st.order && shown[0] !== 'papers') notes.push('Only results with a year are listed (people by birth, documents and obituaries by date of issue, recordings by year).');
      if (found && shown[0] === 'papers') notes.push('These are plain-text copies read by computer and not corrected, so expect misspellings. A page number opens the text at that page.');
      if (found && shown.length === 1 && shown[0] === 'pdf') notes.push('The text of scanned pages was read by computer, so expect misspellings; the page links open the scan itself.');
      status.textContent = notes.join(' ');
      seeAll(found);
      feed = { id: id, eng: shown, pages: [], pi: 0, pLoaded: 0, groups: [], gi: 0, pdfNext: 0 };
      return showMore();
    }).catch(function (e) {
      if (id !== runId) return;
      status.textContent = "Couldn't load the search index. Please reload the page.";
      if (window.console) console.error(e);
    });
  }

  // results of one index: pages, or PDFs (the PDF index's results are 12-page parts; the Doc filter counts PDFs)
  function count(e) {
    var r = res[e];
    if (!r) return 0;
    if (!isDocs(e)) return r.results.length;
    var d = (r.filters && r.filters.Doc) || {};
    var c = Object.keys(d).filter(function (k) { return d[k] > 0; }).length;
    return c || (r.results.length ? 1 : 0);
  }
  function live(e) { return res[e] && !res[e].partial ? count(e) : 0; }
  function liveAll() { return live('pages') + live('pdf') + live('obits') + live('papers'); }

  // recordings found in the web-page index (counted apart from the web pages under All)
  function recordings() {
    var s = res.pages && res.pages.filters && res.pages.filters.Section;
    return st.show === 'all' && s ? s[MEDIA] || 0 : 0;
  }
  function summary(eng) {
    var parts = [];
    eng.forEach(function (e) {
      var w = (UNIT[e] && UNIT[e][st.show]) || (e === 'pdf' ? ['document', 'documents'] : ['web page', 'web pages']);
      var rec = e === 'pages' ? recordings() : 0;
      parts.push(plural(count(e) - rec, w));
      if (rec) parts.push(plural(rec, ['recording', 'recordings']));
    });
    if (parts.length < 2) return parts.join('');
    var sum = eng.reduce(function (s, e) { return s + count(e); }, 0);
    return plural(sum, ['result', 'results']) + ' · ' + parts.join(' · ');
  }
  function where() {
    return { pdf: ' in the documents', papers: ' in the old papers', journals: ' in the journals', people: ' among the people', graves: ' among the graves', obits: ' in the Gospel Advocate obituaries',
      books: ' in the books and lessons', articles: ' in the articles', pages: ' in the web pages',
      media: ' in the audio and video recordings' }[st.show] || '';
  }
  function leftOut(left, alone) {
    var bits = left.map(function (x) {
      var what = x.e === 'pdf' ? 'documents' : 'web pages';
      return what + ' (they have no ' + x.why.map(function (k) { return WHY[k]; }).join(' or ') + ')';
    });
    return (alone ? 'No results: the filters chosen leave out the ' : 'Not including the ') + bits.join(' and ') + '.' +
      (alone ? ' Clear a filter to see them.' : '');
  }
  function noneMessage(f) {
    var bits = Object.keys(f).map(function (k) { return f[k]; });
    if (!st.q && f.State && bits.length === 1) return 'No pages for ' + f.State + ' yet.';
    return 'Nothing found' + (st.q ? ' for “' + st.q + '”' : '') + where() + (bits.length ? ' with ' + bits.join(', ') : '') + '.' +
      (bits.length ? ' Try clearing a filter.' : st.show !== 'all' ? '' : ' Check the spelling, or try fewer words.');
  }
  // Under All and People: how many Gospel Advocate obituaries match, with a way to them (B-134). They are never mixed in:
  // a common name has hundreds, and they would bury the biographies. Not when a state or date filter is chosen.
  function obitLine(term, id) {
    if ((st.show !== 'all' && st.show !== 'people') || Object.keys(chosen()).length) return;
    engine('obits').then(function (pf) { return pf.search(term); }).then(function (r) {
      return partial(term, r).then(function (p) {
        if (id !== runId || p || !r.results.length) return;
        var c = r.results.length;
        obitsEl.innerHTML = '<a href="' + esc(linkFor({ show: 'obits', q: term })) + '" data-show="obits" data-q="' + esc(term) + '">' +
          plural(c, ['obituary', 'obituaries']) + '</a> in the <em>Gospel Advocate</em>, 1855–2006, also match' + (c === 1 ? 'es' : '') + '.';
      });
    }).catch(function (e) { if (window.console) console.error(e); });   // the other results stand without it
  }
  // Under All, Journals and Documents: a way to the old papers in plain text (T-58). They are never mixed in (they hold more words
  // than the rest of the site), and nothing of theirs is loaded until they are asked for, so no count is given.
  function papersLine(term) {
    if (['all', 'journals', 'pdf'].indexOf(st.show) < 0 || Object.keys(chosen()).length) return;
    papersEl.innerHTML = 'The old papers (<em>Millennial Harbinger</em>, <em>Gospel Advocate</em> and others) are searched by themselves: <a href="' +
      esc(linkFor({ show: 'papers', q: term })) + '" data-show="papers" data-q="' + esc(term) + '">look for “' + esc(term) + '” there</a>.';
  }
  // a way out of a narrow button when it finds little
  function seeAll(found) {
    if (st.show === 'all' || !st.q || found >= 5) return;
    other.innerHTML = 'Not what you need? <a href="' + esc(linkFor({ show: 'all' })) + '" data-show="all">Search everything</a>.';
  }

  // True when the top results only match the start of a word typed (Pagefind's fallback), not the word or a form of
  // it: each word typed must share all but 3 of its letters (at least 4) with a marked word in the top excerpts.
  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, ''); }
  // A person's name as a shortcut (B-80, I-61): when the words typed are one of a person's names (as the page
  // gives it, as the Master Index writes it, or by initials with Jr./Sr.: the "aka" meta from build_search.py), that
  // biography goes first, even when short recordings or articles named after the person score higher.
  function isName(d, key) {
    var aka = String((d.meta && d.meta.aka) || '');
    return !!aka && aka.split('|').some(function (n) { return norm(n) === key; });
  }
  function promoteName(term, r) {
    var key = norm(term);
    if (!term || key.length < 4 || !r || !r.results.length) return Promise.resolve();
    var top = r.results.slice(0, 12);
    return Promise.all(top.map(function (x) { return x.data(); })).then(function (ds) {
      if (isName(ds[0], key)) return;
      for (var i = 1; i < ds.length; i++) {
        if (isName(ds[i], key)) {
          var hit = r.results.splice(i, 1)[0];
          hit.score = Math.max(hit.score || 0, r.top);
          r.results.unshift(hit);
          return;
        }
      }
      // A name typed in quotes ("Alexander Campbell") is an exact-phrase search, which ranks the biography far down
      // among the hundreds of pages that mention him (T-20 search test): look the name up without the quotes, and put
      // that biography first if it is the person's (it holds the phrase, being his name).
      var bare = String(term).trim();
      if (!r.pf || !/^["“][^"“”]+["”]$/.test(bare)) return;
      return r.pf.search(bare.slice(1, -1), r.opts).then(function (u) {
        return Promise.all(u.results.slice(0, 12).map(function (x) { return x.data(); })).then(function (us) {
          for (var j = 0; j < us.length; j++) {
            if (!isName(us[j], key)) continue;
            var hit = u.results[j];
            r.results = r.results.filter(function (x) { return x.id !== hit.id; });
            hit.score = Math.max(hit.score || 0, r.top);
            r.results.unshift(hit);
            return;
          }
        });
      });
    });
  }
  // Words found together before words far apart (T-20, 2026-12-12). Pagefind scores each word by itself, so a book with
  // "upper" in one chapter and "Spencer" in another ranked above the recording about Upper Spencer. Among the first
  // results of each index, one that never has all the words typed within a short stretch (in any order, with room for
  // two more: "Campbell, Alexander", "John T. Smith") keeps only FAR of its score. Phrases in quotes are exact already.
  var FAR = 0.6, NEAR_LOOK = 40;
  function tokens(s) { return String(s || '').replace(/['’]/g, '').split(/[^A-Za-zÀ-ÿ0-9]+/).map(norm).filter(Boolean); }
  function near(words, span, list, exact) {   // exact: only the words as typed, not their forms
    var last = words.map(function () { return -1; });
    for (var i = 0; i < list.length; i++) {
      var w = list[i], hit = false;
      for (var k = 0; k < words.length; k++) {
        var q = words[k];
        // the word, or a form of it (church, churches); short words and initials only as typed
        if (w === q || (!exact && q.length > 3 && (w.indexOf(q) === 0 || (w.length >= Math.max(4, q.length - 2) && q.indexOf(w) === 0)))) { last[k] = i; hit = true; }
      }
      if (hit && Math.min.apply(null, last) >= 0 && i - Math.min.apply(null, last) < span) return true;
    }
    return false;
  }
  // the same for a long text: only the stretches around its longest word are split into words, so it stays quick
  function nearIn(words, span, text, exact) {
    var s = String(text || '').replace(/['’]/g, '').toLowerCase();
    if (/[^\x00-\x7f]/.test(s)) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    var key = words.slice().sort(function (a, b) { return b.length - a.length; })[0], reach = span * 14;
    if (key.length > 4) key = key.slice(0, Math.max(4, key.length - 2));
    for (var i = s.indexOf(key); i >= 0; i = s.indexOf(key, i + key.length)) {
      if (near(words, span, tokens(s.slice(Math.max(0, i - reach), i + key.length + reach)), exact)) return true;
    }
    return false;
  }
  function nearFirst(term, r) {
    if (!term || /["“”]/.test(term) || r.results.length < 2) return Promise.resolve();
    var typed = tokens(term), words = typed.filter(function (w, i) { return !STOPW[w] && typed.indexOf(w) === i; });
    if (words.length < 2) return Promise.resolve();
    var top = r.results.slice(0, NEAR_LOOK);
    return Promise.all(top.map(function (x) { return x.data(); })).then(function (ds) {
      var list = top.map(function (x, i) {
        var m = ds[i].meta || {};
        var span = typed.length + 2, title = tokens((m.title || '') + ' ' + (m.speaker || ''));
        // a title with all the words but one is a match too ("Ministers and Song Leaders Tuggle": the author's name is
        // on the title page)
        var inTitle = words.filter(function (w) { return title.indexOf(w) >= 0; }).length;
        var ok = inTitle >= Math.max(2, words.length - 1) || near(words, span, title) || nearIn(words, span, ds[i].content) ||
          String(m.aka || '').split('|').some(function (s) { return near(words, span, tokens(s)); });
        if (!ok) x.score = (x.score || 0) * FAR;
        return { x: x, i: i };
      });
      list.sort(function (a, b) { return (b.x.score || 0) - (a.x.score || 0) || a.i - b.i; });
      var low = list[list.length - 1].x.score || 0;
      // the rest weren't looked at: they stay below
      r.results = list.map(function (o) { return o.x; }).concat(r.results.slice(NEAR_LOOK).map(function (x) {
        x.score = Math.min(x.score || 0, low); return x;
      }));
    });
  }
  // A title typed in full: when a result's own title (with a recording's speaker) holds every word typed, at least
  // two words, and the first result's doesn't, it goes first. Pagefind ranks a short recording record under long
  // pages and journals that say the words many times ("Beyond Death Guy Woods" was 15th, "Ira North Never Give Up"
  // 19th; T-20 search test, 2026-12-09). Only the first 40 are looked at, so it costs one small batch.
  var STOPW = { the: 1, and: 1, for: 1, with: 1, from: 1, his: 1, her: 1, its: 1, who: 1, was: 1, are: 1, not: 1 };
  function promoteTitle(term, r) {
    if (!term) return Promise.resolve();   // a state chosen with nothing typed
    var words = term.toLowerCase().replace(/["“”]/g, ' ').split(/[\s,.;:!?()]+/).map(norm)
      .filter(function (w) { return w.length >= 3 && !STOPW[w]; });
    if (words.length < 2 || !r || r.results.length < 2) return Promise.resolve();
    var top = r.results.slice(0, 40);
    return Promise.all(top.map(function (x) { return x.data(); })).then(function (ds) {
      function all(d) {
        var have = {};
        (String((d.meta && d.meta.title) || '') + ' ' + String((d.meta && d.meta.speaker) || ''))
          .split(/[^A-Za-zÀ-ÿ0-9']+/).forEach(function (w) { have[norm(w)] = 1; });
        return words.every(function (w) { return have[w] || have[w + 's'] || (w.slice(-1) === 's' && have[w.slice(0, -1)]); });
      }
      if (all(ds[0])) return;
      for (var i = 1; i < ds.length; i++) {
        if (all(ds[i])) {
          var hit = r.results.splice(i, 1)[0];
          hit.score = Math.max(hit.score || 0, r.top);
          r.results.unshift(hit);
          return;
        }
      }
    });
  }

  function partial(term, r) {
    if (!term || !r || !r.results.length) return Promise.resolve(false);
    var terms = term.toLowerCase().replace(/["“”]/g, ' ').split(/[\s,.;:!?()]+/).map(norm).filter(function (w) { return w.length >= 3; });
    if (!terms.length) return Promise.resolve(false);
    return Promise.all(r.results.slice(0, 5).map(function (x) { return x.data(); })).then(function (ds) {
      var marks = [], words = {};
      ds.forEach(function (d) {
        // a word can match outside the excerpt (a short window of the text), so the title's and the whole text's
        // words are read too (B-76); they count only as the word typed or a form of it (likeness -> likenesses),
        // not as a word that merely begins the same way (lipscmob -> lipscomb)
        (String((d.meta && d.meta.title) || '') + ' ' + String(d.content || '')).split(/[^A-Za-zÀ-ÿ0-9]+/).forEach(function (w) {
          if (w.length >= 3) words[norm(w)] = 1;
        });
        [d.excerpt].concat((d.sub_results || []).map(function (x) { return x.excerpt; })).forEach(function (ex) {
          (String(ex || '').match(/<mark>[\s\S]*?<\/mark>/g) || []).forEach(function (m) { marks.push(norm(m.replace(/<\/?mark>/g, ''))); });
        });
      });
      if (!marks.length && !Object.keys(words).length) return false;
      function form(t, w) { return w.indexOf(t) === 0 || (t.indexOf(w) === 0 && w.length >= Math.max(4, t.length - 2)); }
      return terms.some(function (t) {
        var need = Math.min(t.length, Math.max(4, t.length - 3));
        if (words[t] || Object.keys(words).some(function (w) { return form(t, w); })) return false;
        return !marks.some(function (m) { var i = 0; while (i < t.length && t[i] === m[i]) i++; return i >= need; });
      });
    });
  }

  // ------------------------------------------------------------ filters with counts
  function drawFilters() {
    var offer = SHOW[st.show].filters;
    stateLab.hidden = offer.indexOf('State') < 0;
    // State: all 50 and D.C. always listed; the counts are for this search
    var sc = res.pages && res.pages.filters && res.pages.filters.State;
    Array.prototype.forEach.call(stEl.options, function (o) {
      if (!o.value) return;
      var name = o.dataset.name || (o.dataset.name = o.text);
      o.text = sc && st.q ? name + ' (' + n(sc[name] || 0) + ')' : name;
    });
    dyn.innerHTML = '';
    offer.forEach(function (k) {
      if (k === 'State') return;
      var r = res[k === 'Born' ? 'pages' : st.show === 'obits' || st.show === 'papers' ? st.show : 'pdf'];
      // counts for this search; the list of values from the counts without filters, so a chosen value can be changed
      var counts = (r && r.filters && r.filters[k]) || {}, all = (r && r.totalFilters && r.totalFilters[k]) || counts;
      var keys = Object.keys(all).filter(function (v) { return all[v] > 0 || counts[v] > 0 || v === st.f[k]; });
      if (!keys.length && st.f[k]) keys = [st.f[k]];
      if (!keys.length) keys = k === 'Born' ? ORDER.Born.slice() : [];
      if (!keys.length) return;
      if (ORDER[k]) keys.sort(function (a, b) { return ORDER[k].indexOf(a) - ORDER[k].indexOf(b); });
      else if (k === 'Decade') keys.sort();
      else keys.sort(function (a, b) { return (counts[b] || 0) - (counts[a] || 0) || a.localeCompare(b); });
      var lab = document.createElement('label'), sel = document.createElement('select');
      lab.appendChild(document.createTextNode(LABEL[k]));
      sel.dataset.filter = k;
      sel.innerHTML = '<option value="">' + ALL[k] + '</option>' + keys.map(function (v) {
        return '<option value="' + esc(v) + '">' + esc(v) + (r ? ' (' + n(counts[v] || 0) + ')' : '') + '</option>';
      }).join('');
      sel.value = st.f[k];
      lab.appendChild(sel); dyn.appendChild(lab);
    });
    var old = filt.querySelector('.sx-clear');
    if (old) old.remove();
    if (Object.keys(chosen()).length || st.order) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'linkish sx-clear'; b.textContent = 'Clear filters';
      filt.appendChild(b);
    }
  }

  // ------------------------------------------------------------ results: web pages and PDFs in one list
  // Each list keeps its own order (best match, or year); the two are merged by score relative to each list's best
  // (the indexes score on different scales; the best before nearFirst marks any down), or by year when sorting, web pages first on a tie. PDF scores count
  // for a little less (PDF_WEIGHT), so the site's own pages that match about as well as the best one come first.
  var PDF_WEIGHT = 0.9;
  function best(r) { return Math.max(r.top || 1, (r.results[0] && r.results[0].score) || 0); }
  function showMore() {
    var f = feed, id = f.id;
    f.list = f.eng.indexOf('obits') >= 0 ? 'obits' : 'pages';   // obituaries are listed as the web pages are, never beside them
    f.docs = f.eng.indexOf('papers') >= 0 ? 'papers' : 'pdf';   // the old papers are listed as the PDFs are, never beside them
    var usePages = f.eng.indexOf(f.list) >= 0, usePdf = f.eng.indexOf(f.docs) >= 0;
    return Promise.all([usePages ? loadPages(f, f.pi + PAGE) : null, usePdf ? loadPdf(f, f.gi + PAGE) : null]).then(function () {
      if (id !== runId) return;
      var topP = usePages ? best(res[f.list]) : 1;
      var topX = usePdf ? best(res[f.docs]) : 1;
      var mixed = usePages && usePdf;
      for (var k = 0; k < PAGE; k++) {
        var a = f.pages[f.pi], g = f.groups[f.gi];
        if (!a && !g) break;
        var takePage = !g || (a && (st.order
          ? (st.order === 'asc' ? year(a.d.meta) <= year(g.meta) : year(a.d.meta) >= year(g.meta))
          : a.score / topP >= PDF_WEIGHT * g.score / topX));
        if (takePage) { out.appendChild(pageItem(a.d, mixed)); f.pi++; } else { out.appendChild(pdfItem(g, mixed)); f.gi++; }
      }
      more.hidden = !((usePages && (f.pi < f.pages.length || f.pLoaded < res[f.list].results.length)) || f.gi < f.groups.length || (usePdf && f.pdfNext < res[f.docs].results.length));
    });
  }
  function year(m) { return +((m && m.year) || 0); }

  function loadPages(f, want) {
    var all = res[f.list].results, from = f.pLoaded, to = Math.min(all.length, want);
    if (from >= to) return Promise.resolve();
    f.pLoaded = to;
    return Promise.all(all.slice(from, to).map(function (r) {
      return r.data().then(function (d) { return { d: d, score: r.score || 0 }; });
    })).then(function (list) {
      // a recording has two records, its title and what is said in it (build_search.py): shown once, at the better
      f.media = f.media || {};
      Array.prototype.push.apply(f.pages, list.filter(function (x) {
        var m = x.d.meta && x.d.meta.media;
        if (!m) return true;
        if (f.media[m]) return false;
        return (f.media[m] = 1);
      }));
    });
  }

  // Each PDF is indexed in parts of 12 pages; the parts of one PDF are gathered under one result, in rank order.
  function loadPdf(f, want) {
    var all = res[f.docs].results;
    function step() {
      if (f.groups.length >= want + 1 || f.pdfNext >= all.length) return Promise.resolve();
      var batch = all.slice(f.pdfNext, f.pdfNext + 24);
      f.pdfNext += batch.length;
      return Promise.all(batch.map(function (r) { return r.data(); })).then(function (data) {
        data.forEach(function (d, i) {
          var key = (d.meta && d.meta.pdf) || d.url.split('#')[0];
          var g = f.groups.filter(function (x) { return x.key === key; })[0];
          if (!g) { g = { key: key, meta: d.meta || {}, filters: d.filters || {}, pages: [], score: batch[i].score || 0 }; f.groups.push(g); }
          (d.sub_results || []).forEach(function (s) {
            var pm = s.anchor && /^page=(\d+)$/.exec(s.anchor.id || '');
            if (pm) g.pages.push({ n: +pm[1], ex: s.excerpt });
          });
        });
        return step();
      });
    }
    return step();
  }

  var PAGE_TAG = { People: 'Person', Graves: 'Person', Journals: 'Journal', 'Books & Lessons': 'Book or lesson', Articles: 'Article' };
  // a recording: the title opens the recording itself; speaker, year and the page that lists it underneath
  function mediaItem(d, tagged) {
    var m = d.meta || {}, li = document.createElement('li');
    li.className = 'sx-hit sx-media';
    var meta = [tagged ? '' : m.kind, m.speaker, m.year && (m.title || '').indexOf(m.year) < 0 ? m.year : ''].filter(Boolean).join(' · ');
    // a tour video's chapter (tools/video_chapters.py, I-49): open the video where the match is, and name the chapter
    var at = +(m.at || 0), href = m.media + (at ? '#t=' + at : '');
    var when = at ? Math.floor(at / 3600) ? Math.floor(at / 3600) + ':' + ('0' + Math.floor(at % 3600 / 60)).slice(-2) + ':' + ('0' + at % 60).slice(-2)
                                          : Math.floor(at / 60) + ':' + ('0' + at % 60).slice(-2) : '';
    li.innerHTML = '<div class="sx-body">' + (tagged ? '<span class="sx-tag">' + esc(m.kind || 'Audio') + '</span>' : '') +
      '<a class="sx-title" href="' + esc(href) + '">' + esc(m.title || m.media) + '</a>' +
      (m.chapter ? '<div class="meta">Chapter at ' + (when || '0:00') + ': <a href="' + esc(href) + '">' + esc(m.chapter) + '</a></div>' : '') +
      '<div class="meta">' + esc(meta) + (m.from ? (meta ? ' · ' : '') + '<a href="' + esc(m.from) + '">where it’s listed</a>' : '') +
      (m.transcript ? ' · <a href="' + esc(m.transcript) + '" target="_blank" rel="noopener">Text</a>' : '') + '</div>' +
      (st.q && d.excerpt ? '<p class="sx-ex">' + d.excerpt + '</p>' : '') + '</div>';
    return li;
  }

  // an obituary: opens its page at that obituary
  function obitItem(d) {
    var m = d.meta || {}, li = document.createElement('li');
    li.className = 'sx-hit sx-obit';
    li.innerHTML = '<div class="sx-body"><a class="sx-title" href="' + esc(m.link) + '">' + esc(m.title) + '</a>' +
      (m.cite ? '<div class="meta"><em>Gospel Advocate</em>, ' + esc(m.cite) + '</div>' : '') +
      (st.q && d.excerpt ? '<p class="sx-ex">' + d.excerpt + '</p>' : '') + '</div>';
    return li;
  }

  // The words shown under a page's title (B-172). The page's other names ("Also listed as", hidden at its end by
  // build_search.py) weigh five times as much as its text, so Pagefind took its excerpt from them and the page's foot.
  // A person's own page, found by name, shows the opening of the biography; any other page whose excerpt fell on
  // that end shows the place in its text with the most matches, or its opening when there is none.
  function pageExcerpt(d) {
    var ex = d.excerpt || '', raw = d.raw_content || '';
    // the person's own name, or part of it (the last name alone)
    var names = String((d.meta && d.meta.aka) || '').split(/[^A-Za-zÀ-ÿ0-9]+/).map(norm);
    var own = isName(d, norm(st.q)) || (names.length > 1 && st.q.split(/[^A-Za-zÀ-ÿ0-9]+/).map(norm).filter(Boolean).every(function (w) { return names.indexOf(w) >= 0; }));
    if (!raw || raw.indexOf('\u200B') >= 0 || (!own && !/Also listed as:|History Index Page/.test(ex.replace(/<\/?mark>/g, '')))) return ex;
    var SIZE = 28, all = raw.split(/[^\S\uFEFF]+/), hits = {};
    var count = function (s) { return s.split(/[^\S\uFEFF]+/).length - 1; };
    var tail = raw.lastIndexOf('Also listed as:'), body = tail < 0 ? raw : raw.slice(0, tail);
    body = body.replace(/(?:\s*(?:History Home|History Index Page)\.?)+\s*$/, ' ');
    var end = count(body.replace(/\s*$/, ' ')), card = /^[\s\S]{0,400}?\sGPS\s+/.exec(body);
    // the top of a biography: the name and dates again, and the "Visit the grave" card
    var top = card ? count(card[0]) : 0;
    if (!card) { var dates = /^[\s\S]{0,120}?\b1\d{3}\s*[-–—]\s*(?:1|2)\d{3}\.?\s+/.exec(body); top = dates ? count(dates[0]) : 0; }
    if (end - top < 8) top = 0;
    if (end < 8) return ex;
    (d.locations || []).forEach(function (l) { if (l < end) hits[l] = norm(all[l]); });
    var start = top, best = 0;
    if (!own) Object.keys(hits).map(Number).sort(function (a, b) { return a - b; }).forEach(function (l) {
      if (l < top) return;
      var got = 0, seen = {};      // different words count for more than one word many times
      for (var i = l; i < l + SIZE - 6; i++) if (hits[i]) { got += seen[hits[i]] ? 1 : 10; seen[hits[i]] = 1; }
      if (got > best) { best = got; start = Math.max(top, l - 6); }
    });
    var stop = Math.min(end, start + SIZE);
    return (start > top ? '… ' : '') + all.slice(start, stop).map(function (w, i) {
      return hits[start + i] ? '<mark>' + w + '</mark>' : w;
    }).join(' ') + (stop < end ? ' …' : '');
  }

  function pageItem(d, tagged) {
    if (d.meta && d.meta.link) return obitItem(d);
    if (d.meta && d.meta.media) return mediaItem(d, tagged || st.show === 'all');
    var m = d.meta || {}, li = document.createElement('li');
    li.className = 'sx-hit' + (m.portrait ? ' has-pic' : '');
    var sec = (d.filters && d.filters.Section) || [];
    var tag = tagged ? PAGE_TAG[sec[0]] || (m.kind === '3D models' ? '3D model' : 'Page') : '';
    var meta = [tagged ? '' : m.kind && m.kind !== 'Other pages' ? m.kind.replace(/s$/, '').replace('Journals & book', 'Journals & books').replace('Articles & lesson', 'Articles & lessons') : '',
      m.dates, d.filters && d.filters.State ? d.filters.State[0] : ''].filter(Boolean).join(' · ');
    var subs = (d.sub_results || []).filter(function (s) { return s.anchor && s.url !== d.url; }).slice(0, 2);
    li.innerHTML = (m.portrait ? '<img class="sx-pic" src="' + esc(m.portrait) + '" alt="" width="60" height="75" loading="lazy">' : '') +
      '<div class="sx-body">' + (tag ? '<span class="sx-tag">' + esc(tag) + '</span>' : '') +
      '<a class="sx-title" href="' + esc(d.url) + '">' + esc(m.title || d.url) + '</a>' +
      (meta ? '<div class="meta">' + esc(meta) + '</div>' : '') +
      (st.q && d.excerpt ? '<p class="sx-ex">' + pageExcerpt(d) + '</p>' : '') +
      (subs.length ? '<ul class="sx-subs">' + subs.map(function (s) {
        return '<li><a href="' + esc(s.url) + '">' + esc(s.title) + '</a></li>';
      }).join('') + '</ul>' : '') + '</div>';
    return li;
  }

  var PDF_TAG = { Books: 'PDF · Book', Lessons: 'PDF · Lesson', 'Articles & tracts': 'PDF · Article' };
  function pdfItem(g, tagged) {
    var m = g.meta, li = document.createElement('li');
    var pages = g.pages.slice().sort(function (a, b) { return a.n - b.n; });
    var seen = {}; pages = pages.filter(function (p) { if (seen[p.n]) return false; seen[p.n] = 1; return true; });
    var first = pages.length ? pages[0].n : 1;
    var coll = (g.filters.Collection || [])[0], sec = (g.filters.Section || [])[0];
    // Word and PowerPoint files (T-20) come in the same index: slides or parts instead of pages, and their links
    // open the file itself (a #page= address means nothing to them)
    var kind = m.filekind || 'PDF', unit = m.unit || 'Page', units = unit === 'Slide' ? 'slides' : unit === 'Part' ? 'parts' : 'pages';
    // an old paper's text opens at the page's marker, in the browsers that can (the others open it at the top)
    var text = m.filekind === 'Text', tab = text ? ' target="_blank" rel="noopener"' : '';
    var at = function (n) { return text ? esc(g.key) + '#:~:text=PDF%20page%20' + n : m.unit ? esc(g.key) : esc(g.key) + '#page=' + n; };
    var tag = tagged ? (m.filekind ? m.filekind : sec === 'Journals' ? 'PDF · Journal' : PDF_TAG[coll] || 'PDF') : '';
    // a scan whose words were read by OCR (tools/ocr_scans.py): the excerpts may have misread letters
    var pdfMeta = [m.context, m.pages ? m.pages + ' ' + units : '', tagged ? '' : kind,
                   m.ocr ? 'scanned pages, words read by computer' : ''].filter(Boolean).join(' · ');
    li.className = 'sx-hit sx-pdf';
    li.innerHTML = '<div class="sx-body">' + (tag ? '<span class="sx-tag">' + esc(tag) + '</span>' : '') +
      '<a class="sx-title" href="' + at(first) + '"' + tab + '>' + esc(m.title || g.key) + '</a>' +
      '<div class="meta">' + esc(pdfMeta) + (m.from ? ' · <a href="' + esc(m.from) + '">where it’s listed</a>' : '') + '</div>' +
      (st.q ? '<ul class="sx-pages">' + pages.slice(0, 4).map(function (p) {
        return '<li><a href="' + at(p.n) + '"' + tab + '>' + unit + ' ' + p.n + '</a>: <span class="sx-ex">' + p.ex + '</span></li>';
      }).join('') + '</ul>' +
      (pages.length > 4 ? '<p class="meta">Also on ' + unit.toLowerCase() + (pages.length > 5 ? 's ' : ' ') + pages.slice(4, 16).map(function (p) {
        return '<a href="' + at(p.n) + '"' + tab + '>' + p.n + '</a>';
      }).join(', ') + (pages.length > 16 ? ' and ' + (pages.length - 16) + ' more' : '') + '.</p>' : '') : '') + '</div>';
    return li;
  }

  // ------------------------------------------------------------ "Did you mean …?"
  // For each word that isn't on the site, the closest site word within 1–2 edits (Damerau–Levenshtein), the most
  // used one first. Words come from page titles and text (not from the OCR, which is full of misreadings).
  var vocab = null, tvocab = null;
  function retryWithout(term, id) {
    words().then(function (v) {
      if (id !== runId) return;
      var ws = term.trim().split(/\s+/), worst = -1, low = Infinity;
      ws.forEach(function (w, i) {
        var c = v[norm(w)] || 0;
        if (c < low) { low = c; worst = i; }
      });
      if (worst < 0) return;
      var shorter = ws.filter(function (_, i) { return i !== worst; }).join(' ');
      st.retried = { from: term, dropped: ws[worst] };
      qEl.value = shorter;
      run();
    });
  }
  function words() {
    if (!vocab) vocab = fetch('/data/search-words.json').then(function (r) { return r.json(); }).catch(function () { return {}; });
    return vocab;
  }
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) {
      var rowMin = max + 1;
      for (j = 1; j <= b.length; j++) {
        var c = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        if (d[i][j] < rowMin) rowMin = d[i][j];
      }
      if (rowMin > max) return max + 1;
    }
    return d[a.length][b.length];
  }
  // A word that is on the site is kept, unless nothing was found and a word one letter away is used at least 20 times
  // as often (a misspelling on a few pages, like "Cambell" beside "Campbell").
  // B-81: "Did you mean" prefers the words of the pages' own titles (names, places), so "Thomas Cambell" gives
  // Campbell even where the scans misspell it too, "Tolbert Faning" gives Fanning (not "facing"), and a word run
  // together ("Caneridge") is split when both halves are title words. With few results every word is tried
  // against all the site's words, as before; otherwise only title words are offered, and only for a word that is
  // not itself a title word and is rare on the site.
  function titleWords() {
    if (!tvocab) tvocab = fetch('/data/search-titles.json').then(function (r) { return r.json(); }).catch(function () { return {}; });
    return tvocab;
  }
  function nearTitle(w, t, max) {
    var best = null, bd = max + 1, bc = 0;
    for (var k in t) {
      if (k === w || k[0] !== w[0]) continue;
      var dd = dist(w, k, max);
      if (dd < bd || (dd === bd && t[k] > bc)) { best = k; bd = dd; bc = t[k]; }
    }
    if (best && bd <= max) return best;
    for (var i = 3; i <= w.length - 3; i++) {            // "caneridge" -> "cane ridge"
      var a = w.slice(0, i), b = w.slice(i);
      if (t[a] && t[b]) return a + ' ' + b;
    }
    return null;
  }
  function suggest(term, id, few) {
    Promise.all([words(), titleWords()]).then(function (vt) {
      var v = vt[0], t = vt[1];
      if (id !== runId) return;
      var changed = false, none = !liveAll();
      var fixed = term.toLowerCase().replace(/["“”]/g, '').split(/\s+/).filter(Boolean).map(function (w) {
        var c = w.replace(/[^a-zà-ÿ0-9']/g, '');         // "carnes," is the word carnes
        if (c.length < 4 || t[c]) return w;
        // a title word first: with few results, within 1-2 edits of any word the site doesn't know well; with
        // plenty of results, only for a word the site never uses (5+ letters) and only one letter off, so a rare
        // but right word ("Tillett", "timeline") isn't "corrected" when the search already works
        var nt = few ? ((v[c] || 0) < 30 ? nearTitle(c, t, c.length < 7 ? 1 : 2) : null)
                     : ((v[c] || 0) < 30 && c.length >= 5 ? nearTitle(c, t, 1) : null);
        if (nt && !few && v[c] && (v[nt.split(' ')[0]] || 0) < 20 * v[c]) nt = null;   // "cambell" (rare) -> campbell
        if (nt && nt.replace(/ /g, '') === c && w !== c) nt = null;   // "academy/home": the same words, not a fix
        if (nt && few && v[c] && (v[nt] || 0) < 20 * v[c]) nt = null;   // "sage" is a word too: not "sale"
        if (nt && nt !== c) { changed = true; return nt; }
        if (!few || (v[c] && !none)) return w;
        var max = v[c] ? 1 : c.length < 7 ? 1 : 2, best = null, bd = max + 1, bc = 0;
        for (var k in v) {
          if (k === c || (k[0] !== c[0] && max === 1)) continue;
          var dd = dist(c, k, max);
          if (dd < bd || (dd === bd && v[k] > bc)) { best = k; bd = dd; bc = v[k]; }
        }
        if (best && bd <= max && (!v[c] || bc >= 20 * v[c])) { changed = true; return best; }
        return w;
      });
      if (changed) offer(fixed.join(' ')); else suggestTogether(term, id, v, t);
    });
  }
  function offer(s) {
    sugg.innerHTML = 'Did you mean <a href="' + esc(linkFor({ q: s })) + '" data-q="' + esc(s) + '">' + esc(s) + '</a>?';
  }
  // B-148: a misspelling can be a right word elsewhere, too common for the counts above to catch ("Tolbert Fannin":
  // Fannin County is on dozens of pages). So with two words or more, a title word one letter away (used 3 times as
  // often or more) is tried in place of a word that isn't in any title, and offered only if the results have those words
  // together at least 5 times as often as the words typed (a few journals do print "Tolbert Fannin").
  function suggestTogether(term, id, v, t) {
    var typed = tokens(term), span = typed.length + 2;
    function main(list) { return list.filter(function (w, i) { return !STOPW[w] && list.indexOf(w) === i; }); }
    function together(list, ds) {   // how many of these results have the words side by side, or nearly
      var ws = main(list);
      return ds.filter(function (d) {
        var m = d.meta || {};
        return [m.title + ' ' + (m.speaker || '')].concat(String(m.aka || '').split('|')).some(function (s) { return near(ws, span, tokens(s), true); }) ||
          nearIn(ws, span, d.content, true);
      }).length;
    }
    function look(results, k) { return Promise.all(results.slice(0, k).map(function (x) { return x.data(); })); }
    if (main(typed).length < 2) return;
    var tries = [];
    typed.forEach(function (c, i) {
      if (c.length < 5 || t[c] || !v[c]) return;
      var nt = nearTitle(c, t, 1);
      if (!nt || nt.indexOf(' ') > 0 || nt === c + 's' || c === nt + 's' || (v[nt] || 0) < 3 * v[c]) return;
      tries.push(typed.map(function (w, j) { return j === i ? nt : w; }));
    });
    if (!tries.length) return;
    Promise.all(Object.keys(res).map(function (e) { return look(res[e].results, NEAR_LOOK); })).then(function (all) {
      if (id !== runId) return;
      var asTyped = together(typed, [].concat.apply([], all));
      if (asTyped * 5 > NEAR_LOOK) return;
      return engine('pages').then(function (pf) {
        return tries.reduce(function (p, list) {
          return p.then(function (done) {
            return done || pf.search(list.join(' ')).then(function (r) { return look(r.results, NEAR_LOOK); }).then(function (ds) {
              if (id !== runId || together(list, ds) < Math.max(1, asTyped * 5)) return false;
              offer(list.join(' '));
              return true;
            });
          });
        }, Promise.resolve(false));
      });
    }).catch(function (e) { if (window.console) console.error(e); });   // the results stand without it
  }

  // ------------------------------------------------------------ events
  form.addEventListener('submit', function (e) { e.preventDefault(); run(); qEl.blur(); });
  stEl.addEventListener('change', run);
  orderEl.addEventListener('change', run);
  more.addEventListener('click', function () { if (feed && feed.id === runId) showMore(); });
  dyn.addEventListener('change', function (e) {
    var k = e.target.dataset.filter;
    if (k) { st.f[k] = e.target.value; run(); }
  });
  chips.forEach(function (c) {
    c.addEventListener('click', function () { if (st.show !== c.dataset.show) { st.show = c.dataset.show; run(); } });
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('a[data-show],[data-q],[data-partial],.sx-clear') : null;
    if (!t) return;
    if (t.tagName === 'A' && (e.ctrlKey || e.metaKey || e.shiftKey || e.button)) return;   // new tab: let the link work
    e.preventDefault();
    if (t.dataset.partial) { st.showPartial = true; run(); return; }
    if (t.classList.contains('sx-clear')) {
      stEl.value = ''; orderEl.value = ''; Object.keys(st.f).forEach(function (k) { st.f[k] = ''; }); run(); return;
    }
    if (t.dataset.q) { qEl.value = t.dataset.q; if (t.dataset.show) st.show = t.dataset.show; run(); return; }
    if (t.dataset.show) { st.show = t.dataset.show; run(); }
  });
  run();
})();
