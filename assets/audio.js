// Audio & Video page (audio/index.htm, I-96): the recordings by speaker or by the year they were recorded, from
// /data/audio.json (written by tools/audio_page.py from the owner's page). Original list shows his page as it was,
// which is also what shows without JavaScript. The view is kept in the address (?view=year&q=…) so it can be shared.
(function () {
  var list = document.getElementById('au-list'), orig = document.getElementById('au-original');
  var jump = document.getElementById('au-jump'), q = document.getElementById('au-q'), vid = document.getElementById('au-video');
  var controls = document.querySelector('.au-controls');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.au-controls .pp-chips button'));
  var D = null, SP = {}, view = 'speaker';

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
  function faces(sp, size) {                       // a group (the Open Forum): its people's portraits side by side
    if (!sp.g) return face(sp.n, sp.i, sp.p, size);
    if (!sp.f.length) return face(sp.n, '', '', size);
    return '<span class="au-faces">' + sp.f.map(function (f) { return face(f.n, f.i, f.p, size); }).join('') + '</span>';
  }
  function when(r) { return r.y ? String(r.y) : r.dc ? r.dc + 's' : ''; }
  function fileBtn(r, label) {
    var kind = r.x ? (/vimeo/.test(r.u) ? 'Vimeo' : 'YouTube') : r.v ? 'Video' : 'MP3';
    return '<a class="ls-fmt" href="' + esc(r.u) + '"' + (r.x ? ' target="_blank" rel="noopener"' : '') + '>' +
      esc(label || kind) + (r.x ? ' <span aria-hidden="true">↗</span>' : '') + '</a>';
  }
  // the MP3 (or video) button, then Text when the recording has a transcript (r.tx, tools/transcript_text.py):
  // plain text in a new window
  function fileBtns(r, label) {
    return fileBtn(r, label) + (r.tx ? '<a class="ls-fmt text-link" href="' + esc(r.tx) + '" target="_blank" rel="noopener"' +
      ' title="Read what is said in this recording (opens in a new window)">Text</a>' : '');
  }
  function sub(bits) { bits = bits.filter(Boolean); return bits.length ? '<span class="au-sub">' + bits.join(' · ') + '</span>' : ''; }
  function byLine(r, sp) {                          // "by Sam Hester" on a talk in another person's block
    if (!r.by) return '';
    return 'by ' + (r.bp ? '<a href="' + esc(r.bp) + '">' + esc(r.by) + '</a>' : esc(r.by));
  }
  function spName(sp) {
    if (sp.g) return sp.f.length ? sp.f.map(spName).join(' &amp; ') : '';      // a group: its people, not its title again
    return sp.p ? '<a href="' + esc(sp.p) + '">' + esc(sp.n) + '</a>' : esc(sp.n);
  }

  // speaker cards: one line per recording, the title then year · time in grey at the right
  function side(bits) { bits = bits.filter(Boolean); return bits.length ? '<span class="au-side">' + bits.join(' · ') + '</span>' : ''; }
  // one recording
  function row(r, opts) {
    var sp = SP[r.ps];
    if (!opts.year) {
      return '<li class="au-rec au-line"><span class="au-main"><span class="au-t">' + esc(r.t) + '</span>' +
        (r.m ? '<span class="au-note">' + esc(r.m) + '</span>' : '') + (r.by ? '<span class="au-note">' + byLine(r) + '</span>' : '') +
        '</span>' + side([esc(when(r)), esc(r.dur), r.du ? '<span title="The owner marked this date uncertain (*DU)">date uncertain</span>' : '']) +
        fileBtns(r) + '</li>';
    }
    var lead = '';
    if (opts.year) {
      var who = r.by ? { n: r.by, i: r.bi, p: r.bp, g: 0 } : sp;
      lead = '<span class="au-when">' + esc(when(r) || '—') + '</span>' + faces(who, 'small');
    }
    var bits = [];
    if (opts.year) bits.push(r.by ? byLine(r) : spName(sp));
    else { if (r.by) bits.push(byLine(r)); if (when(r)) bits.push(esc(when(r))); }
    if (r.dur) bits.push(esc(r.dur));
    if (r.du) bits.push('<span title="The owner marked this date uncertain (*DU)">date uncertain</span>');
    return '<li class="au-rec">' + lead + '<span class="au-main"><span class="au-t">' + esc(r.t) + '</span>' +
      (r.m ? '<span class="au-note">' + esc(r.m) + '</span>' : '') + sub(bits) + '</span>' + fileBtns(r) + '</li>';
  }
  // a series (the Open Forum tapes of one year, Bolick's New Testament): one row that opens
  function seriesRow(rs, opts) {
    var r0 = rs[0], sp = SP[r0.ps];
    var lead = opts.year ? '<span class="au-when">' + esc(when(r0) || '—') + '</span>' + faces(sp, 'small') : '';
    var bits = [];
    if (opts.year) bits.push(spName(sp)); else if (when(r0)) bits.push(esc(when(r0)));
    bits.push(rs.length + ' recordings');
    var parts = rs.map(function (r) { return '<li>' + fileBtns(r, r.pt || r.t) + (r.dur ? '<span class="au-dur">' + esc(r.dur) + '</span>' : '') + '</li>'; }).join('');
    var head = opts.year ? '<span class="au-t">' + esc(r0.sr) + '</span>' + sub(bits)
                         : '<span class="au-sumline"><span class="au-t">' + esc(r0.sr) + '</span>' + side(bits) + '</span>';
    return '<li class="au-rec au-series' + (opts.year ? '' : ' au-line') + '">' + lead + '<details class="au-main"><summary>' + head +
      '</summary><ul class="au-parts">' + parts + '</ul></details></li>';
  }
  // rows in order, consecutive parts of one series folded together
  // A run the owner headed with a line of its own ("2001 Meeting At Bell Avenue …", the 1952 debate): on speaker cards
  // that line is a small heading over ordinary rows; in Year it folds like a series (label r.cg, parts by title)
  function label(r, opts) { return r.sr || (opts.year ? r.cg || '' : ''); }
  function rows(rs, opts) {
    var out = [], i = 0, head = '';
    while (i < rs.length) {
      var r = rs[i], lb = label(r, opts);
      if (!opts.year && (r.cg || '') !== head) {
        head = r.cg || '';
        if (head) {                    // "2001 Meeting At Bell Avenue …, Texas" + "(John McMath, then the preacher)"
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
    if (vid.checked && !r.v) return false;
    if (!term) return true;
    var sp = SP[r.ps], names = r.s.map(function (id) { return SP[id].n + ' ' + SP[id].f.map(function (f) { return f.n; }).join(' '); }).join(' ');
    return (r.t + ' ' + r.m + ' ' + r.sr + ' ' + (r.cg || '') + ' ' + r.pt + ' ' + r.by + ' ' + names + ' ' + when(r)).toLowerCase().indexOf(term) >= 0;
  }

  function renderSpeakers(recs) {
    var html = [], groups = [], cur = null, open = false, cardN = 0;
    D.speakers.forEach(function (sp) {
      var mine = recs.filter(function (r) { return r.s.indexOf(sp.id) >= 0; });
      if (!mine.length) return;
      var g = sp.k.charAt(0).toUpperCase();
      if (g !== cur) {
        if (open) html.push('</div>');
        html.push('<h2 class="pp-group" id="g-' + esc(g) + '">' + esc(g) + '</h2><div class="au-cards">'); groups.push(g); cur = g; open = true;
      }
      var rs = rows(mine, {}), n = mine.length;
      var dates = sp.g ? spName(sp) : esc(sp.d);
      html.push('<section class="au-card" data-n="' + (++cardN) + '" id="' + esc(sp.id) + '"><div class="au-who">' + faces(sp, 'big') +
        '<div><h3 class="au-name">' + (sp.g ? esc(sp.n) : spName(sp)) + '</h3><p class="au-dates">' + (dates ? dates + ' · ' : '') + n + (n === 1 ? ' recording' : ' recordings') +
        '</p></div></div><ul class="au-recs">' + rs.join('') + '</ul></section>');
    });
    if (open) html.push('</div>');
    return { html: html.join(''), groups: groups };
  }

  function renderYears(recs) {
    var key = function (r) { return r.y || r.dc || 99999; };
    recs = recs.slice().sort(function (a, b) {
      return key(a) - key(b) || (a.y ? 1 : 0) - (b.y ? 1 : 0) || SP[a.ps].k.localeCompare(SP[b.ps].k) || a.o - b.o;
    });
    var html = [], groups = [], cur = null, bucket = [];
    function flush() { if (bucket.length) html.push('<ul class="au-recs au-years">' + rows(bucket, { year: true }).join('') + '</ul>'); bucket = []; }
    recs.forEach(function (r) {
      var d = r.y ? Math.floor(r.y / 10) * 10 : r.dc;
      var g = d ? d + 's' : 'Date not known';
      if (g !== cur) {
        flush();
        var id = d ? 'g-' + d : 'g-undated';
        html.push('<h2 class="pp-group" id="' + id + '">' + esc(g) + '</h2>');
        if (!d) html.push('<p class="au-hint">No recording date on the page or in the file. Listed by speaker.</p>');
        groups.push([g, id]); cur = g;
      }
      bucket.push(r);
    });
    flush();
    return { html: html.join(''), groups: groups };
  }

  function render() {
    chips.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === view)); });
    var isOrig = view === 'original';
    orig.hidden = !isOrig; list.hidden = isOrig;
    q.disabled = vid.disabled = isOrig;
    var term = q.value.trim().toLowerCase();
    var params = new URLSearchParams();
    if (view !== 'speaker') params.set('view', view);
    if (term && !isOrig) params.set('q', term);
    if (vid.checked && !isOrig) params.set('video', '1');
    var qs = params.toString(); history.replaceState(null, '', qs ? '?' + qs : location.pathname);
    if (isOrig) { jump.innerHTML = ''; return; }
    var recs = D.recs.filter(function (r) { return matches(r, term); });
    var out = view === 'year' ? renderYears(recs) : renderSpeakers(recs);
    var elsewhere = D.outside.length ? '<p class="au-elsewhere"><strong>Elsewhere:</strong> ' + D.outside.map(function (o) {
      return '<a href="' + esc(o.u) + '" target="_blank" rel="noopener">' + esc(o.t) + ' <span aria-hidden="true">↗</span></a>'; }).join(' · ') + '</p>' : '';
    list.innerHTML = recs.length ? out.html + elsewhere : '<p>No recording matches. Try another word or clear the box.</p>';
    jump.innerHTML = out.groups.length > 3 ? '<strong>Jump to:</strong> ' + out.groups.map(function (g) {
      var label = Array.isArray(g) ? g[0] : g, id = Array.isArray(g) ? g[1] : 'g-' + g;
      return '<a href="#' + esc(id) + '">' + esc(label === 'Date not known' ? 'Undated' : label) + '</a>'; }).join(' · ') : '';
    if (view === 'speaker') pack();
  }

  // Speaker view: a letter's cards go, in A–Z order, each into whichever column is shorter so far, so short cards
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
    if (view !== 'speaker' || window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    if (Math.max(1, Math.floor((list.clientWidth + 14) / (480 + 14))) !== packedCols) pack();
  });

  chips.forEach(function (b) { b.addEventListener('click', function () { view = b.dataset.view; render(); }); });
  q.addEventListener('input', render);
  vid.addEventListener('change', render);

  var p0 = new URLSearchParams(location.search);
  view = ['speaker', 'year', 'original'].indexOf(p0.get('view')) >= 0 ? p0.get('view') : 'speaker';
  q.value = p0.get('q') || ''; vid.checked = p0.get('video') === '1';
  fetch('/data/audio.json').then(function (r) { return r.json(); }).then(function (d) {
    D = d; d.speakers.forEach(function (s) { SP[s.id] = s; });
    controls.hidden = false; render();
  }).catch(function () { /* the owner's list stays on the page */ });
})();
