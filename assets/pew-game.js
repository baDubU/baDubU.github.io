// Could You Afford A Pew? (/pew-game.html, Extras; the owner's idea, 2026-12-31; the usher and the cards, 2027-01-01).
// The words are told to the player as in a choose-your-own-adventure book (ChatGPT's draft, 2027-01-01, worked over here; README.md, "The story").
// 1. The church fills, and the visitor comes in last, behind a man who shuts his pew door on him. He may ask the usher where to sit, or go and sit down. Every pew on the
//    chart is somebody's, and three times he is asked to get up, each time in another way, like the man with the hogs at Holly Springs, Mississippi (Gospel Advocate, 1875,
//    page 336; in the article). Then he may step outside, where the block of wood is.
// 2. The census: choose a line in the book of Fredericksburg, Virginia, 1850, and meet that person on a card. After the
//    first, the second list is shown once to everybody: the enslaved.
// 3. A way to get a seat, alone or (as a supposition) with others of the household, the years it takes, what else the price
//    would pay for, and the view from the pew. The people met gather in a church of their own (gather).
// 4. The player is the usher (a first version): a stranger, an empty pew with an owner, and James 2:1-4.
// 5. Cincinnati, 1872: free seats, and nothing to press. The visitor of the first scene, known by his hat, comes in last, as he
//    did there. Nobody else wears that hat, and nobody goes up to him.
// The people, wages and sums are in pew-people.js, the pictures in pew-cards.js, and the chart is pew-plan.js's (page_shell.py
// loads them first). What the usher says is the game's; the note under it is the record. Rules the play keeps:
// - no dice, playing cards or luck in pictures or words (owner, 2026-12-31);
// - the enslaved are told of in the third person, with no portrait, pew or sum; nobody chooses one, and the usher sorts none;
// - real estate is never called money in hand, and no work is given to anybody the census lists without any;
// - no score, and no comment after the Scripture or the quotations.
// For a look at one part: /pew-game.html#census, #usher or #cincinnati.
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
  var you = null, help = [], part = .1, half = false, met = [], second = false, gathered = false, lastPew = null, ended = '', opened = false;

  function button(text, cls, act) { var b = make('button', cls, text); b.type = 'button'; b.addEventListener('click', act); return b; }
  function p(text, cls) { return make('p', cls || '', text); }
  function h(text, cls) { return make('h2', cls || '', text); }
  function big(text) { return p(text, 'ft-g-big'); }
  function add(to, parts) { parts.forEach(function (e) { if (e) to.appendChild(typeof e === 'string' ? p(e) : e); }); return to; }   // plain words are a paragraph
  function link(text, href) { var l = make('a', '', text); l.href = href; return l; }
  function row() { var d = make('div', 'ft-g-row'); Array.prototype.forEach.call(arguments, function (b) { if (b) d.appendChild(b); }); return d; }
  function picture(cls, markup) { var d = make('div', cls); d.innerHTML = markup; return d; }   // only the game's own drawings
  function cap(w) { return w.charAt(0).toUpperCase() + w.slice(1); }
  // years and months, so that they add up with the two ages
  function span(years) {
    var m = Math.max(1, Math.round(years * 12)), y = Math.floor(m / 12); m %= 12;
    return [y ? y + (y === 1 ? ' year' : ' years') : '', m ? m + (m === 1 ? ' month' : ' months') : ''].filter(Boolean).join(' ');
  }
  function dollars(n) { return cents(n).replace('.00', ''); }
  function cents(n) { return n < 1 ? Math.round(n * 100) + ' cents' : '$' + n.toFixed(2); }

  // ---------------------------------------------------------------- the page: one panel, the chart under it when it is needed, the people met
  var stage = make('div', 'ft-g-stage'), album = make('div', 'ft-g-album'), buy = button('Could You Afford It?', 'ft-go', result), clock = null;
  stage.tabIndex = plan.tabIndex = -1;
  box.textContent = ''; box.appendChild(stage);
  side.appendChild(buy);
  plan.parentNode.insertBefore(album, plan.nextSibling);
  plan.classList.add('ft-g-plan');
  plan.addEventListener('click', ready); plan.addEventListener('keydown', function () { setTimeout(ready); });
  function pewNow() { var b = plan.querySelector('td button[aria-pressed="true"]'); return b && b.parentNode; }
  function chosen() { return (pewNow() || { dataset: {} }).dataset; }
  function ready() { buy.disabled = !chosen().price; }
  function step(name, parts, chart) {
    clearInterval(clock); later.forEach(clearTimeout); later = [];
    stage.textContent = ''; stage.className = 'ft-g-stage ' + name;
    parts.forEach(function (e) { if (e) stage.appendChild(e); });
    stage.hidden = !parts.length; plan.hidden = !chart; ready();
  }
  // something that happens a little later on this step, and not at all if the player has gone on
  var later = [];
  function soon(ms, act) { if (still || !ms) act(); else later.push(setTimeout(act, ms)); }
  function goTo() { var to = stage.hidden ? plan : stage; to.focus({ preventScroll: true }); to.scrollIntoView({ block: 'start' }); }

  // ---------------------------------------------------------------- 1. the church
  var intro = document.querySelector('.ft-g-intro'), place1850 = document.querySelector('.ft-sub'), says = make('div', 'ft-g-says'), moved = 0, seat = null, busy = false, asked = {}, names = [], sat = [];
  var seats = Array.prototype.slice.call(plan.querySelectorAll('td[data-name] button')), first = plan.querySelector('td button[aria-pressed="true"]');
  function figure(who, cls) { return picture('ft-g-man' + (cls || ''), art.man(who, '')); }
  var guest = figure('visitor'), usher = figure('usher', ' ft-g-man-usher');

  // somebody comes up the aisle of a picture of the church, turns in at his row and sits down there (seat s, number i)
  // o: at, when he comes; side of the aisle (-1, 1); pause, how long he stands at the door; walk, how long he takes
  function enter(scene, s, i, which, o) {
    soon(o.at, function () {
      var svg = scene.querySelector('svg'), tall = art.size(which), walk = o.walk || 1700;
      function pose(x, y, down) { return 'translate(' + x + 'px, ' + (y + (down || 0)) + 'px) scale(' + art.high(y) * tall / 150 + ')'; }
      svg.insertAdjacentHTML('beforeend', art.walker(which));
      var f = svg.lastElementChild, from = pose(art.lane(424, o.side), 424), to = art.lane(s.y, o.side);
      f.style.transform = from; f.animate({ opacity: [0, 1] }, 250);
      if (o.pause) f.classList.add('ps-stand');
      soon(o.pause || 1, function () {
        f.classList.remove('ps-stand');
        f.animate({ transform: [from, pose(to, s.y)] }, { duration: walk, easing: 'cubic-bezier(.3, .4, .6, 1)', fill: 'both' });
        soon(walk, function () {
          scene.querySelector('.ps-row-' + s.row).appendChild(f);
          f.getAnimations().forEach(function (a) { a.cancel(); });
          f.animate([{ transform: pose(to, s.y) }, { transform: pose(s.x, s.y), offset: .7 }, { transform: pose(s.x, s.y, Math.max(0, art.high(s.y) * tall - s.high)) }], { duration: 900, easing: 'ease-in-out', fill: 'both' });
        });
        soon(walk + 900, function () { f.remove(); scene.querySelector('.ps-in-' + i).classList.add('on'); });
      });
    });
  }
  function all(scene, sel, cls) { scene.querySelectorAll(sel).forEach(function (e) { e.classList.add(cls); }); }

  function church() {
    var room = art.church({ usher: true }), scene = picture('ft-g-scene ft-g-arrive', room.svg), note = p('The conversations are imagined. The man in the broad-brimmed hat comes from a story published in 1875. ', 'ft-g-credit');
    opened = true;
    if (intro) intro.hidden = true;
    if (place1850) place1850.hidden = true;      // the census says where and when it is
    note.appendChild(button('How The Game Works', 'ft-g-inline', function () { var d = document.querySelector('.ft-note'); d.open = true; d.scrollIntoView({ block: 'start' }); d.firstElementChild.focus({ preventScroll: true }); }));
    art.load(['visitor', 'gentleman', 'plain', 'woman', 'lady', 'child']);
    step('ft-g-church', [scene, h('Sunday Morning'), p('The man ahead of you holds the church door open. You thank him and follow him up the aisle.'),
      p('A few steps on, he opens a little door at the end of a pew. You start to follow him in there, too, but he turns around and shuts it.'),
      p('There\'s a plate on the door. Now that you look, there\'s one on the next door, and the next.'),
      p('You\'re only passing through town. You don\'t know a soul here, and you\'re standing in the middle of the aisle. A few rows ahead, an usher catches your eye.'),
      row(button('Speak To The Usher', 'ft-go', function () { ask(); goTo(); }), button('Try An Empty Pew', 'ft-g-alt', function () { sitDown(); goTo(); })),
      button('Skip To The Census', 'ft-g-skip', function () { census(); goTo(); }), note], false);
    // the people come in by the side of the aisle away from the usher. Last comes the man who shuts his door (lead), and the visitor
    // behind him, who is left standing in the aisle.
    var lead = room.seats.findIndex(function (s) { return s.row === 5 && s.x > 480; }), others = room.seats.map(function (s, i) { return i * 7 % room.seats.length; }).filter(function (k) { return k !== lead; }), last = 400 + 8 * 750;
    if (still || !scene.animate) all(scene, '.ps-in', 'on');
    else {
      others.forEach(function (k, i) { var j = i - (others.length - 8); if (j < 0) scene.querySelector('.ps-in-' + k).classList.add('on'); else enter(scene, room.seats[k], k, room.seats[k].who, { at: 400 + j * 750, side: 1, walk: 1500 }); });
      enter(scene, room.seats[lead], lead, room.seats[lead].who, { at: last, side: 1, walk: 1300 });
    }
    soon(last + 1000, function () {
      var svg = scene.querySelector('svg'), f, at = function (y) { return 'translate(' + art.lane(y, 1) + 'px, ' + y + 'px) scale(' + art.high(y) / 150 + ')'; };
      svg.insertAdjacentHTML('beforeend', art.walker('visitor')); f = svg.lastElementChild; f.style.transform = at(402);
      if (still || !scene.animate) { f.classList.add('ps-stand'); return; }
      f.animate({ opacity: [0, 1] }, 250); f.animate({ transform: [at(424), at(402)] }, { duration: 1100, easing: 'ease-out' });
      soon(1100, function () { f.classList.add('ps-stand'); });
    });
  }

  // what may be asked: the question, what is said (the quoted words stand out), and the record behind it. STAY takes the place of the
  // first question when he has been asked to get up three times.
  var TALK = [
    ['Where may I sit?', ['"Which pew is yours?"', 'You explain that you\'re just passing through.', '"Oh. I thought you were looking for your pew."'],
      'On April 23, 1849, St. George\'s Church in Fredericksburg, Virginia, sold its pews. You can still look at the seating plan and see what the buyers paid.'],
    ['Aren\'t there any free seats?', ['"Yes, back by the door. See that fellow on the end? I gave him the last place just a minute ago."'],
      'St. George\'s left about a fifth of its 100 pews free for "strangers." In this scene all those places have been taken.'],
    ['What would a pew cost me?', ['"Do you see the one beside the rector\'s? Four hundred and sixty dollars."', 'You turn and look back toward the door.', '"Two hundred, even back there."'],
      'The 79 prices on the plan add up to $24,530. The following year a laborer in Virginia earned an average of 65 cents a day.'],
    ['Couldn\'t I sit with somebody?', ['"Certainly, if they invite you. Is there anybody here you know?"', 'That\'s the very question you\'d hoped he wouldn\'t ask.'],
      'The history of St. George\'s mentions "cases of rent paid by occupants to the actual owners." It doesn\'t say how much. At the Old North Church in Boston, friends or neighbors could buy a pew together.'],
    ['Once I\'ve paid for it, is it mine for good?', ['"I\'d ask the treasurer about that before I handed him my money."'],
      'In 1867, years after this sale, St. George\'s charged its pew owners a yearly tax of 8 percent of the original price. On a $200 pew that came to $16 that year.']];
  var STAY = ['Is there anywhere I can stay?', ['"I can tell you who owns every pew down this aisle. I\'m afraid I can\'t tell you which of them will stay empty."'], TALK[0][2]];
  function ask() {
    var talk = make('div', 'ft-g-talk'), list = make('div', 'ft-g-asks');
    talk.setAttribute('aria-live', 'polite');
    function answer(said, record) {
      talk.textContent = ''; add(talk, said.map(function (s) { return s.charAt(0) === '"' ? big(s) : s; }));
      if (record) { var n = p('', 'ft-g-record'); n.appendChild(make('b', '', 'The record: ')); n.appendChild(document.createTextNode(record)); talk.appendChild(n); }
    }
    TALK.forEach(function (t, i) {
      if (!i && moved > 2) { t = STAY; i = 'stay'; }
      var b = button(t[0], asked[i] ? 'ft-g-asked' : '', function () { asked[i] = true; b.className = 'ft-g-asked'; answer(t[1], t[2]); });
      list.appendChild(b);
    });
    answer([['"Good morning. Are you looking for somebody?"'], ['"I see you\'ve met the people who sit there."'], ['"You\'re still looking for a seat?"'],
      ['The usher starts to ask whether he can help you. This time you get the first word.', '"I\'ve had three seats this morning. Where may I keep one?"']][moved]);
    step('ft-g-ask', [picture('ft-g-face', art.portrait({ sex: 'm', age: 52, means: 'N', work: '' })), make('p', 'ft-g-over', 'The usher'), talk, list,
      row(moved < 3 ? button('Find A Seat Myself', 'ft-go', function () { sitDown(); goTo(); }) : button('Step Outside', 'ft-go', function () { outside(); goTo(); }),
        button('Go To The Census', 'ft-g-alt', function () { census(); goTo(); }))], false);
  }

  // the chart without its prices or names, two small figures on it, and the usher's words beside it
  function told(parts) { says.textContent = ''; add(says, parts); }
  function place(man, x, y) {
    man.style.left = x + 'px'; man.style.top = y + 'px';
    man.classList.add('ps-go'); clearTimeout(man.going); man.going = setTimeout(function () { man.classList.remove('ps-go'); }, 600);
  }
  function spot(td, who) {   // where a figure stands for this pew, measured on the chart as it is now
    var f = plan.getBoundingClientRect(), a = plan.querySelector('.ft-aisle').getBoundingClientRect(), t = td.getBoundingClientRect();
    return { aisle: a.left + a.width / 2 - f.left + (who || 0), x: t.left + t.width / 2 - f.left, y: Math.max(t.top + t.height / 2, a.top + 8) - f.top, seat: t.top + t.height / 2 - f.top, door: a.bottom - f.top };
  }
  // on: 'sit' (the visitor looks for a seat), 'met' (the people met, in their seats) or 'duty' (the player is the usher)
  function blind(on) {
    var now = plan.dataset.blind || '';
    on = on || '';
    plan.querySelectorAll('.ft-g-at').forEach(function (e) { e.remove(); });
    plan.querySelectorAll('.ft-g-man').forEach(function (e) { e.remove(); });
    ['ft-g-full', 'ft-g-empty', 'ft-g-own', 'ft-g-yours', 'ft-g-sat'].forEach(function (c) { plan.querySelectorAll('.' + c).forEach(function (e) { e.classList.remove(c); }); });
    if (on && !now) names = seats.map(function (b) { return b.getAttribute('aria-label'); });
    seats.forEach(function (b, i) {
      if (on || now) b.setAttribute('aria-label', on ? 'Seat ' + (i + 1) : names[i]);
      if (on) b.setAttribute('aria-pressed', 'false');
      b.disabled = on === 'met' || on === 'duty';
    });
    plan.dataset.blind = on;
    plan.classList.toggle('ft-g-blind', !!on); plan.classList.toggle('ft-g-duty', on === 'duty');
    plan.removeEventListener('click', sit);
    if (!on) { says.remove(); return; }
    side.insertBefore(says, side.firstChild); says.setAttribute('aria-live', 'polite');
    if (on === 'sit') { plan.appendChild(guest); plan.appendChild(usher); plan.addEventListener('click', sit); }
  }
  // keep this pew (or the door) in sight above the words, where they lie over the foot of the chart
  function look(td, phone) {   // phone: only where the words lie over the chart
    var r = td.getBoundingClientRect(), s = says.getBoundingClientRect(), under = s.left < plan.querySelector('table').getBoundingClientRect().right, foot = window.innerHeight - (under ? s.height + 20 : 20);
    if (phone && !under) return;
    var by = r.top < 130 || foot < 260 ? r.top - 130 : r.bottom > foot ? r.bottom - foot : 0;
    if (!under && s.top < 70) by = Math.min(by, s.top - 70);      // the words stand beside the chart: never push their heading off the top
    if (by) window.scrollBy({ top: by, behavior: still ? 'auto' : 'smooth' });
  }
  function sitDown() {
    blind('sit');
    step('ft-g-sit', [h('Choose A Seat'), moved ? null : p('From the back you can see several places where you\'d have a whole pew to yourself. You could slip into one near the door. Then again, you\'ve come to hear the sermon.'),
      p('The chart is the seating plan of St. George\'s Church, Fredericksburg, Virginia, 1849.', 'ft-g-credit'), row(button('Ask The Usher', 'ft-g-alt', function () { ask(); goTo(); }))], true);
    var s = spot(seats[0].parentNode);
    place(guest, s.aisle, s.door); usher.style.opacity = 0;
    told([big(['Where will you sit?', 'Which pew will you try next?', 'Where will you try a third time?'][moved]), moved ? null : 'The pulpit is at the top. You\'re at the door.']);
  }
  function sit(e) {
    var b = e.target.closest('td[data-name] button');
    if (!b || busy || moved === 3) return;
    var td = b.parentNode, d = td.dataset;
    if (td === seat) { told([big('You\'ve just come out of that one. Try another.')]); return; }
    if (seat) seat.classList.remove('ft-g-sat');
    seat = td; sat.push(td); busy = true;
    // three refusals, each in its own way: a family at its pew, the usher, and the usher again. The visitor is slower every time.
    var nth = ++moved, ours = nth === 1 && d.name !== 'The rector', comer = ours ? figure(/^(Mrs|Miss)/.test(d.name) ? 'lady' : 'gentleman') : usher;
    plan.querySelectorAll('.ft-g-caller').forEach(function (e) { e.remove(); });
    if (ours) { comer.classList.add('ft-g-caller'); plan.appendChild(comer); }
    told([big('\u00a0')]);
    var s = spot(td), u = spot(td, 16), at = 0;
    function then(ms, act) { at += still ? 0 : ms; if (at) setTimeout(act, at); else act(); }
    function up(part) { return function () { place(guest, s.aisle, s.door + (s.y - s.door) * part); }; }
    usher.style.opacity = comer.style.opacity = 0;
    if (nth === 1) up(1)();                                                             // up the aisle, stopping on the way the second time and the third,
    if (nth === 2) { up(.5)(); then(1300, up(1)); }
    if (nth === 3) { up(.3)(); then(1300, up(.7)); then(1400, up(1)); }
    // into the pew, and the first line; and somebody after him
    var rector = nth === 1 && !ours, start = rector ? 'The usher leans down so he can speak to you quietly.' : ['You\'ve just settled yourself when somebody opens the little door beside you.',
      'This time you leave plenty of room at the end, in case anybody else comes along.', 'You sit down on the very edge of the seat.'][nth - 1];
    then(600, function () { place(guest, s.x, s.seat); td.classList.add('ft-g-sat'); place(comer, u.aisle, u.door); told([start]); });
    then(nth === 1 ? 600 : 1300, function () { comer.style.opacity = 1; place(comer, u.aisle, u.y); });
    then(700, function () {
      var plate = p('On the seating plan of 1849: ' + d.name, 'ft-g-credit'), on = p('Choose another pew on the plan.', 'ft-g-next');
      busy = false;
      if (rector) told([start, big('"You\'ll want to be out of there in a minute. That\'s the rector\'s pew."'), plate, on]);
      else if (nth === 1) told([start, big('"Excuse me. I believe you\'re in our pew."'), 'You stand to let them pass. They wait for you to come out.', plate, on]);
      if (nth === 2) told([start, 'The usher comes along.', big('"I\'m sorry. You\'ll have to give up this one, too."'), plate, p('Try another pew.', 'ft-g-next')]);
      if (nth === 3) told([start, 'The usher is coming your way again.', big('"Please get up."'), 'This time you\'re on your feet before he finishes asking.', plate,
        button('Step Outside', 'ft-go', function () { outside(); goTo(); }), button('Ask The Usher For Help', 'ft-g-alt', function () { ask(); goTo(); })]);
      look(td, true);
    });
    then(1300, function () { if (moved === nth && !busy) { place(guest, s.aisle - 8, s.y); td.classList.remove('ft-g-sat'); } });     // he gets up
  }

  // ---------------------------------------------------------------- the block of wood
  function outside() {
    blind(); art.load(['carrying', 'setting', 'standing', 'seated']);
    step('ft-g-outside', [picture('ft-g-scene', art.scene('door', art.person('visitor', 'ps-guest'))), h('Outside The Church'),
      p('The door closes behind you. For the first time this morning there\'s nobody at your elbow asking you to move.'),
      p('Beside the steps lies a large block of wood. You look at it a moment, then back at the church door.'), p('It would make a pretty good seat.'),
      row(button('Pick It Up And Go Back In', 'ft-go', function () { block(); goTo(); }), button('Leave It And Look At The Records', 'ft-g-alt', function () { census(); goTo(); }))], false);
  }
  // The paper tells that he carried the block about halfway up the aisle and sat down on it, and that he was offered seats then.
  // The turned heads and the two or three who motion to him are the game's. The quotation waits until he has been looked at.
  function block() {
    var room = art.church({}), scene = picture('ft-g-scene ft-g-block-in', room.svg), svg = scene.querySelector('svg'), man = null, slow = !still && scene.animate;
    var q = make('div', 'ft-g-after'), more = p('The paper says he tried one seat after another before he went outside for the block. It gives neither his name nor the date. ');
    more.appendChild(link('Read the whole story', ARTICLE + '#my-pew'));
    add(q, [h('"They offered him plenty of seats then."', 'ft-g-big'), p('The Gospel Advocate, 1875, page 336', 'ft-g-over'),
      'The man who thought of that was driving hogs to market on foot, all the way from Tennessee. On the Lord\'s day he stopped in Holly Springs, Mississippi, and went to worship with the Episcopalians in their new building.', more,
      row(button('What Did A Pew Cost?', 'ft-go', function () { census(); goTo(); }))]);
    step('ft-g-block', [scene, q], false);
    function pose(y) { return 'translate(480px, ' + y + 'px) scale(' + art.high(y) / 150 + ')'; }
    function be(which) {
      if (man) man.remove();
      svg.insertAdjacentHTML('beforeend', art.walker(which)); man = svg.lastElementChild; man.style.transform = pose(332);
      if (which !== 'carrying') man.classList.add('ps-stand');
    }
    function turn(from) { room.seats.forEach(function (s, i) { if (s.row >= from) scene.querySelector('.ps-in-' + i).classList.add('turn'); }); }
    var wave = [[3, -1], [4, 1], [5, -1]].map(function (w) { return room.seats.findIndex(function (s) { return s.row === w[0] && s.room && (s.x < 480 ? -1 : 1) === w[1]; }); }).filter(function (i) { return i >= 0; });
    function motion(i) { scene.querySelector('.ps-in-' + i).classList.add('wave'); }
    if (!slow) { be('seated'); turn(0); wave.forEach(motion); return; }
    q.style.opacity = 0; q.inert = true;
    be('carrying');
    man.animate({ opacity: [0, 1] }, 250);
    man.animate({ transform: [pose(428), pose(332)] }, { duration: 3600, easing: 'linear', fill: 'both' });
    [5, 4, 3, 2, 0].forEach(function (r, i) { soon([900, 1700, 2500, 3100, 3700][i], function () { turn(r); }); });
    soon(3600, function () { be('carrying'); man.classList.add('ps-stand'); });
    soon(4000, function () { be('setting'); });
    soon(4700, function () { be('standing'); });
    soon(5300, function () { be('seated'); });
    wave.forEach(function (i, n) { soon(6800 + n * 900, function () { motion(i); }); });      // a pause, and then one after another
    soon(6800 + wave.length * 900 + 1300, function () { q.style.opacity = 1; q.inert = false; });
  }

  // ---------------------------------------------------------------- 2. the census
  // the free people whose means the census shows, in the order of the list; the others are passed over (the page says so)
  var town = kit.all.map(function (s, i) { var x = kit.read(s); x.at = i; return x; }).filter(function (x) { return x.owns || x.means === 'L' || x.means === 'T' || x.means === 'D'; });
  var lines = null;
  function turnPage() { var i = Math.floor(Math.random() * (town.length - 5)); lines = town.slice(i, i + 6); }
  function label(x) {
    var who = x.sex === 'm' ? 'Man' : x.sex === 'f' ? 'Woman' : 'Person';
    if (x.child) return (x.sex === 'f' ? 'Girl, ' : 'Boy, ') + (x.age || 'under 1');
    return (x.work && !x.head ? cap(x.work) : who) + ', ' + x.age;
  }
  function wage(x) { return x.old ? 0 : kit.year[x.means] || 0; }
  function own(x) { return x.means === 'D' && x.owns ? 0 : wage(x); }          // what he could save from: nobody with real estate is sent out as a domestic
  // the others in the house with a wage of their own. Somebody given the means of the first person listed doesn't count that one twice.
  function earners(x) {
    var skip = x.head;
    return kit.house(x.at).filter(function (o) {
      if (skip && !o.child && !o.head && o.work === x.work) { skip = false; return false; }
      return o.at !== x.at && !o.child && !o.head && (o.means === 'L' || o.means === 'T');
    });
  }
  function rate(x) { return x.means === 'L' ? "a laborer's 65 cents a day" : x.means === 'T' ? "a carpenter's $1.22 a day" : '96 cents a week and board'; }

  function census() {
    blind();
    (lastPew ? lastPew.querySelector('button') : seat && seat.dataset.price ? seat.querySelector('button') : first).click();   // the chart's own card needs a pew
    if (place1850) place1850.hidden = false;
    if (!lines) turnPage();
    if (intro) intro.hidden = met.length > 0;
    step('ft-g-start', [h(met.length ? 'Somebody Else In Town' : 'Two Records From Fredericksburg'), intro, p(met.length ? 'Try the same pew on somebody else\'s wages. Or turn the page and see who else lived in town.' : 'Choose a line. For the next few minutes, take that person\'s place.', met.length ? '' : 'ft-g-next'), book(),
      p('These six people appear in the 1850 census. The game leaves out their names.', 'ft-g-credit'),
      row(button('Turn The Page', 'ft-g-alt', function () { turnPage(); census(); }), met.length > 1 ? button('See The Congregation', 'ft-g-alt', function () { gather(); goTo(); }) : null,
        second ? button('The Second List', 'ft-g-alt', function () { listTwo(); goTo(); }) : null)], false);
  }
  // where the button next() names leads: the second list once, then the gathering at four people, and otherwise the book
  function onward() {
    lines = null;
    if (!second) listTwo(); else if (met.length >= 4 && !gathered) gather(); else census();
    goTo();
  }

  // the open census book: six lines of the list, without names, and each one can be chosen
  function book() {
    var b = make('div', 'ft-g-book'), left = make('div', 'ft-g-leaf ft-g-pen'), right = make('div', 'ft-g-leaf'), i;
    function line(tag, cls, words) { var l = make(tag, 'ft-g-line' + cls); words.forEach(function (w) { l.appendChild(make('span', '', w)); }); right.appendChild(l); return l; }
    line('div', ' ft-g-heads', ['Age', 'Sex', 'Occupation', 'Real estate']).setAttribute('aria-hidden', 'true');
    lines.forEach(function (x) {
      var work = x.work && !x.head ? cap(x.work) : '', owns = x.owns && !x.head ? x.owns.toLocaleString('en-US') : '';
      var l = line('button', met.some(function (m) { return m.x === x; }) ? ' ft-g-known' : '', [String(x.age), x.sex === 'f' ? 'F' : 'M', work, owns]);
      l.type = 'button';
      l.setAttribute('aria-label', (x.sex === 'f' ? 'Woman' : 'Man') + ', ' + x.age + ', ' + (work || 'no occupation listed') + (owns ? ', real estate $' + owns : ''));
      l.addEventListener('click', function () { half = false; resident(x, true); goTo(); });
    });
    for (i = 0; i < 7; i++) left.appendChild(make('i'));
    left.setAttribute('aria-hidden', 'true');
    b.appendChild(left); b.appendChild(right);
    for (i = 0; i < 2; i++) b.appendChild(make('span', 'ft-g-turn'));
    return b;
  }

  // the second list: shown once to every player, after the first person; nothing on it can be chosen
  function listTwo() {
    var b = make('div', 'ft-g-book ft-g-second'), left = make('div', 'ft-g-leaf'), right = make('div', 'ft-g-leaf'), n = 0;
    second = true; blind();
    kit.all.forEach(function (s) {
      var x = kit.read(s);
      if (x.means === 'E' && x.sex !== '?' && n < 112) (n++ < 56 ? left : right).appendChild(make('span', '', x.age + ' ' + x.sex.toUpperCase()));
    });
    b.setAttribute('aria-hidden', 'true'); b.appendChild(left); b.appendChild(right);
    var more = p('Eighteen years later, $200 was the price of a pew at the back of his church. ');
    more.appendChild(link('Read about Patsy Garnett', ARTICLE + '#garnett'));
    step('ft-g-bound', [h('The Second List'), p('In the first book you could choose a line and take somebody\'s place.'), p('Look down this page. You can find a person\'s age and sex. Whose name did the census taker write down?'),
      p('The name of the person who held them in slavery.', 'ft-g-next'), b,
      p('These are 112 of the 627 enslaved people aged 16 or older on the typed list for Fredericksburg.', 'ft-g-credit'),
      p('Under Virginia law an enslaved person could not own property, and a pew was property. If somebody was hired out, the pay went to the holder. Changing the price of a pew wouldn\'t have changed that.'),
      h('Patsy Garnett'), p('We know her name from another record. In 1831 Patsy Garnett paid Edward C. McGuire, the rector of St. George\'s, $200 for her freedom.'), more,
      row(button('Return To The First List', 'ft-g-alt', function () { census(); goTo(); }))], false);
  }

  function facts(x) {
    var dl = make('dl', 'ft-g-facts');
    [['Occupation', x.work && !x.head ? cap(x.work) : 'None listed'],
      ['Household', x.head ? 'That of ' + (x.work ? kit.a(x.work) : 'a property owner') + (x.home > 1 ? ', ' + x.home + ' people' : '') : x.home > 1 ? x.home + ' people' : 'One person listed'],
      x.means === 'L' || x.means === 'T' ? [x.head ? 'Household wage' : x.young ? 'Wage of the trade' : 'Wage', x.means === 'L' ? '65 cents a day' : '$1.22 a day'] : null,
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
    function suppose(s) { w.appendChild(p(s, 'ft-g-suppose')); }
    if (x.head) suppose('The means are those of the first person listed in the household. We\'ve supposed you could draw on them. The census doesn\'t say you could.');
    if (x.old) suppose('The census gives you no occupation. At ' + x.age + ', we\'ve left your earnings open.');
    else if (x.means === 'D' && !x.owns) suppose((x.work ? '' : 'The occupation column is blank. ') + 'Suppose you took a place as a domestic. At the Virginia average you\'d earn 96 cents a week and get your board.');
    if (x.young) suppose('At ' + x.age + ', would you earn as much as a grown worker in this trade? We\'ve allowed the full wage. You may have earned less.');
    var back = make('div', 'ft-g-words ft-g-back'), flip = button('What Can\'t This Page Tell Me?', 'ft-g-skip', function () {
      var over = back.hidden;
      back.hidden = !over; w.hidden = over; flip.textContent = over ? 'Turn The Card Back' : 'What Can\'t This Page Tell Me?';
      c.classList.remove('ft-g-rise', 'ft-g-flip'); void c.offsetWidth; c.classList.add('ft-g-flip');
    });
    back.hidden = true;
    add(back, [h('The Back Of The Card'), x.home > 1 ? 'Look again at the people under this roof. Which of them were related? Who paid for the groceries? Who had money put by?' : 'Only one person is listed under this roof. Who paid for the groceries? Was there any money put by?',
      'For that matter, did ' + (x.home > 1 ? 'any of them' : 'this person') + ' ever set foot in St. George\'s?', 'You won\'t find the answers in the census. We left the names off these cards, though the list has them. Anybody this house may have held in slavery is on the other list, without a name.']);
    c.appendChild(w); c.appendChild(back); c.appendChild(flip);
    return c;
  }
  // everybody listed in the house, cut out of paper and standing in a row. pick: given on the page where a pew is chosen, where
  // only those with a wage can be pressed, to help pay; otherwise anybody can be, to read his line
  function house(x, pick) {
    var all = kit.house(x.at), d = make('div', 'ft-g-house'), stand = make('div', 'ft-g-stand' + (all.length > 14 ? ' ft-g-crowd' : '')), says = p('', 'ft-g-line-of'), can = pick ? earners(x).map(function (o) { return o.at; }) : [];
    if (all.length < 2 || pick && !can.length) return null;
    says.setAttribute('aria-live', 'polite');
    function tell(o) {
      says.textContent = label(o) + '. ' + (o.child ? '' : (o.work && !o.head ? '' : 'No occupation listed. ') + (o.owns && !o.head ? 'Real estate, ' + money(o.owns) + '. ' : ''));
      if (!o.child && o.at !== x.at && town.some(function (t) { return t.at === o.at; })) says.appendChild(button('Take This Person\'s Place Instead', 'ft-g-skip', function () { resident(town.filter(function (t) { return t.at === o.at; })[0], true); goTo(); }));
    }
    function count() { says.textContent = help.length ? (help.length === 1 ? 'One person is helping you. ' + label(help[0]) + '.' : help.length + ' people are helping you.') : own(you) ? 'So far, you\'re paying your own way.' : 'So far, we have no wages to count.'; if (pick !== true) pick(); }
    all.forEach(function (o, i) {
      var me = o.at === x.at, b = button('', 'ft-g-one', function () {
        if (pick) {
          var on = help.some(function (k) { return k.at === o.at; });
          help = on ? help.filter(function (k) { return k.at !== o.at; }) : help.concat(o);
          b.setAttribute('aria-pressed', !on); count();
        } else { stand.querySelectorAll('button').forEach(function (e) { e.setAttribute('aria-pressed', e === b); }); tell(o); }
      });
      b.innerHTML = art.stand(o, o.child ? 5000 + all[0].at * 5 + i : o.at);
      b.appendChild(make('span', '', o.child && !o.age ? 'Under 1' : String(o.age)));
      b.setAttribute('aria-label', label(o) + (me ? ', the person you chose' : '')); b.setAttribute('aria-pressed', pick ? help.some(function (k) { return k.at === o.at; }) : me);
      if (pick) b.disabled = can.indexOf(o.at) < 0;
      if (me) b.classList.add('ft-g-me');
      stand.appendChild(b);
    });
    d.appendChild(h(pick ? 'Who Will Put In?' : 'Who Else Lives Here?'));
    d.appendChild(p(pick ? 'Suppose someone else under this roof offered to help. Choose a wage earner to count that person\'s pay, and choose the same one again to see how you\'d manage without it. Each one sets aside the same share of a wage. We don\'t know whether anyone here actually did.' : 'Before you leave this house, look who else the census taker found here. Choose any figure to read that person\'s line.'));
    d.appendChild(stand); d.appendChild(says);
    if (!pick && x.home > all.length) d.appendChild(p('There\'s one more entry in this household, without a clear age.', 'ft-g-credit'));
    if (pick) count(); else tell(x);
    return d;
  }
  function resident(x, turn) {
    var c = card(x), ways = make('div', 'ft-g-ways');
    if (you !== x) help = [];
    you = x; blind(); if (intro) intro.hidden = true;
    if (turn) c.classList.add('ft-g-rise');
    remember(x);
    add(ways, [h('It\'s Sunday Again. Where Will You Sit?'), row(button('Price A Pew Of My Own', 'ft-go', function () { half = false; choose(); goTo(); }), button('Go Halves With A Neighbor', 'ft-g-alt', function () { half = true; choose(); goTo(); }),
      button('Ask About A Free Seat', 'ft-g-alt', free)), button(next(), 'ft-g-skip', onward)]);
    step('ft-g-resident', [c, house(x), ways], false);
  }

  // ---------------------------------------------------------------- 3. a seat
  function choose() {
    var all = p('That leaves nothing out of those wages for the rest of the week.'), wages = own(you) > 0, others = house(you, count), parts = [make('p', 'ft-g-over', label(you)), h(half ? 'Half A Pew' : 'A Pew Of Your Own')];
    if (half) parts.push(p('Suppose a neighbor makes you an offer.'), big('"You pay half and I\'ll pay half. There\'s room enough for both of us."'), p('Even the $200 pew would cost you $100. Which one would you buy together?'),
      p('People did this at the Old North Church in Boston. We don\'t know whether St. George\'s allowed it.', 'ft-g-credit'));
    else parts.push(p('You can buy a pew at the back for $200. The one beside the rector\'s costs $460.' + (wages || others ? ' Before you decide how close you\'d like to sit, work out how much you can put by.' : '')));
    // what the wages counted now allow: the line under the shares, and the words on the button that gives the answer
    function count() {
      var some = wages || help.length > 0;
      all.hidden = !(some && part === 1);
      buy.textContent = some ? 'How Long Would It Take?' : 'Compare The Price';
    }
    if (wages || others) {
      var g = make('div', 'ft-choose'), b = PARTS.map(function (o) {
        var x = button(o[0], '', function () { part = o[1]; b.forEach(function (y) { y.setAttribute('aria-pressed', y === x); }); count(); });
        x.setAttribute('aria-pressed', o[1] === part);
        return x;
      });
      g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'How much of the wage to put by');
      g.appendChild(p(wages ? 'Reckon on ' + rate(you) + '. How much can you put by?' : 'How much of each helper\'s pay should go toward the pew?')); b.forEach(function (x) { g.appendChild(x); });
      parts.push(others, g, all);
    }
    count();
    if (sat.length) {
      var tried = sat.filter(function (td, i) { return sat.indexOf(td) === i; }), priced = tried.filter(function (td) { return td.dataset.price; }), blank = priced.length < tried.length;
      parts.push(p((tried.length === 1 ? 'Remember the pew you had to get out of? Find it outlined on the plan.' + (blank ? '' : ' It sold for ' + sum(tried[0]) + '.') :
        'The outlines mark the pews you tried this morning.' + (priced.length ? ' Look what they sold for: ' + priced.map(sum).join(', ').replace(/, ([^,]*)$/, priced.length > 2 ? ', and $1' : ' and $1') + '.' : '')) +
        (blank ? tried.length === 1 ? ' The plan gives no price for it.' : ' The plan leaves a price blank.' : '')));
    }
    parts.push(p('Choose a pew on the plan. The pulpit is at the top.', 'ft-g-next'));
    seats.forEach(function (b) { b.parentNode.classList.toggle('ft-g-was', sat.indexOf(b.parentNode) >= 0); });
    step('ft-g-choose', parts, true);
  }
  function sum(td) { return '$' + td.dataset.price; }
  function pewName(d) { return d.pew ? 'Pew No. ' + d.pew : 'The pew with no number'; }
  function partName() { return PARTS.filter(function (o) { return o[1] === part; })[0][0].toLowerCase().replace('all of it', 'all'); }

  // the time it would take, or null where no wage is known
  function saving(x, price, alone) {
    var all = own(x) + (alone ? [] : help).reduce(function (n, o) { return n + wage(o); }, 0);
    if (!all) return null;
    var years = Math.max(1, Math.round(price / (all * part) * 12)) / 12;   // whole months, so that the ages and the time agree
    return { years: years, age: Math.floor(x.age + years), done: Math.floor(1850 + 7.5 / 12 + years), left: own(x) / 52 * (1 - part) };
  }
  // whose wages are saved from: "a laborer's 65 cents a day and the wages of 2 others"
  function source() {
    var n = help.length, others = n === 1 ? 'the wage of one other person' : 'the wages of ' + n + ' others';
    return !n ? rate(you) : own(you) ? rate(you) + ' and ' + others : others;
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
    var td = pewNow(), d = chosen(), full = +d.price, price = half ? full / 2 : full;
    if (!price) return;
    var s = saving(you, price), alone = saving(you, price, true), rich = you.owns >= price, what = (half ? 'Half of ' + pewName(d).replace(/^The/, 'the') : pewName(d)) + ', ' + dollars(price);
    var e = you.owns && estate(you, price), work = Object.keys(BUYER).filter(function (k) { return BUYER[k].split('|').indexOf(d.name) >= 0; })[0], cost = dollars(price), daily = own(you) && you.means !== 'D' || help.some(function (o) { return o.means !== 'D'; });
    var parts = [p(label(you) + '. ' + (half ? 'Half of ' + pewName(d).replace(/^The/, 'the') + '. The full price is ' + dollars(full) + ', and your half is ' + cost : what) + '.', 'ft-g-over')], board = you.means !== 'D';
    lastPew = td;
    if (rich) {
      parts.push(h(e.head, 'ft-g-big'), p('The census puts a value of ' + money(you.owns) + ' on ' + (you.head ? 'the household\'s' : 'your') + ' land and buildings. The price you\'d pay for the pew comes to ' + e.short.replace('the real estate', 'that value') + '.'),
        p('Could you hand the treasurer ' + cost + ' this morning? A house could be worth every dollar the census taker put down for it, and you could still have very little in your pocket.'));
      if (s) parts.push(p('Out of ' + source() + ', putting by ' + partName() + ', it would take ' + span(s.years) + '.'));
    } else {
      parts.push(h(!s ? (you.owns ? 'More Than The Real Estate' : you.work ? 'We\'d Have To Guess' : 'A Blank In The Book') : s.age >= 100 ? 'You\'d Be At Least 100' : s.age === you.age ? span(s.years).replace(/ [a-z]/g, function (c) { return c.toUpperCase(); }) + ' Of Saving' : 'You\'d Be ' + s.age, 'ft-g-big'));
      if (you.owns) parts.push(p('Even the whole ' + money(you.owns) + ' in real estate comes to less than ' + cost + '.'));
      if (!s) parts.push(p(you.work ? 'The census tells us the trade. The wage table printed with it gives us no rate for that trade. How many weeks\' work would buy this seat? We\'d have to guess.' :
        'A blank in the occupation column leaves us with a question. What did this person live on? The census doesn\'t tell us enough to work out a saving time.'));
      else {
        parts.push(p(s.age >= 100 ? (s.age === 100 ? 'The reckoning takes you all the way to age 100.' : (own(you) ? 'You' : 'They') + ' could put away ' + partName().replace('half', 'half of').replace('all', 'all of').replace(/^(a \w+)$/, '$1 of') + ' the pay week after week and still be saving on your hundredth birthday.') :
          s.age === you.age ? 'You could put by ' + cost + ' before another year was out.' : (own(you) ? 'You start saving at ' + you.age : 'The saving starts when you\'re ' + you.age) + '. It takes ' + span(s.years) + ' to put aside ' + cost + '. Where will you sit next Sunday?'));
        if (help.length) parts.push(p(alone ? 'On your own it would take ' + span(alone.years) + '. With help, it comes to ' + span(s.years) + '.' : 'We can reckon what the others could save. We don\'t know what you could put by yourself.'));
        parts.push(table([['Your age in 1850', String(you.age)], ['Your age when it is paid for', s.age >= 100 ? '100 or more' : String(s.age)], [help.length ? 'Time, if they helped' : 'Time spent saving', span(s.years)], ['The year it is paid for', String(s.done)],
          help.length ? ['Supposed to put in', (own(you) ? help.length + 1 : help.length) + (help.length + (own(you) ? 1 : 0) === 1 ? ' person' : ' people')] : null,
          own(you) ? [help.length ? 'Left of your own wage each week' : 'Left each week', part === 1 ? 'Nothing' : cents(s.left) + (board ? '' : ', besides board')] : null, board && you.home > 1 ? ['People in the household', String(you.home)] : null, board ? ['Board for one workingman', '$1.49 a week'] : null]),
          p('We\'ve kept the 1850 wage the same throughout' + (daily ? ' and allowed 313 working days a year. Nobody loses a day\'s pay to sickness or bad weather.' : ', with no week\'s pay lost to sickness.') + (help.length ? ' The census doesn\'t say that anybody helped.' : '') + (you.young ? ' At ' + you.age + ' you may have earned less than the full wage.' : ''), 'ft-g-credit'));
      }
    }
    if (help.length) parts.push(button('Try It Without Their Help', 'ft-g-skip', function () { help = []; result(); goTo(); }));
    parts.push(p('From the sale of 1849', 'ft-g-over'), p(d.name.replace(/^Misses/, 'The Misses') + (work ? ', ' + kit.a(work) + ',' : '') + ' bought this pew for ' + dollars(full) + '.'));
    if (sat.indexOf(td) >= 0) parts.push(p('You sat here once this morning. Do you remember how long you got to stay?'));
    parts.push(worth(price), button('Look Toward The Pulpit', 'ft-g-alt ft-g-window', function () { view(td, show); goTo(); }));
    parts.push(row(button(next(), 'ft-go', onward), button(full > 200 && !rich ? 'Try A Cheaper Pew' : 'Try Another Pew', 'ft-g-alt', function () { choose(); goTo(); }),
      button('Find Another Way To Sit Here', 'ft-g-alt', function () { resident(you, false); goTo(); })));
    remember(you, what + ': ' + (rich ? e.short : s ? span(s.years) + ', at ' + partName() + ' of the wage' : you.owns ? 'more than the real estate' : 'nobody can say'),
      rich ? { td: td } : s && s.age < 100 ? { td: td, year: s.done } : { door: true });
    function show() { step('ft-g-result', parts, false); goTo(); }
    if (s && !rich && !still) years(you, s, show); else show();
  }

  // what else the price would pay for, for whoever wants to open it; the wages and the board are the census's averages (README.md)
  function worth(price) {
    var d = make('details', 'ft-g-worth'), weeks = Math.round(price / 1.49), grid = make('div', 'ft-g-weeks'), i;
    add(d, [make('summary', '', 'What Else Would ' + dollars(price) + ' Pay For?'), 'One square is a week\'s board for a workingman. At $1.49 a week, how far would the money for your seat go?']);
    for (i = 0; i < weeks; i++) { var w = make('i'); w.style.animationDelay = i * 9 + 'ms'; grid.appendChild(w); }
    grid.setAttribute('aria-hidden', 'true'); d.appendChild(grid);
    d.appendChild(p('About ' + weeks + ' weeks. Each full row is a year.'));
    d.appendChild(table([["A laborer's full wages", Math.round(price / .65) + ' workdays'], ["A carpenter's full wages", Math.round(price / 1.22) + ' workdays'], ["A domestic's full wages, besides board", Math.round(price / .96) + ' weeks']]));
    return d;
  }
  // the church as somebody in this pew might have seen it: how far back and how far to the side are the plan's, the rest is the picture
  function view(td, back) {
    var w = td.pewAt || { s: 'Left center', r: '1' }, of = Array.prototype.filter.call(plan.querySelectorAll('tr'), function (r) { return r.querySelector('td[colspan="2"]'); }).length;
    var r = w.r === 'Front' ? 0 : +w.r, out = (/^Left/.test(w.s) ? -1 : 1) * (/center/.test(w.s) ? .4 : 1), n = r - 1;
    var scene = picture('ft-g-scene ft-g-seen', art.view(r, of, out));
    scene.firstChild.style.transform = 'perspective(1000px) rotateY(' + -out * (r ? 11 : 20) + 'deg) scale(' + (r ? 1.14 : 1.24) + ')';
    step('ft-g-from', [scene, h('The View From ' + (td.dataset.pew ? pewName(td.dataset) : 'The Pew With No Number')),
      p((r === 0 ? 'You\'ve come about as close to the preacher as you can get. From here you see him in profile.' : n === 0 ? 'Look straight ahead. There isn\'t a single pew between you and the preacher.' : n === 1 ? 'There\'s just one row in front of you.' :
        r > of * .7 ? 'Count the rows between you and the pulpit. There are ' + n + '. Now imagine them full.' : 'You have ' + n + ' rows ahead of you.') + (n > 0 && /side/.test(w.s) ? ' You have to turn a little to face the pulpit.' : '')),
      p('The plan tells us where your pew stood. The picture gives you an idea of the view.', 'ft-g-credit'),
      row(button('Back To The Price', 'ft-go', function () { back(); }), button('Try Another Pew', 'ft-g-alt', function () { choose(); goTo(); }))], false);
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
    step('ft-g-passing', [h('Sunday Comes Every Week'), p((!own(x) ? help.length > 1 ? 'Each of them puts aside ' : 'Your helper puts aside ' : help.length ? 'Each of you puts aside ' : 'You put aside ') + partName() + ' of ' + (help.length ? 'a wage' : 'the pay') + ' each week.'), box, age, news, button('See The Result', 'ft-g-skip', function () { clearInterval(clock); clearTimeout(clock); done(); })], false);
    tick(); clock = setInterval(tick, 60); goTo();
  }

  function free() {
    remember(you, 'Asked about a free seat', { free: true });
    var fowler = add(make('details', 'ft-g-worth'), [make('summary', '', 'Where Were Free Seats Usually Put?'), 'John Coke Fowler, an English lawyer, wrote about the practice in general in 1844. He said that free seats were "generally in the worst situation in the church," and that to mark a seat free was "in effect a badge of poverty."']);
    step('ft-g-result', [p(label(you) + '.', 'ft-g-over'), h('Does A Stranger Have To Come From Out Of Town?', 'ft-g-big'),
      p('Suppose you\'ve lived in Fredericksburg all your life. You\'ve never been inside St. George\'s. This morning you come in and ask for a free seat.'), p('Would they count you as a stranger?', 'ft-g-next'),
      p('About a fifth of the pews were left free for "strangers." We haven\'t found the answer for somebody who lived in town.'), fowler,
      row(button(next(), 'ft-go', onward), button('Try Another Way', 'ft-g-alt', function () { resident(you, false); goTo(); }))], false);
    goTo();
  }
  function next() { return !second ? 'Turn To The Second List' : met.length >= 4 && !gathered ? 'See The Congregation' : 'Choose Somebody Else'; }   // where onward() leads

  // ---------------------------------------------------------------- the people met, newest first; each card opens again
  function remember(x, what, place) {
    var m = met.filter(function (o) { return o.x === x; })[0];
    if (!m) met.unshift(m = { x: x, what: '' });
    if (what) { m.what = what; m.place = place; }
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

  // ---------------------------------------------------------------- the congregation: everybody met, where the choices put them
  function gather() {
    gathered = true;
    blind('met'); if (intro) intro.hidden = true;
    var waiting = met.some(function (o) { return !o.place || !o.place.td; });
    step('ft-g-sit', [h('Where Everybody Ended Up'), p(waiting ? 'Look first at the pews. Then look at the people still waiting for a seat.' : 'Where did the people you chose end up sitting?'),
      p('Choose a face to go back to that person. A year beside a face tells you when the savings would have covered the price. A number shows how many people tried the same pew.'),
      p('You made these arrangements. The census doesn\'t tell us where any of these people worshiped.', 'ft-g-credit'),
      row(button('Take The Usher\'s Place', 'ft-go', function () { duty(); goTo(); }), button('Meet Somebody Else', 'ft-g-alt', function () { lines = null; census(); goTo(); }))], true);
    function face(o, words) {
      var b = button('', 'ft-g-at', function (e) { e.stopPropagation(); resident(o.x, false); goTo(); });
      b.appendChild(picture('', art.portrait(o.x))); if (words) b.appendChild(make('span', '', words));
      b.setAttribute('aria-label', label(o.x) + ', ' + (o.what || 'no seat chosen'));
      return b;
    }
    says.textContent = ''; says.removeAttribute('aria-live');
    [['Asked About A Free Seat', function (o) { return o.place && o.place.free; }], ['No Seat Shown', function (o) { return !o.place || o.place.door; }]].forEach(function (g) {
      var who = met.filter(g[1]), d = make('div', 'ft-g-group');
      says.appendChild(make('p', 'ft-g-groupname', g[0]));
      who.forEach(function (o) { d.appendChild(face(o, '')); });
      says.appendChild(who.length ? d : p('Nobody'));
    });
    // one face to a pew; where several people chose the same one, their number, which opens a list of them
    var pews = [];
    met.forEach(function (o) {
      var td = o.place && o.place.td, q = td && pews.filter(function (q) { return q.td === td; })[0];
      if (q) q.who.push(o); else if (td) pews.push({ td: td, who: [o] });
    });
    pews.forEach(function (q) {
      var one = q.who[0], b = face(one, q.who.length > 1 ? '\u00d7 ' + q.who.length : one.place.year ? String(one.place.year) : '');
      if (q.who.length > 1) {
        b = b.cloneNode(true); b.setAttribute('aria-label', q.who.length + ' people chose ' + pewName(q.td.dataset).replace(/^The/, 'the')); b.setAttribute('aria-expanded', 'false');
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          var old = says.querySelector('.ft-g-shared'), d = make('div', 'ft-g-shared'), l = make('div', 'ft-g-group');
          if (old) old.remove();
          plan.querySelectorAll('[aria-expanded]').forEach(function (x) { x.setAttribute('aria-expanded', x === b); });
          d.appendChild(p(pewName(q.td.dataset), 'ft-g-groupname'));
          q.who.forEach(function (o) { l.appendChild(face(o, label(o.x) + (o.place.year ? ', ' + o.place.year : ''))); });
          d.appendChild(l); says.insertBefore(d, says.firstChild); l.firstChild.focus({ preventScroll: true }); d.scrollIntoView({ block: 'nearest' });
        });
      }
      q.td.appendChild(b);
    });
  }

  // ---------------------------------------------------------------- 4. the usher's place (a first version)
  // Made up from beginning to end, in no particular church, and the page says so. The empty pew with an owner is Benedict's
  // complaint of 1813 (in the article). There is no score and no right answer given: James 2:1-4 follows every ending.
  function elsewhere() { blind(); if (intro) intro.hidden = true; if (place1850) place1850.hidden = true; }   // no longer Fredericksburg, 1850
  function duty() {
    elsewhere();
    step('ft-g-church', [picture('ft-g-scene', art.scene('church', art.person('usher', 'ps-guest'))), h('You\'re The Usher This Morning'),
      p('You know the people who sit in nearly every pew. You know which family needs a whole pew, which couple likes to sit up front and who\'ll come in just as you\'re closing the doors.'),
      p('There are two free benches by the entrance. You have a place of your own at the back, where you can slip in after you\'ve seen everybody seated.'),
      p('You\'re just about to open the doors. Where will you put a visitor if those benches fill up?'),
      p('This part of the story takes place in an imaginary church.', 'ft-g-credit'), row(button('Open The Doors', 'ft-go', function () { doors(); goTo(); }))], false);
  }
  function doors() {
    blind('duty');
    step('ft-g-sit', [], true);
    var rows = Array.prototype.filter.call(plan.querySelectorAll('tr'), function (r) { return r.querySelector('td[colspan="2"]'); });
    function at(r, c) { return rows[r].querySelectorAll('td[colspan="2"]')[c]; }
    var last = rows.length - 1, empty = at(1, 1), family = at(1, 2), own = at(last, 1), tried = false;
    var man = figure('visitor'), you = figure('usher', ' ft-g-you'), owner = figure('gentleman'), wife = figure('woman');
    var full = Array.prototype.slice.call(plan.querySelectorAll('td[data-name], td.p0')).filter(function (td) { return td !== empty && td !== own; });
    [you, man, owner, wife].forEach(function (f) { plan.appendChild(f); });
    [man, owner, wife].forEach(function (f) { f.style.opacity = 0; });
    empty.classList.add('ft-g-empty'); own.classList.add('ft-g-own', 'ft-g-yours');
    var e = spot(empty), b = spot(own);
    place(you, e.aisle + 15, e.door - 30); [man, wife].forEach(function (f) { place(f, e.aisle - 9, e.door); }); place(owner, e.aisle + 9, e.door);

    function tell(parts, choices) {
      told(parts);
      if (choices) { var d = make('div', 'ft-g-pick'); choices.forEach(function (c) { d.appendChild(c); }); says.appendChild(d); }
    }
    function pick(text, act) { return button(text, 'ft-g-alt', act); }
    function over(how) { ended = how; return [button('When The Service Is Over', 'ft-go', function () { james(); goTo(); })]; }
    function stand(f, x, y) { place(f, x, y); }
    // whatever was decided, the owner comes to his pew; then is what he finds
    function arrive(then) {
      soon(2200, function () {
        owner.style.opacity = wife.style.opacity = 1;
        soon(300, function () { stand(wife, e.aisle - 9, e.seat + 34); stand(owner, e.aisle + 9, e.seat + 34); then(); });
      });
    }

    function ask() {
      return [pick('Show Him To The Empty Pew', seatHim), tried ? null : pick('Ask A Family To Make Room', function () {
        tried = true; family.classList.add('ft-g-own');
        tell(['The father leans forward and looks down the row of children. There are five of them. The youngest is already sitting as close to his mother as he can get.', big('The father shakes his head.'), 'The stranger is still waiting for you.'], ask()); look(family);
      }), pick('Give Him My Seat', give), pick('Ask Him To Stand By The Door', function () {
        family.classList.remove('ft-g-own');
        stand(man, e.aisle - 15, e.door);
        tell([big('He steps aside so the next two people can come in.')]); look(own);
        arrive(function () {
          soon(600, sitOwner); tell(['They\'re the very people you\'ve been waiting for. The owner and his wife take their places near the front. There\'s room beside them for a third person.', big('The stranger is standing by the door.')], over('stood')); look(empty);
        });
      })].filter(Boolean);
    }
    function seatHim() {
      family.classList.remove('ft-g-own');
      stand(man, e.aisle, e.seat); stand(you, e.aisle + 15, e.seat + 40);
      tell([big('"Thank you," he says, and sits down.')]); look(empty);
      soon(600, function () { stand(man, e.x, e.seat); });
      arrive(function () {
        stand(you, e.aisle + 15, e.seat - 20);
        tell([big('"That\'s my pew."'), 'The owner and his wife are standing in the aisle. The stranger looks up at you. You\'re the one who told him to sit there.', p('What will you say?', 'ft-g-next')], [
          pick('"Please Get Up."', function () {
            stand(man, e.aisle - 15, e.door); sitOwner();
            tell([big('He takes his hat and walks back down the aisle.'), 'A few minutes ago he asked you where to sit. You\'ve sent him back to the very spot where he asked you.'], over('sent')); look(own);
          }),
          pick('"Would You Share It Today?"', function () {
            stand(man, e.x - 20, e.seat); sitOwner();
            tell(['The owner steps in beside his wife. The stranger moves down a little to give them room.', big('All three sit down.')], over('shared'));
          }),
          pick('"He May Have My Seat."', function () { sitOwner(); give(true); })]); look(empty);
      });
    }
    function sitOwner() { stand(owner, e.x + 14, e.seat); stand(wife, e.x - 2, e.seat); stand(you, e.aisle, e.door - 60); }
    // his own seat is gone, and the same question comes in at the door again
    function another() {
      var she = figure('lady'); she.style.opacity = 0; plan.appendChild(she); place(she, e.aisle + 9, e.door);
      she.style.opacity = 1; stand(you, e.aisle - 6, e.door - 34);
      tell([big('"Excuse me. Where may I sit?"'), 'A woman has come in alone. You glance back at your own seat. You\'ve already given it away.'], [
        pick('Ask The Owner To Make Room', function () {
          stand(she, e.aisle + 9, e.seat); stand(you, e.aisle - 9, e.seat + 16);
          soon(900, function () { stand(she, e.x - 18, e.seat); }); soon(1700, function () { stand(you, e.aisle, e.door - 60); });
          tell(['You walk her up the aisle. The owner moves over, and she sits down beside him and his wife.', big('You go back to the door.')], over('found')); look(empty);
        }),
        pick('Ask Her To Stand By The Door', function () {
          stand(she, e.aisle + 15, e.door);
          tell([big('She stands beside you until the last prayer.')], over('both'));
        })]);
      look(own);
    }
    function give(here) {
      family.classList.remove('ft-g-own');
      own.classList.remove('ft-g-yours');
      stand(man, b.x, b.seat); stand(you, e.aisle, e.door - 60);
      function end(parts) { tell(parts.concat('You stay on your feet.')); look(own); soon(3200, another); }
      if (here === true) { end([big('He takes your place at the back.')]); return; }
      tell([big('He takes your place at the back.')]); look(own);
      arrive(function () { soon(600, sitOwner); end([big('The couple comes in and takes the empty pew.')]); });
    }

    tell([big('The bell is ringing.'), 'Both free benches fill up.']);
    full.forEach(function (td, i) { soon(150 + (i * 37 % full.length) * 26, function () { td.classList.add('ft-g-full'); }); });
    soon(3200, function () {
      man.style.opacity = 1;
      tell([big('"Good morning. Where may I sit?"'), 'A man stands just inside the door, his clothes dusty from the road. He\'s looking past you at a perfectly empty pew near the front.', 'You know the couple who paid for it. They\'re usually here by now.'], ask());
    });
  }
  function james() {
    var q = make('blockquote', 'ft-big ft-end');
    q.appendChild(p('\u201cMy brothers, show no partiality as you hold the faith in our Lord Jesus Christ, the Lord of glory. For if a man wearing a gold ring and fine clothing comes into your assembly, and a poor man in shabby clothing also comes in, and if you pay attention to the one who wears the fine clothing and say, \u2018You sit here in a good place,\u2019 while you say to the poor man, \u2018You stand over there,\u2019 or, \u2018Sit down at my feet,\u2019 have you not then made distinctions among yourselves and become judges with evil thoughts?\u201d'));
    q.appendChild(p('James 2:1-4 (ESV)', 'ft-cite'));
    var pick = says.querySelector('.ft-g-pick'); if (pick) pick.remove();
    var question = { sent: 'Which of the two men had to stand?', stood: 'Where was there room for him?', shared: 'Who had the good seat when all three sat down?', found: 'How many people had to make room this morning?', both: 'You were willing to stand. What did you ask her to do?' }[ended];
    step('ft-g-sit', [question ? p(question, 'ft-g-big') : null, q, row(button('Visit One More Church', 'ft-go', function () { cincinnati(); goTo(); }), button('Try The Morning Again', 'ft-g-alt', function () { doors(); goTo(); }))], true);
  }

  // ---------------------------------------------------------------- 5. Cincinnati, 1872: they come in and sit down, and there is nothing to press
  function cincinnati() {
    elsewhere();
    var who = met.slice(0, 6).map(function (o) { return o.x.sex === 'f' ? 'woman' : o.x.owns >= 2500 ? 'gentleman' : 'plain'; });
    ['gentleman', 'plain', 'lady', 'child', 'woman', 'gentleman', 'plain', 'child'].forEach(function (k) { if (who.length < 8) who.push(k); });
    who.push('visitor'); art.load(who.filter(function (k, i) { return who.indexOf(k) === i; }));
    var hall = art.church({ free: true, who: who }), scene = picture('ft-g-scene ft-g-hall', hall.svg), after = make('div', 'ft-g-after2');
    after.append(h('"The pews are doorless and open. The seats are free and strangers always welcome."', 'ft-g-big'), p('The American Christian Review, February 20, 1872, page 61', 'ft-g-over'),
      p('This congregation of the Restoration Movement spent about $140,000 on its new building.'));
    var l = link('Read Pay-Per-Pew', ARTICLE); l.className = 'ft-g-alt';
    after.append(row(l, button('Begin Again', 'ft-g-alt', function () { location.hash = ''; location.reload(); })),
      p('The announcement is genuine. ' + (opened ? 'We\'ve pictured a visitor you\'ll recognize.' : 'The man in the broad-brimmed hat is the game\'s.') + ' We don\'t know who attended that morning or what the room looked like.', 'ft-g-credit'));
    step('ft-g-open', [scene, h('Cincinnati, Ohio, February 1872'), p('Central Christian Church has opened its new building. ' + (still || !scene.animate ? 'Look for the man in the broad-brimmed hat.' : 'Watch the last man come in.')), after], false);
    if (still || !scene.animate) { all(scene, '.ps-in', 'on'); return; }
    after.style.opacity = 0; after.inert = true;
    who.slice(0, 8).forEach(function (k, i) { enter(scene, hall.seats[i], i, k, { at: 600 + i * 620, side: hall.seats[i].x < 480 ? -1 : 1 }); });
    // the man in the hat: he stops at the door as he did in the first church, goes toward the front and sits down. Then nothing happens.
    var last = 600 + 8 * 620 + 1900;
    enter(scene, hall.seats[8], 8, 'visitor', { at: last, side: hall.seats[8].x < 480 ? -1 : 1, pause: 1500, walk: 3200 });
    soon(last + 1500 + 3200 + 900 + 3600, function () { after.style.opacity = 1; after.inert = false; });
  }

  ({ '#census': census, '#usher': duty, '#cincinnati': cincinnati }[location.hash] || church)();
})();
