// Could You Afford A Pew? (/pew-game.html, Extras; the owner's idea, 2026-12-31, and the usher and the cards, 2027-01-01).
// 1. The church: ask the usher where to sit, or go and sit down. Every pew on the chart is somebody's, and three times
//    the visitor is asked to get up, like the man with the hogs at Holly Springs, Mississippi (Gospel Advocate, 1875,
//    page 336; in the article). Then he may step outside, where the block of wood is.
// 2. The census: a resident of Fredericksburg, Virginia, in 1850, on a card. 3. A way to get a seat, and the years it takes.
// The people, wages and sums are in pew-people.js, the pictures in pew-cards.js, and the chart is pew-plan.js's (page_shell.py
// loads them first). What the usher says is the game's; the note under it is the record. Rules the play keeps:
// - no dice, cards or luck in pictures or words (owner, 2026-12-31);
// - an enslaved person is told of in the third person, with no portrait, pew, sum or place among the people met;
// - real estate is never called money in hand, and no work is given to anybody the census lists without any.
(function () {
  var kit = window.PewPeople, art = window.PewCards, box = document.querySelector('.ft-game'), plan = document.querySelector('.ft-plan');
  var side = plan && plan.querySelector('.ft-pew-side');
  if (!kit || !art || !box || !side) return;
  var make = kit.make, money = kit.money, ARTICLE = '/_articles/pay-per-pew.htm';
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PARTS = [['A tenth', .1], ['A quarter', .25], ['Half', .5], ['All of it', 1]];
  // the buyers found in the census with their work (README.md, "The 29 buyers")
  var BUYER = { merchant: 'J. J. Berry|W. H. Cunningham|D. H. Gordon|P. Goolrick|Jno. Hart|H. B. Hoomes|T. F. Knox|A. K. Phillips|J. F. Scott|M. Slaughter|J. M. Whittemore|J. J. Young',
    physician: 'Dr. Wm. Browne|Dr. Carmichael|Dr. B. S. Herndon|Dr. J. H. Wallace|Dr. J. G. Wallace', lawyer: 'T. B. Barton|W. S. Barton', druggist: 'Dr. J. Cooke|Dr. J. B. Hall',
    dentist: 'M. A. Blankman', 'book keeper': 'M. H. Crump', 'bank cashier': 'A. Goodwin', 'flour inspector': 'J. W. Lucas', surveyor: 'Jno. Minor', 'captain in the navy': 'Capt. J. Rudd', manufacturer: 'F. Slaughter' };
  var you = null, part = .1, half = false, met = [];

  function button(text, cls, act) { var b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', act); return b; }
  function p(text, cls) { return make('p', cls || '', text); }
  function h(text, cls) { return make('h2', cls || '', text); }
  function link(text, href) { var l = make('a', '', text); l.href = href; return l; }
  function row() { var d = make('div', 'ft-g-row'); Array.prototype.forEach.call(arguments, function (b) { if (b) d.appendChild(b); }); return d; }
  function picture(cls, markup) { var d = make('div', cls); d.innerHTML = markup; return d; }   // only the game's own drawings
  function cap(w) { return w.charAt(0).toUpperCase() + w.slice(1); }
  // years and months, so that they add up with the two ages
  function span(years) {
    var m = Math.max(1, Math.round(years * 12)), y = Math.floor(m / 12); m %= 12;
    return [y ? y + (y === 1 ? ' year' : ' years') : '', m ? m + (m === 1 ? ' month' : ' months') : ''].filter(Boolean).join(' ');
  }
  function cents(n) { return n < 1 ? Math.round(n * 100) + ' cents' : '$' + n.toFixed(2); }

  // ---------------------------------------------------------------- the page: one panel, the chart under it when it is needed, the people met
  var stage = make('div', 'ft-g-stage'), album = make('div', 'ft-g-album'), buy = button('Could You Afford It?', 'ft-go', result), clock = null;
  stage.tabIndex = -1;
  box.textContent = ''; box.appendChild(stage);
  side.appendChild(buy);
  plan.parentNode.insertBefore(album, plan.nextSibling);
  plan.classList.add('ft-g-plan');
  plan.addEventListener('click', ready); plan.addEventListener('keydown', function () { setTimeout(ready); });
  function chosen() { var b = plan.querySelector('td button[aria-pressed="true"]'); return b ? b.parentNode.dataset : {}; }
  function ready() { buy.disabled = !chosen().price; }
  function step(name, parts, chart) {
    clearInterval(clock);
    stage.textContent = ''; stage.className = 'ft-g-stage ' + name;
    parts.forEach(function (e) { if (e) stage.appendChild(e); });
    plan.hidden = !chart; ready();
  }
  function goTo() { stage.focus({ preventScroll: true }); stage.scrollIntoView({ block: 'start' }); }

  // ---------------------------------------------------------------- 1. the church
  var intro = document.querySelector('.ft-g-intro'), says = make('div', 'ft-g-says'), moved = 0, seat = null, busy = false, asked = {}, names = [];
  var seats = Array.prototype.slice.call(plan.querySelectorAll('td[data-name] button')), first = plan.querySelector('td button[aria-pressed="true"]');
  var guest = picture('ft-g-man', art.man('visitor', '')), usher = picture('ft-g-man ft-g-man-usher', art.man('usher', ''));

  function church() {
    if (intro) intro.hidden = true;
    step('ft-g-church', [picture('ft-g-scene', art.scene('church', art.man('usher', 'ps-usher') + art.man('visitor', 'ps-guest'))),
      h('Sit Wherever You Like'), p('The service is about to begin. You know nobody here. An usher is standing in the aisle.'),
      row(button('Ask The Usher', 'ft-go', function () { ask(); goTo(); }), button('Find A Seat Yourself', 'ft-g-alt', function () { sitDown(); goTo(); })),
      button('Skip To The Census', 'ft-g-skip', function () { census(); goTo(); })], false);
  }

  // what may be asked: the question, the usher's answer, and the record behind it
  var TALK = [
    ['Where may I sit?', 'That depends. Do you own a pew?',
      'St. George\'s Church sold its pews on April 23, 1849. The seating plan still shows who bought each one, and for how much.'],
    ['Are there any free seats?', 'Some. They are kept for strangers.',
      'About a fifth of the 100 pews were not sold, and were left free for "strangers." John Coke Fowler, an English lawyer, wrote in 1844 that free seats were "generally in the worst situation in the church," and that to mark a seat free was "in effect a badge of poverty."'],
    ['How much does a pew cost?', 'Four hundred and sixty dollars, beside the rector\'s. Two hundred, at the far end.',
      'The 79 prices on the plan add up to $24,530. In 1850 a laborer in Virginia earned an average of 65 cents a day.'],
    ['Could I share somebody else\'s pew?', 'You would have to ask the owner.',
      'The history of St. George\'s mentions "cases of rent paid by occupants to the actual owners," but gives no amount. At the Old North Church in Boston, friends or neighbors could buy a pew together. It still had only one vote in the church\'s business.'],
    ['Once I buy one, is it mine for good?', 'As long as you keep up with what you owe.',
      'In 1867 St. George\'s charged each owner a yearly tax of 8 percent of the first price. In Boston in 1769 the Old North Church took back the pew of Amey Jackson, a widow, for her "deficiant [deficient] Contribution to this church."']];
  function ask() {
    var talk = make('div', 'ft-g-talk'), list = make('div', 'ft-g-asks');
    talk.setAttribute('aria-live', 'polite');
    function answer(t) {
      talk.textContent = ''; talk.appendChild(p(t[1], 'ft-g-big'));
      if (t[2]) { var n = p('', 'ft-g-record'); n.appendChild(make('b', '', 'The record: ')); n.appendChild(document.createTextNode(t[2])); talk.appendChild(n); }
    }
    TALK.forEach(function (t, i) {
      var b = button(t[0], asked[i] ? 'ft-g-asked' : '', function () { asked[i] = true; b.className = 'ft-g-asked'; answer(t); });
      list.appendChild(b);
    });
    answer(['', moved ? 'Is something the matter?' : 'Good morning. May I help you?']);
    step('ft-g-ask', [picture('ft-g-face', art.portrait({ sex: 'm', age: 52, means: 'N', work: '' })), make('p', 'ft-g-over', 'The usher'), talk, list,
      row(moved < 3 ? button('Find A Seat Yourself', 'ft-go', function () { sitDown(); goTo(); }) : button('Step Outside', 'ft-go', function () { outside(); goTo(); }),
        button('Go To The Census', 'ft-g-alt', function () { census(); goTo(); }))], false);
  }

  // the chart without its prices or names, two small figures on it, and the usher's words beside it
  function usherSays(big, parts) {
    says.textContent = ''; says.appendChild(p(big, 'ft-g-big'));
    parts.forEach(function (e) { says.appendChild(e); });
  }
  function place(man, x, y) { man.style.left = x + 'px'; man.style.top = y + 'px'; }
  function spot(td, who) {   // where a figure stands for this pew, measured on the chart as it is now
    var f = plan.getBoundingClientRect(), a = plan.querySelector('.ft-aisle').getBoundingClientRect(), t = td.getBoundingClientRect();
    return { aisle: a.left + a.width / 2 - f.left + (who || 0), x: t.left + t.width / 2 - f.left, y: Math.max(t.top + t.height / 2, a.top + 8) - f.top, seat: t.top + t.height / 2 - f.top, door: a.bottom - f.top };
  }
  function blind(on) {
    if (on === plan.classList.contains('ft-g-blind')) return;
    if (on) names = seats.map(function (b) { return b.getAttribute('aria-label'); });
    seats.forEach(function (b, i) { b.setAttribute('aria-label', on ? 'Seat ' + (i + 1) : names[i]); if (on) b.setAttribute('aria-pressed', 'false'); });
    plan.classList.toggle('ft-g-blind', on);
    if (on) { side.insertBefore(says, side.firstChild); says.setAttribute('aria-live', 'polite'); plan.appendChild(guest); plan.appendChild(usher); plan.addEventListener('click', sit); }
    else { [says, guest, usher].forEach(function (e) { e.remove(); }); plan.removeEventListener('click', sit); if (seat) seat.classList.remove('ft-g-sat'); }
  }
  function sitDown() {
    blind(true);
    step('ft-g-sit', [h('Choose A Seat'), p('Any pew on the chart. The pulpit is at the top, and you are at the door.'),
      row(button('Ask The Usher', 'ft-g-alt', function () { ask(); goTo(); }))], true);
    var s = spot(seats[0].parentNode);
    place(guest, s.aisle, s.door); usher.style.opacity = 0;
    usherSays('Choose a seat.', []);
  }
  function sit(e) {
    var b = e.target.closest('td[data-name] button');
    if (!b || busy || moved === 3) return;
    var td = b.parentNode, d = td.dataset, whose = d.name.replace(/^(The rector|Misses )/, function (w) { return w === 'The rector' ? 'the rector' : 'the ' + w; });
    if (td === seat) { usherSays('Please get up.', [p('You are still in the pew of ' + whose + '.')]); return; }
    if (seat) seat.classList.remove('ft-g-sat');
    seat = td; moved++; busy = true;
    usherSays('\u00a0', []);
    var s = spot(td), u = spot(td, 16), at = 0;
    function then(ms, act) { at += still ? 0 : ms; if (at) setTimeout(act, at); else act(); }
    usher.style.opacity = 0;
    place(guest, s.aisle, s.y);                                                         // up the aisle,
    then(600, function () { place(guest, s.x, s.seat); td.classList.add('ft-g-sat'); place(usher, u.aisle, u.door); });   // into the pew,
    then(350, function () { usher.style.opacity = 1; place(usher, u.aisle, u.y); });      // and the usher after him
    then(650, function () {
      busy = false;
      usherSays('Please get up.', moved < 3 ? [p('This pew belongs to ' + whose + '.'), p('Choose another seat.')] :
        [p('This pew belongs to ' + whose + '.'), button('Step Outside', 'ft-go', function () { outside(); goTo(); }), button('Ask The Usher', 'ft-g-alt', function () { ask(); goTo(); })]);
    });
  }

  // ---------------------------------------------------------------- the block of wood
  function outside() {
    blind(false);
    step('ft-g-outside', [picture('ft-g-scene', art.scene('door', art.man('visitor', 'ps-guest'))), h('A Block Of Wood'),
      p('You have sat in three pews, and every one had an owner. Beside the church door lies a large block of wood.'),
      row(button('Pick It Up', 'ft-go', function () { block(); goTo(); }), button('Leave It There', 'ft-g-alt', function () { census(); goTo(); }))], false);
  }
  function block() {
    var scene = picture('ft-g-scene ft-g-walk', art.scene('church', art.man('carrying', 'ps-guest ps-carry') + art.man('seated', 'ps-guest ps-seated')));
    var q = make('div', 'ft-g-after'), more = p('That is how the story was told of a church in Holly Springs, Mississippi. A man driving hogs to market had gone in one Lord\'s day, and was moved from one seat after another. He stepped outside, picked up a large block of wood, carried it about halfway up the aisle and sat down on it. The paper gives neither his name nor the date. ');
    more.appendChild(link('Read the whole story', ARTICLE + '#my-pew'));
    q.appendChild(h('"They offered him plenty of seats then."', 'ft-g-big')); q.appendChild(p('The Gospel Advocate, 1875, page 336', 'ft-g-over')); q.appendChild(more);
    q.appendChild(row(button('On To The Census', 'ft-go', function () { census(); goTo(); })));
    step('ft-g-block', [scene, q], false);
  }

  // ---------------------------------------------------------------- 2. the census
  // the free people whose means the census shows; the others are passed over (the page says so)
  function known(x) { return x.owns || x.means === 'L' || x.means === 'T' || x.means === 'D'; }
  function any() { var i = Math.floor(Math.random() * kit.all.length), x = kit.read(kit.all[i]); x.at = i; return x; }
  function pick() {
    var x = any();
    if (x.means === 'E') return x;
    while (x.means === 'E' || !known(x)) x = any();
    return x;
  }
  function label(x) {
    var who = x.sex === 'm' ? 'Man' : x.sex === 'f' ? 'Woman' : 'Person';
    if (x.means === 'E') return 'Enslaved ' + who.toLowerCase() + ', ' + x.age;
    return (x.work && !x.head ? cap(x.work) : who) + ', ' + x.age;
  }
  function wage(x) { return kit.year[x.means] || 0; }
  function rate(x) { return x.means === 'L' ? "a laborer's 65 cents a day" : x.means === 'T' ? "a carpenter's $1.22 a day" : '96 cents a week and board'; }

  function census() {
    blind(false);
    (seat && seat.dataset.price ? seat.querySelector('button') : first).click();   // the chart's own card needs a pew
    if (intro) intro.hidden = false;
    step('ft-g-start', [h('The Census Of 1850'), intro, row(button('Meet A Resident', 'ft-go', meet))], false);
  }
  function meet() {
    you = pick(); half = false;
    if (you.means === 'E') bound(you); else resident(you, true);
    goTo();
  }

  function bound(x) {
    var who = x.sex === 'f' ? 'she' : x.sex === 'm' ? 'he' : 'this person', his = x.sex === 'f' ? 'her' : x.sex === 'm' ? 'his' : "the person's";
    var more = p('In 1831 Patsy Garnett paid the rector of St. George\'s $200 for her freedom. Eighteen years later the same sum bought a pew at the far end of his church. ');
    more.appendChild(link('Read about Patsy Garnett', ARTICLE + '#garnett'));
    step('ft-g-bound', [h(label(x)), p('The census gives an age and the name of the holder, but not ' + his + ' own name.'),
      p('Under Virginia law ' + who + ' could not own property, and so could not own a pew. If ' + who + ' was hired out, the pay went to the holder.'), more, row(button('Return To The Census', 'ft-g-alt', meet))], false);
  }

  // an open census book: real lines from the lists, without names, and the one that was picked marked
  function book(x) {
    var b = make('div', 'ft-g-book'), left = make('div', 'ft-g-leaf ft-g-pen'), right = make('div', 'ft-g-leaf'), t = make('table'), lines = [x], i = x.at, y, z;
    b.setAttribute('aria-hidden', 'true');
    while (lines.length < 6) { i = (i + 1) % kit.all.length; y = kit.read(kit.all[i]); if (y.means !== 'E') lines.push(y); }
    z = x.at % 6; lines.splice(0, 1); lines.splice(z, 0, x);
    [null].concat(lines).forEach(function (l) {
      var tr = make('tr', l === x ? 'on' : '');
      (l ? [String(l.age), l.work && !l.head ? cap(l.work) : '', l.owns && !l.head ? l.owns.toLocaleString('en-US') : ''] : ['Age', 'Occupation', 'Real estate']).forEach(function (c) { tr.appendChild(make(l ? 'td' : 'th', '', c)); });
      t.appendChild(tr);
    });
    for (i = 0; i < 7; i++) left.appendChild(make('i'));
    right.appendChild(t); b.appendChild(left); b.appendChild(right);
    for (i = 0; i < 3; i++) b.appendChild(make('span', 'ft-g-turn'));
    return b;
  }
  function facts(x) {
    var dl = make('dl', 'ft-g-facts');
    [['Occupation', x.work && !x.head ? cap(x.work) : 'None listed'],
      ['Household', x.head ? 'That of ' + (x.work ? kit.a(x.work) : 'a property owner') + (x.home > 1 ? ', ' + x.home + ' people' : '') : x.home > 1 ? x.home + ' people' : 'Lives alone'],
      x.means === 'L' || x.means === 'T' ? [x.head ? 'Household wage' : 'Wage', x.means === 'L' ? '65 cents a day' : '$1.22 a day'] : null,
      [x.head ? 'Household real estate' : 'Real estate', x.owns ? money(x.owns) : 'None listed']].forEach(function (f) {
      if (!f) return;
      var d = make('div'); d.appendChild(make('dt', '', f[0])); d.appendChild(make('dd', '', f[1])); dl.appendChild(d);
    });
    return dl;
  }
  function card(x) {
    var c = make('div', 'ft-g-card'), w = make('div', 'ft-g-words');
    c.appendChild(picture('ft-g-pic', art.card(x)));
    w.appendChild(p('Fredericksburg, Virginia, 1850', 'ft-g-over')); w.appendChild(h(label(x))); w.appendChild(facts(x));
    if (x.means === 'D' && !x.owns) w.appendChild(p('Suppose she went out as a domestic, for 96 cents a week and her board.', 'ft-g-suppose'));
    c.appendChild(w);
    return c;
  }
  function resident(x, turn) {
    var c = card(x), ways = make('div', 'ft-g-ways');
    you = x;
    if (turn) c.classList.add('ft-g-rise');
    remember(x);
    ways.appendChild(h('Take This Person\'s Place. How Will You Get A Seat?'));
    ways.append(row(button('Buy A Pew', 'ft-go', function () { half = false; choose(); goTo(); }), button('Share One With A Neighbor', 'ft-g-alt', function () { half = true; choose(); goTo(); }),
      button('Take A Free Seat', 'ft-g-alt', free)), button('Meet Another Resident', 'ft-g-skip', meet));
    step('ft-g-resident', [turn ? book(x) : null, turn ? p('Drawn for the game from real census entries.', 'ft-g-credit') : null, c, ways], false);
  }

  // ---------------------------------------------------------------- 3. a seat
  function choose() {
    var parts = [make('p', 'ft-g-over', label(you)), h(half ? 'Half A Pew' : 'Choose A Pew')];
    if (half) parts.push(p('At the Old North Church in Boston, friends or neighbors could buy a pew together. Suppose St. George\'s allowed it too. You pay half the price, and a neighbor pays the rest.'));
    if (wage(you) && !(you.means === 'D' && you.owns)) {
      var g = make('div', 'ft-choose'), b = PARTS.map(function (o) {
        var x = button(o[0], '', function () { part = o[1]; b.forEach(function (y) { y.setAttribute('aria-pressed', y === x); }); });
        x.setAttribute('aria-pressed', o[1] === part);
        return x;
      });
      g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'How much of the wage to set aside');
      g.appendChild(p('How much of ' + rate(you) + ' will you set aside?')); b.forEach(function (x) { g.appendChild(x); });
      parts.push(g);
    }
    parts.push(p('Choose a pew on the chart. The pulpit is at the top.', 'ft-g-next'));
    buy.textContent = half ? 'Could You Afford Half?' : 'Could You Afford It?';
    step('ft-g-choose', parts, true);
  }
  function pewName(d) { return d.pew ? 'Pew No. ' + d.pew : 'The pew with no number'; }
  function partName() { return PARTS.filter(function (o) { return o[1] === part; })[0][0].toLowerCase().replace('all of it', 'all'); }

  // the time it would take, or null where no wage is known
  function saving(x, price) {
    if (!wage(x) || (x.means === 'D' && x.owns)) return null;
    var years = Math.max(1, Math.round(price / (wage(x) * part) * 12)) / 12;   // whole months, so that the ages and the time agree
    return { years: years, age: Math.floor(x.age + years), done: Math.floor(1850 + 7.5 / 12 + years), left: wage(x) / 52 * (1 - part) };
  }
  // the price against the real estate: a share of it, and never a yes
  function estate(x, price) {
    var s = price / x.owns, own = x.head ? 'The Household\'s' : 'Your';
    return { head: s === 1 ? 'All Of ' + own + ' Real Estate' : s >= .75 ? 'Nearly All Of ' + own + ' Real Estate' : (s < .01 ? 'Less Than 1 Percent' : Math.round(s * 100) + ' Percent') + ' Of ' + own + ' Real Estate',
      short: kit.share(s).toLowerCase() + ' of the real estate' };
  }
  function table(rows) {
    var t = make('table', 'ft-g-sum');
    rows.forEach(function (r) { if (!r) return; var tr = make('tr'), a = make('th', '', r[0]); a.scope = 'row'; tr.appendChild(a); tr.appendChild(make('td', '', r[1])); t.appendChild(tr); });
    return t;
  }

  function result() {
    var d = chosen(), full = +d.price, price = half ? full / 2 : full;
    if (!price) return;
    var s = saving(you, price), rich = you.owns >= price, what = (half ? 'Half of ' + pewName(d).replace(/^The/, 'the') : pewName(d)) + ', ' + cents(price).replace('.00', '');
    var e = you.owns && estate(you, price), work = Object.keys(BUYER).filter(function (k) { return BUYER[k].split('|').indexOf(d.name) >= 0; })[0];
    var parts = [p(label(you) + '. ' + what + '.', 'ft-g-over')], board = you.means !== 'D';
    if (rich) {
      parts.push(h(e.head, 'ft-g-big'), p('The price comes to ' + e.short.replace('the real estate', 'the ' + money(you.owns) + ' in real estate ' + (you.head ? 'the household has' : 'you own')) + '. That is the value of land and buildings. The census does not say how much money anybody had.'));
      if (s) parts.push(p('Out of ' + rate(you) + ', setting aside ' + partName() + ', it would take ' + span(s.years) + '.'));
    } else {
      parts.push(h(!s ? 'More Than The Real Estate' : s.age >= 100 ? 'Not In One Lifetime' : 'You Would Be ' + s.age, 'ft-g-big'));
      if (you.owns) parts.push(p('The price is more than the ' + money(you.owns) + ' in real estate ' + (you.head ? 'the household has.' : 'you own.')));
      if (!s) parts.push(p(you.work ? 'The census volume prints no wage for ' + kit.a(you.work) + ', so nobody can say how long the rest would take.' : 'No occupation is listed, so nobody can say how long the rest would take.'));
      else parts.push(table([['Your age in 1850', String(you.age)], ['Your age when it is paid for', s.age >= 100 ? 'Past 100' : String(s.age)], ['Time spent saving', span(s.years)], ['The year it is paid for', String(s.done)],
        ['Left each week', part === 1 ? 'Nothing' : cents(s.left) + (board ? '' : ', besides board')], board && you.home > 1 ? ['People in the household', String(you.home)] : null, board ? ['Board for one workingman', '$1.49 a week'] : null]),
        p('This is the wage of 1850 carried forward unchanged, with no days lost.', 'ft-g-credit'));
    }
    parts.push(p(('In 1849 this pew went to ' + d.name + (work ? ', ' + kit.a(work) : '') + '.').replace('..', '.')));
    parts.push(row(button('Meet Another Resident', 'ft-go', meet), full > 200 ? button(rich ? 'Try Another Pew' : 'Try A Cheaper Pew', 'ft-g-alt', function () { choose(); goTo(); }) : button('Try Another Pew', 'ft-g-alt', function () { choose(); goTo(); }),
      button('Another Way To Get A Seat', 'ft-g-alt', function () { resident(you, false); goTo(); })));
    remember(you, what + ': ' + (rich ? e.short : s ? span(s.years) + ', at ' + partName() + ' of the wage' : 'more than the real estate'));
    function show() { step('ft-g-result', parts, false); goTo(); }
    if (s && !rich && !still) years(you, s, show); else show();
  }

  // the years of saving: the calendar, the box and the face, and a way to skip them
  var TIMES = [[1862, 'The Battle of Fredericksburg'], [1865, 'The war ends'], [1867, 'Pew owners are charged a yearly tax'], [1943, 'The pew tax is abolished']];
  function years(x, s, done) {
    var box = make('div', 'ft-g-years'), face = make('div', 'ft-g-pic'), leaf = make('div', 'ft-g-year'), coins = make('div', 'ft-g-coins'), fill = make('i'), age = p('', 'ft-g-over'), news = p('\u00a0', 'ft-g-news');
    var ticks = Math.min(70, Math.max(24, Math.round(s.years * 2))), n = 0, last = 0;
    coins.appendChild(fill); [face, leaf, coins].forEach(function (e) { box.appendChild(e); });
    function tick() {
      var f = n / ticks, now = Math.floor(1850 + 7.5 / 12 + s.years * f), old = Math.floor(x.age + s.years * f), stageOf = (old >= 30) + (old >= 45) + (old >= 50);
      if (stageOf !== last || !n) { face.innerHTML = art.portrait(x, Math.min(old, 99)); last = stageOf; }
      leaf.textContent = now; fill.style.height = Math.round(f * 100) + '%'; age.textContent = old < 100 ? 'Age ' + old : 'Past 100';
      TIMES.forEach(function (t) { if (now >= t[0] && now < t[0] + Math.max(3, s.years / 9)) news.textContent = t[0] + ': ' + t[1]; });
      if (n++ >= ticks) { clearInterval(clock); clock = setTimeout(done, 500); }
    }
    step('ft-g-passing', [h('Setting Aside ' + cap(partName()) + ' Of The Wage'), box, age, news, button('Skip', 'ft-g-skip', function () { clearInterval(clock); clearTimeout(clock); done(); })], false);
    tick(); clock = setInterval(tick, 60); goTo();
  }

  function free() {
    remember(you, 'A free seat');
    step('ft-g-result', [p(label(you) + '.', 'ft-g-over'), h('You May Sit Down Today', 'ft-g-big'), p('About a fifth of the 100 pews at St. George\'s were not sold, and were left free for "strangers."'),
      p('John Coke Fowler, an English lawyer, wrote in 1844 that free seats were "generally in the worst situation in the church," and that to mark a seat free was "in effect a badge of poverty."'),
      row(button('Meet Another Resident', 'ft-go', meet), button('Another Way To Get A Seat', 'ft-g-alt', function () { resident(you, false); goTo(); }))], false);
    goTo();
  }

  // ---------------------------------------------------------------- the people met, newest first; each card opens again
  function remember(x, what) {
    var m = met.filter(function (o) { return o.x === x; })[0];
    if (!m) met.unshift(m = { x: x, what: '' });
    if (what) m.what = what;
    album.textContent = '';
    album.appendChild(h('People You\'ve Met'));
    var ul = make('ul');
    met.forEach(function (o) {
      var li = make('li'), b = button('', '', function () { resident(o.x, false); goTo(); }), w = make('span');
      b.appendChild(picture('ft-g-mini', art.portrait(o.x)));
      w.appendChild(make('b', '', label(o.x))); w.appendChild(document.createTextNode(o.what || 'No seat yet')); b.appendChild(w);
      li.appendChild(b); ul.appendChild(li);
    });
    album.appendChild(ul);
  }
  church();
})();
