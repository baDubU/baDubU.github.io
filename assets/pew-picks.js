// "Who Could Afford A Pew?" (Pay-Per-Pew, C-26, 2026-12-31): six people at a time from the 1850 census of
// Fredericksburg, Virginia, and how long each would have worked to pay for a pew at St. George's Church.
// The people, the wages and the sums are in pew-people.js, which the game (pew-game.js) uses too.
// No dice, in pictures or words (owner, 2026-12-31: "some conservatives may not like it").
// page_shell.py adds this file to a page that has a <div class="ft-picks">. Without JavaScript the tables beside it stand.
(function () {
  var kit = window.PewPeople;
  if (!kit) return;
  var PEOPLE = kit.all, YEAR = kit.year, read = kit.read, span = kit.span, share = kit.share, money = kit.money, a = kit.a, make = kit.make;
  var PEWS = [['The cheapest pew', 200], ['An average pew', 310], ['The dearest pew', 460]];
  var PARTS = [['All of it', 1], ['Half', .5], ['A quarter', .25], ['A tenth', .1]];
  var box = document.querySelector('.ft-picks');
  if (!box || !PEOPLE.length) return;
  var price = 200, part = .1, six = [];

  // one person: who it was, the answer in large type, and where the answer comes from
  function card(p) {
    var li = make('li', 'ft-who'), man = p.sex === 'm', he = man ? 'he' : 'she', his = man ? 'his' : 'her', him = man ? 'him' : 'her';
    var who = man ? 'Man' : 'Woman', facts = '', answer, why, years = YEAR[p.means] && span(price / (YEAR[p.means] * part));
    var rate = p.means === 'L' ? "a laborer's wage, 65 cents a day" : "a carpenter's wage, $1.22 a day";
    if (p.means === 'E') {
      if (p.sex === '?') { who = 'Person'; he = 'the person'; his = "the person's"; }
      who = 'Enslaved ' + who.toLowerCase(); answer = 'No wage of ' + his + ' own';
      facts = 'The census gives no name.';
      why = 'If ' + he + ' was hired out, the pay went to the holder, and the law did not let ' + (p.sex === '?' ? 'the enslaved' : him) + ' own property.';
      li.classList.add('ft-who-bound');
    } else {
      if (p.work && !p.head) who = p.work.charAt(0).toUpperCase() + p.work.slice(1);
      facts = p.home > 1 ? 'In a household of ' + p.home + '.' : 'Living alone.';
      if (p.head) facts = 'In the household of ' + (p.work ? a(p.work) : 'a property owner') + '.';
      if (p.owns) {
        answer = share(price / p.owns);
        why = 'The pew set against the ' + money(p.owns) + ' in real estate ' + (p.head ? 'the head of the household' : he) + ' owned.';
        if (years && p.means !== 'D') why += ' At ' + rate + ': ' + years + '.';
      } else if (p.means === 'L' || p.means === 'T') {
        answer = years; why = 'At ' + rate + (p.young ? '. At ' + p.age + ' ' + he + ' may have earned less.' : '.');
      } else if (p.old) {
        answer = 'Not known'; why = 'No work and no real estate are listed for her, and at her age no wage is supposed.';
      } else if (p.means === 'D') {
        answer = years; why = "No work is listed for her. This is the time at a domestic's wage, 96 cents a week and her board.";
      } else if (p.means === 'B') {
        answer = 'No wage known'; why = 'An apprentice was bound to a master while he learned a trade.';
      } else {
        answer = 'Not known'; why = p.work ? 'No real estate is listed, and the census volume prints no wage for this work.' : 'No work and no real estate are listed for ' + him + '.';
      }
    }
    li.appendChild(make('p', 'ft-who-name', who + ', ' + p.age));
    li.appendChild(make('p', 'ft-who-facts', facts));
    li.appendChild(make('p', 'ft-who-time', answer));
    li.appendChild(make('p', 'ft-who-why', why));
    return li;
  }

  function show() {
    list.textContent = '';
    six.forEach(function (p) { list.appendChild(card(p)); });
  }
  function meet() {
    var at = {};
    six = [];
    while (six.length < 6) {
      var i = Math.floor(Math.random() * PEOPLE.length);
      if (!at[i]) { at[i] = 1; six.push(read(PEOPLE[i])); }
    }
    show();
  }

  function choices(label, options, now, pick) {
    var g = make('div', 'ft-choose'), b = [];
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', label);
    g.appendChild(make('p', '', label));
    options.forEach(function (o) {
      var x = make('button', '', o[0]);
      if (o[1] >= 2) x.appendChild(make('small', '', '$' + o[1]));
      x.type = 'button'; x.setAttribute('aria-pressed', o[1] === now);
      x.addEventListener('click', function () { press(x); pick(o[1]); show(); });
      b.push(x); g.appendChild(x);
    });
    function press(x) { b.forEach(function (y) { y.setAttribute('aria-pressed', y === x); }); }
    g.press = press;
    return g;
  }

  var pews = choices('The pew', PEWS, price, function (v) { price = v; });
  var parts = choices('The part of the wage set aside', PARTS, part, function (v) { part = v; });
  var go = make('button', 'ft-go', 'Meet Six Residents'), list = make('ul', 'ft-six');
  go.type = 'button';
  go.addEventListener('click', meet);
  list.setAttribute('aria-live', 'polite'); list.setAttribute('aria-label', 'Six people of Fredericksburg, 1850');
  box.appendChild(pews); box.appendChild(parts); box.appendChild(go); box.appendChild(list);

  // a pew chosen on the seating chart above becomes the pew to pay for
  var mine = null;
  document.addEventListener('click', function (e) {
    var td = e.target.closest && e.target.closest('.ft-plan td[data-price]');
    if (!td) return;
    price = +td.dataset.price;
    if (!mine) { mine = make('button'); mine.type = 'button'; pews.appendChild(mine); mine.addEventListener('click', function () { price = +mine.dataset.price; pews.press(null); mine.setAttribute('aria-pressed', 'true'); show(); }); }
    mine.dataset.price = price; mine.textContent = td.dataset.pew ? 'Pew No. ' + td.dataset.pew : 'The pew with no number';
    mine.appendChild(make('small', '', '$' + price)); pews.press(null); mine.setAttribute('aria-pressed', 'true'); show();
  });
  pews.addEventListener('click', function (e) { var b = e.target.closest('button'); if (mine && b && b !== mine) mine.setAttribute('aria-pressed', 'false'); });
  meet();
})();
