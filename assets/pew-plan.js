// A church's pew plan with its prices, laid out like a modern seating chart (Pay-Per-Pew, 2026-12-31): choose a pew and
// the card beside the chart gives its section, row, number, price and buyer; the price buttons above the chart show only
// the pews at those prices. Everything shown is read from the plan's own cells (data-pew, data-name, data-price,
// data-later) and their places in it, so nothing here is made up or estimated.
// Without JavaScript the chart still shows its prices and colors, and the list under it has the names.
// page_shell.py adds this file to a page that has a <figure class="ft-plan">.
(function () {
  document.querySelectorAll('.ft-plan').forEach(function (fig) {
    var table = fig.querySelector('table'), box = table && table.parentNode, key = fig.querySelector('.ft-key');
    var cells = table ? Array.prototype.slice.call(table.querySelectorAll('td[data-name]')) : [];
    if (!cells.length) return;

    function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
    function tier(c) { return (c.className.match(/\bp[0-5]\b/) || ['p0'])[0]; }
    function title(c) { return c.dataset.pew ? 'Pew No. ' + c.dataset.pew : 'A pew with no number'; }
    // where the pew stood, from its place in the table: the first row is beside the pulpit; under it, four blocks
    cells.forEach(function (c) {
      var tr = c.parentNode, side = c.getBoundingClientRect().left < table.getBoundingClientRect().left + table.offsetWidth / 2 ? 'Left' : 'Right';
      var rows = Array.prototype.filter.call(table.rows, function (r) { return r.querySelector('td[colspan="2"]'); }), n = rows.indexOf(tr) + 1;
      var pair = Array.prototype.filter.call(tr.cells, function (d) { return d.colSpan === 2; }), at = pair.indexOf(c);
      c.pewAt = n ? { s: side + (at === 1 || at === 2 ? ' center' : ' side'), r: String(n) } : { s: side + ' of pulpit', r: 'Front' };
    });

    var card = make('div', 'ft-pew'), side = make('div', 'ft-pew-side');
    card.setAttribute('aria-live', 'polite');
    function show(c) {
      buttons.forEach(function (b) { var on = b.parentNode === c; b.setAttribute('aria-pressed', on); b.tabIndex = on ? 0 : -1; });
      card.textContent = ''; card.className = 'ft-pew ft-pew-' + tier(c);
      var dl = make('dl', 'ft-pew-where');
      [['Section', c.pewAt.s], ['Row', c.pewAt.r], ['Pew', c.dataset.pew || 'None']].forEach(function (x) {
        var d = make('div'); d.appendChild(make('dt', '', x[0])); d.appendChild(make('dd', '', x[1])); dl.appendChild(d);
      });
      card.appendChild(dl);
      card.appendChild(make('p', 'ft-pew-price', c.dataset.price ? '$' + c.dataset.price : 'No price on the plan'));
      card.appendChild(make('p', 'ft-pew-who', (c.dataset.price ? 'Bought by ' : '') + c.dataset.name));
      if (c.dataset.later) card.appendChild(make('p', 'ft-pew-later', 'Later name on the plan: ' + c.dataset.later));
    }

    var buttons = cells.map(function (c) {
      var b = make('button', '', c.textContent);
      b.type = 'button';
      b.setAttribute('aria-label', title(c) + ', ' + c.dataset.name + ', ' + (c.dataset.price ? '$' + c.dataset.price : 'no price'));
      c.textContent = ''; c.removeAttribute('title'); c.appendChild(b);
      b.addEventListener('click', function () { show(c); });
      return b;
    });
    // one Tab stop for the whole chart; the arrow keys go to the nearest pew that way
    table.addEventListener('keydown', function (e) {
      var d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      var from = e.target.closest('button');
      if (!d || !from) return;
      e.preventDefault();
      var a = from.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, best = null, least = Infinity;
      buttons.forEach(function (b) {
        var r = b.getBoundingClientRect(), x = r.left + r.width / 2 - ax, y = r.top + r.height / 2 - ay;
        var ahead = x * d[0] + y * d[1], aside = Math.abs(x * d[1]) + Math.abs(y * d[0]);
        if (ahead > 4 && ahead + 3 * aside < least) { least = ahead + 3 * aside; best = b; }
      });
      if (best) { best.focus(); show(best.parentNode); }
    });

    // the price key becomes buttons: none pressed shows every pew
    var chips = key ? Array.prototype.map.call(key.children, function (li) {
      var b = make('button'), p = li.querySelector('i').className, n = cells.filter(function (c) { return tier(c) === p; }).length;
      while (li.firstChild) b.appendChild(li.firstChild);
      b.type = 'button'; b.dataset.tier = p; b.setAttribute('aria-pressed', 'false'); b.appendChild(make('small', '', n + ' pews'));
      li.appendChild(b);
      b.addEventListener('click', function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); filter(); });
      return b;
    }) : [];
    function filter() {
      var on = chips.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; }).map(function (b) { return b.dataset.tier; });
      cells.forEach(function (c) { c.classList.toggle('ft-off', on.length > 0 && on.indexOf(tier(c)) < 0); });
    }

    box.removeAttribute('role'); box.removeAttribute('aria-label');
    table.setAttribute('role', 'group'); table.setAttribute('aria-label', 'Seating chart of the pews. The arrow keys move from pew to pew.');
    side.appendChild(make('p', 'ft-pew-hint', 'Choose a pew to see who bought it.'));
    side.appendChild(card);
    fig.classList.add('ft-plan-on'); box.classList.add('ft-plan-live'); box.appendChild(side);
    show(cells.reduce(function (a, c) { return +(c.dataset.price || 0) > +(a.dataset.price || 0) ? c : a; }));
  });
})();
