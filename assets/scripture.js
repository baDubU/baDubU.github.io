// Scripture previews (C-05): a Bible reference in the text (span.sref, marked by tools/scripture_refs.py) is a button
// that shows its verses in a small box. The verses are the site's own files, /assets/scripture/<BOOK>.json (American
// Standard Version, 1901), loaded on the first tap. One box at a time; Esc, a tap elsewhere or a second tap closes it.
(function () {
  var refs = document.querySelectorAll('.sref');
  if (!refs.length) return;
  var books = {}, open = null;
  var box = document.createElement('div');
  box.className = 'sref-box';
  box.id = 'sref-box';
  box.hidden = true;
  box.setAttribute('role', 'status');
  document.body.appendChild(box);

  function add(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    e.textContent = text;
    box.appendChild(e);
    return e;
  }
  function place() {
    if (!open) return;
    var r = open.getClientRects()[0] || open.getBoundingClientRect(), wide = document.documentElement.clientWidth;
    var low = open.getBoundingClientRect().bottom, under = window.innerHeight - low - 14, over = r.top - 14;
    box.style.maxWidth = Math.min(420, wide - 16) + 'px';      // not 100vw: that counts the scroll bar
    box.style.maxHeight = '';
    var above = box.offsetHeight > under && over > under;
    box.style.maxHeight = Math.max(160, Math.min(window.innerHeight / 2, above ? over : under)) + 'px';
    var x = Math.max(8, Math.min(r.left, wide - box.offsetWidth - 8));
    // the box is placed from the body where a style positions it (Church Ledger's is centred in a wide window), else from the page
    var at = getComputedStyle(document.body).position === 'static' ? { left: -window.scrollX, top: -window.scrollY } : document.body.getBoundingClientRect();
    box.style.left = (x - at.left) + 'px';
    box.style.top = ((above ? r.top - box.offsetHeight - 6 : low + 6) - at.top) + 'px';
  }
  function close(back) {
    if (!open) return;
    open.setAttribute('aria-expanded', 'false');
    if (back) open.focus();
    open = null;
    box.hidden = true;
  }
  function fill(ref, verses) {
    box.textContent = '';
    add('strong', '', ref.dataset.t);
    var p = add('p', '', ''), keys = ref.dataset.v.split(' ');
    keys.forEach(function (k) {
      if (keys.length > 1) {
        var n = document.createElement('sup');
        n.textContent = k.split(':')[1];
        p.appendChild(n);
      }
      p.appendChild(document.createTextNode((verses[k] || '[This verse is not in the American Standard Version.]') + ' '));
    });
    if (ref.dataset.more) p.appendChild(document.createTextNode('… (' + ref.dataset.more + ' more verse' + (ref.dataset.more === '1' ? '' : 's') + ')'));
    add('small', '', 'American Standard Version, 1901');
  }
  function show(ref) {
    close(false);
    open = ref;
    ref.setAttribute('aria-expanded', 'true');
    var b = ref.dataset.b;
    box.hidden = false;
    box.textContent = 'Loading…';
    place();
    books[b] = books[b] || fetch('/assets/scripture/' + b + '.json').then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
    books[b].then(function (v) { if (open === ref) { fill(ref, v); place(); } }, function () {
      delete books[b];
      if (open === ref) { box.textContent = 'The verses couldn’t be loaded.'; place(); }
    });
  }
  Array.prototype.forEach.call(refs, function (ref) {
    ref.setAttribute('role', 'button');
    ref.setAttribute('tabindex', '0');
    ref.setAttribute('aria-expanded', 'false');
    ref.setAttribute('aria-controls', 'sref-box');
    ref.classList.add('sref-on');
    ref.addEventListener('click', function () { if (open === ref) close(false); else show(ref); });
    ref.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ref.click(); }
    });
  });
  document.addEventListener('click', function (e) { if (open && !box.contains(e.target) && !e.target.closest('.sref')) close(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(true); });
  window.addEventListener('resize', place);
})();
