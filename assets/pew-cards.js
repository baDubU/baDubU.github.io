// The pictures of the game Could You Afford A Pew? (pew-game.js): the character cards' cut-paper portraits and tools, the
// three scenes (the church, the door outside, and an open church with free seats) and the small figures on the chart. All are drawn here and are nobody's
// likeness and no real building. A tool, a hat or a trade's picture goes only to a person whose own work the census lists.
// Finished art can take the place of any of them: put the file in tools/demo_assets/pew-art/ and name it in ART below
// (the names and sizes are in planning/chatGPT_designs/Pew-Game-2026-12-31/ART-BRIEF.md). page_shell.py adds this file.
// The churches and the people in them are finished art (ChatGPT, 2027-01-01), in tools/demo_assets/pew-art/, made smaller from its packages by
// planning/research/pay-per-pew/make_art.py. The scenery is in layers of one size: a back (with the Lord's table) and seven rows of pews for each interior,
// and the door with the block of wood lying beside it. With LAYERS off the churches are drawn in code instead, on the same lines. The people are in SPRITES.
(function () {
  var LAYERS = true;
  function file(name) { return '/assets/pew-art/' + name + '.webp'; }
  var ART = {};   // such as { 'church': '/assets/pew-art/church.webp', 'card-saw-m': '/assets/pew-art/card-saw-m.webp' }

  // profiles facing right, 120 by 140; each is one black shape, with a few lines cut out of it in paper color
  var MAN = 'M40 99C38 91 34 84 31 75C25 58 27 38 42 29C55 21 74 23 81 36C83 40 83 45 84 50L84 54C86 59 91 64 92 67C92 69 89 70 87 70C87 72 89 74 88 76L86 78C88 79 88 82 87 83L85 86C87 90 86 94 82 95C77 97 71 95 67 93C66 97 66 101 67 105C78 109 91 114 97 124C100 129 101 135 101 140H13C13 127 18 115 31 109C36 107 40 105 40 99Z';
  var WOMAN = 'M47 99C46 93 44 88 41 84C34 85 25 81 23 73C21 64 27 57 34 57C32 42 39 29 54 26C68 23 80 31 82 43C83 47 82 50 83 54C85 58 89 62 90 65C90 67 87 68 85 68C86 70 87 72 87 74L84 76C86 77 86 79 85 81C84 82 83 82 83 84C84 88 82 91 78 92C74 93 70 91 67 89C65 94 65 99 67 104C77 109 88 113 94 123C97 128 98 134 98 140H20C20 128 24 117 36 111C42 108 47 105 47 99Z';
  var CUTS = {
    man: '<path d="M68 98L79 108L66 117L55 104Z" fill="#f8edd3"/><path d="M55 104L66 117L74 140M66 117L62 140" />',
    woman: '<path d="M44 106C52 114 62 116 74 108C78 112 76 118 68 120C56 123 44 118 40 110Z" fill="#f8edd3"/><path d="M58 27C49 34 45 46 48 60C50 68 55 72 60 70"/>' };
  var WHISKERS = 'M58 66C60 76 62 86 68 92C74 97 81 98 84 94L86 88C80 90 75 87 71 82C67 77 66 70 65 62Z';
  var BEARD = 'M58 62C58 80 62 98 76 107C84 110 88 101 86 90L85 85C79 87 74 84 71 78C69 73 67 67 66 60Z';
  var HATS = {
    top: 'M28 42C26 40 30 37 35 36C33 24 31 12 32 4C46 -1 68 -1 82 4C82 14 80 24 80 33C88 34 95 36 96 39C86 42 78 42 66 42C52 43 38 44 28 42Z',
    slouch: 'M14 46C22 41 30 39 34 37C33 26 38 16 48 15C54 14 57 18 62 17C72 15 80 23 81 35C90 37 99 41 104 46C96 50 88 46 78 45C62 43 44 44 32 48C25 50 18 50 14 46Z',
    sailor: 'M26 38C27 30 34 23 44 21C58 18 74 21 82 30C85 33 86 37 85 40C68 36 44 37 27 43C25 42 25 40 26 38ZM29 42C24 48 20 56 12 60C14 64 18 65 22 63C28 58 32 50 33 44Z',
    cap: 'M20 78C18 58 22 32 44 22C62 15 80 24 84 38C78 36 76 40 72 38C70 44 64 42 62 47C57 46 56 52 52 54C54 60 48 62 50 68C45 70 47 76 42 78C36 86 24 88 20 78Z' };

  // the tools, 48 by 48
  var TOOLS = {
    saw: 'M4 30L34 12L44 18L40 27L31 27L10 36ZM35 17A3 3 0 1 0 41 20A3 3 0 1 0 35 17ZM9 37l2 3 2-4 2 3 2-4 2 3 2-4 2 3 2-4 2 3 2-4 2 2V27Z',
    shears: 'M8 4C14 12 22 20 27 25L40 4C41 14 36 24 31 30C37 29 43 33 42 39C41 45 32 46 29 40C27 36 28 33 27 31L24 28L21 31C20 33 21 36 19 40C16 46 7 45 6 39C5 33 11 29 17 30C12 24 7 14 8 4ZM12 35A3 3 0 1 0 12 41A3 3 0 1 0 12 35ZM36 35A3 3 0 1 0 36 41A3 3 0 1 0 36 35Z',
    boot: 'M14 4H29L28 24C34 28 42 29 43 35V40H26L24 37L19 40H13C15 32 15 24 14 4ZM12 42H44V45H12Z',
    wheel: 'M24 3A21 21 0 1 0 24 45A21 21 0 1 0 24 3ZM24 7A17 17 0 1 1 24 41A17 17 0 1 1 24 7ZM22.700 8h2.600v11.500h-2.600zM22.700 28.500h2.600V40h-2.600zM8 22.700h11.500v2.600H8zM28.500 22.700H40v2.600H28.500zM12 13.800l1.800-1.800 8.200 8.200-1.800 1.800zM26 27.800l1.800-1.800 8.200 8.200-1.800 1.800zM34.200 12l1.800 1.800-8.200 8.200-1.800-1.800zM20.200 26l1.800 1.800-8.200 8.200-1.800-1.800zM24 18.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 1 0 0-11z',
    brush: 'M21 3H27L28 20H36V27H12V20H20ZM12 29H36L34 45L30 41L27 45L23 41L19 45L15 41Z',
    anvil: 'M3 14H13V12H45V19C38 19 33 21 31 26C30 30 33 33 38 35V40H11V35C17 33 20 30 18 25C12 25 5 21 3 14Z',
    shoe: 'M10 5H17L16 9C12 16 11 24 14 31C18 38 30 38 34 31C37 24 36 16 32 9L31 5H38C45 16 46 28 40 36C32 46 16 46 8 36C2 28 3 16 10 5Z',
    trowel: 'M4 44L9 22L22 9L27 21L39 26L26 39ZM29 19L34 14L32 11L42 2L46 6L37 16L34 14Z',
    book: 'M23 11C17 6 9 6 3 8V39C9 37 17 37 23 42ZM25 11C31 6 39 6 45 8V39C39 37 31 37 25 42Z',
    barrel: 'M13 4H35L37 11H11ZM10.500 13H37.500C39 20 39 28 37.500 35H10.500C9 28 9 20 10.500 13ZM11 37H37L35 44H13Z',
    hat: 'M13 6C20 4 28 4 35 6L33 28C28 30 20 30 15 28ZM14.800 30C20 32.500 28 32.500 33.200 30L33.500 34C40 34 45 35 46 37C38 43 10 43 2 37C3 35 8 34 14.500 34Z',
    watch: 'M20 2H28V5H20ZM22 6H26V9A18 18 0 1 1 22 9ZM24 13A14 14 0 1 0 24 41A14 14 0 1 0 24 13ZM22.700 17H25.300V26L32 30L30.700 32.300L22.700 27.500Z',
    loaf: 'M6 22C4 13 12 9 24 9C36 9 44 13 42 22C41 25 40 25 40 27V39H8V27C8 25 7 25 6 22ZM15 15L13 22H16L18 15ZM24 15L22 22H25L27 15ZM33 15L31 22H34L36 15Z',
    anchor: 'M24 2A6 6 0 0 1 26.500 13.400V17H34V21H26.500V39C33 38 37 34 38 30L34 31L41 23L45 33L41.500 31.500C39 40 32 45 24 46C16 45 9 40 6.500 31.500L3 33L7 23L14 31L10 30C11 34 15 38 21.500 39V21H14V17H21.500V13.400A6 6 0 0 1 24 2ZM24 5.500A2.500 2.500 0 1 0 24 10.500A2.500 2.500 0 1 0 24 5.500Z',
    shovel: 'M32 2L46 16L42 19L38.500 15.500L27 27L31 31C29 39 20 45 4 44C3 28 9 19 17 17L21 21L32.500 9.500L29 6Z',
    scales: 'M22.500 3H25.500V8L41 10V12.500L46 27H45C44 33 34 33 33 27H32L37.500 12L25.500 10.800V39H33V43H15V39H22.500V10.800L10.500 12L16 27H15C14 33 4 33 3 27H2L7 12.500V10L22.500 8ZM9 15L5 27H13ZM39 15L35 27H43Z',
    mortar: 'M35 2L40 5L30 18H44V22H41C41 31 37 36 31 38V41H35V45H13V41H17V38C11 36 7 31 7 22H4V18H24Z',
    quill: 'M44 3C30 4 17 13 12 28L5 44L8 45L14 32C25 32 32 27 35 20L30 19L38 15C41 11 43 7 44 3Z',
    tankard: 'M8 8H32V14H38C44 14 45 20 44 26C43 32 38 35 32 36V42H8ZM32 18V32C37 31 39 29 40 25C41 20 40 18 37 18ZM13 14V36H16V14ZM20 14V36H23V14Z',
    key: 'M15 3A12 12 0 0 1 22.500 24.300L36 37.800L39 34.800L42 37.800L39 40.800L41 42.800L37.500 46L18.800 27.300A12 12 0 1 1 15 3ZM14 9A6 6 0 1 0 14 21A6 6 0 1 0 14 9Z' };
  var WHOSE = { saw: 'carpenter|cabinet|chair|carver|turner|sawyer|contractor', shears: 'tailor|clothier|trimmer|milliner|mantua|upholsterer|barber', boot: 'boot|shoemaker',
    wheel: 'coach maker|carriage|wheelwright|drayman|cartman', brush: 'paint|varnish|whitewash', anvil: 'smith|tinner|machinist|foundry', shoe: 'saddle|harness|livery|horse',
    trowel: 'bricklayer|stone', book: 'printer|bookseller|editor|teacher|clergy', barrel: 'cooper|flour', hat: 'hatter', watch: 'jeweler|watch|silversmith', loaf: 'baker|confectioner',
    anchor: 'sailor|seaman|boat|navy', shovel: 'laborer|miner', scales: 'merchant|trader|store', mortar: 'physician|druggist', quill: 'clerk|lawyer|judge|assessor|post|bank|surveyor|sergeant',
    tankard: 'tavern|public house' };
  function tool(x) {
    if (x.means === 'E' || x.head) return '';
    if (/silversmith|gunsmith/.test(x.work)) return x.work === 'silversmith' ? 'watch' : 'anvil';
    for (var k in WHOSE) if (x.work && new RegExp(WHOSE[k]).test(x.work)) return k;
    return x.owns ? 'key' : '';
  }
  function svg(box, cls, inside) { return '<svg viewBox="' + box + '" class="' + cls + '" aria-hidden="true" focusable="false">' + inside + '</svg>'; }

  // the head and shoulders, with the hat, beard or cap; bare: without the hat
  function bust(x, age, bare) {
    var man = x.sex !== 'f', hat = '', more = '';
    if (man && x.means !== 'E' && !x.head) hat = /sailor|seaman|boat/.test(x.work) ? HATS.sailor : x.means === 'L' ? HATS.slouch : /merchant$|physician|lawyer|judge|bank|mayor/.test(x.work) ? HATS.top : '';
    if (!man && age >= 45) hat = HATS.cap;
    if (man && age >= 50) more = BEARD; else if (man && age >= 30) more = WHISKERS;
    if (bare && man) hat = '';
    return '<path d="' + (man ? MAN : WOMAN) + '"/>' + (more ? '<path d="' + more + '"/>' : '') + (hat ? '<path d="' + hat + '"/>' : '');
  }
  // age: the person's age at some later year, for the passing years
  function portrait(x, age) {
    if (x.sex === '?') return svg('0 0 120 140', 'pc-cut', '<ellipse cx="60" cy="70" rx="57" ry="67" class="pc-oval"/>');
    var id = 'pc' + Math.random().toString(36).slice(2, 8);
    return svg('0 0 120 140', 'pc-cut', '<clipPath id="' + id + '"><ellipse cx="60" cy="70" rx="55" ry="65"/></clipPath><ellipse cx="60" cy="70" rx="57" ry="67" class="pc-oval"/><g clip-path="url(#' + id + ')"><g transform="translate(6 9) scale(.93)">' +
      '<g fill="#1d1712">' + bust(x, age || x.age) + '</g><g fill="none" stroke="#f8edd3" stroke-width="1.600" stroke-linecap="round">' + (x.sex !== 'f' ? CUTS.man : CUTS.woman) + '</g></g></g>');
  }
  // somebody standing, 80 by 160, feet on the line: build, coat, arms, hair, hat and bearing differ from person to person, and are
  // always the same for the same one (n is his place in the list). Only age, sex and a listed trade mean anything.
  function stand(x, n) {
    function pick(salt, of) { return Math.floor(Math.abs(Math.sin((n + 1) * 12.9898 + salt * 78.233) * 43758.5453) % 1 * of); }
    var ink = '#1d1712', age = x.age, man = x.sex !== 'f', g = '', cut = '', face = pick(1, 2) ? 1 : -1, tall, b, w, v;
    function line(d, wide) { return '<path d="' + d + '" fill="none" stroke="' + ink + '" stroke-width="' + wide + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
    if (x.child && age < 1) return svg('0 0 80 160', 'pc-stand', '<g fill="' + ink + '"><path d="M14 126C14 114 30 112 34 124L66 128C70 128 70 134 68 138L64 148H18Z"/><path d="M12 150C26 158 56 158 70 150L68 146C54 152 28 152 14 146Z"/></g><path d="M20 132L62 136M24 140L60 142" fill="none" stroke="#f8edd3" stroke-width="1.300"/><circle cx="25" cy="124" r="5" fill="#f8edd3"/><circle cx="25.500" cy="124" r="3.600" fill="' + ink + '"/>');
    if (x.child) {
      tall = .36 + .5 * Math.pow(age / 15, .85); b = 1 + (15 - age) * .012;
      var girl = !man, frock = girl || age < 5, hem = frock ? (girl && age > 11 ? 142 : 124) : 96, r = 9.6 + (15 - age) * .6;
      g += line('M34 ' + (hem - 4) + 'L33 151H28M46 ' + (hem - 4) + 'L47 151H52', 7);
      g += frock ? '<path d="M35 42H45C52 44 52 52 50 74L' + (57 + pick(2, 4)) + ' ' + hem + 'H' + (23 - pick(3, 4)) + 'L30 74C28 52 28 44 35 42Z"/>' : '<path d="M34 42H46C54 44 55 52 53 ' + hem + 'H41L40 92L39 ' + hem + 'H27C25 52 26 44 34 42Z"/><path d="M29 90H51L49 130H42L40 100L38 130H31Z"/>';
      g += [line('M31 48L24 66L26 86M49 48L56 66L54 86', 5.5), line('M31 48L20 62L31 74M49 48L56 66L54 86', 5.5), line('M31 48L24 66L26 86M49 48L60 60L66 48', 5.5)][pick(4, 3)];
      g += '<path d="M36 34H44V46H36Z"/><circle cx="40" cy="' + (40 - r) + '" r="' + r + '"/><path d="M' + (40 + face * (r - 1)) + ' ' + (38 - r) + 'l' + face * 4 + ' 4l' + -face * 4 + ' 2Z"/>';
      if (girl) g += [line('M' + (40 - face * r * .8) + ' ' + (42 - r) + 'l' + -face * 5 + ' 14l' + face * 2 + ' 9', 4), '<path d="M' + (40 - r - 3) + ' ' + (40 - r) + 'C' + (40 - r - 3) + ' ' + (34 - 2 * r) + ' ' + (43 + r) + ' ' + (34 - 2 * r) + ' ' + (43 + r) + ' ' + (40 - r) + 'L' + (41 + r) + ' 46H' + (39 - r) + 'Z"/>', '<circle cx="' + (40 - face * r) + '" cy="' + (36 - r) + '" r="' + r * .45 + '"/>'][pick(5, 3)];
      else if (age > 4 && pick(5, 3) === 0) g += '<path d="M' + (40 - r - 5) + ' ' + (36 - r) + 'H' + (45 + r) + 'L' + (40 + r * .8) + ' ' + (32 - r) + 'C' + (40 + r * .7) + ' ' + (36 - 2.5 * r) + ' ' + (40 - r * .7) + ' ' + (36 - 2.5 * r) + ' ' + (40 - r * .8) + ' ' + (32 - r) + 'Z"/>';
      cut = frock ? 'M31 74H49' + (girl && pick(6, 2) ? 'M34 78L31 ' + (hem - 6) + 'H49L46 78' : '') : 'M40 48V88M30 90H50';
    } else {
      tall = (man ? .97 : .9) + (pick(2, 9) - 4) * .012 - (age > 64 ? .04 : 0) - (age < 19 ? .03 : 0);
      b = .86 + pick(3, 5) * .085 + (age > 40 ? .07 : 0);
      if (man) {
        w = 13 * b; v = 9.5 * b;
        var coat = x.owns || x.means === 'N' ? (pick(4, 3) ? 1 : 0) : x.means === 'L' ? [0, 2][pick(4, 2)] : pick(4, 3), end = coat === 1 ? 110 + pick(5, 12) : coat === 2 ? 84 : 92, arm = pick(6, 5), apart = pick(7, 3) * 1.5;
        var L = 40 - w, R = 40 + w, ease = [0, 2, -2][pick(8, 3)];
        g += '<path d="M' + (40 - v) + ' 84H' + (40 + v) + 'L' + (48 + apart + ease) + ' 150L' + (54 + apart + ease) + ' 153V156H' + (42 + apart + ease) + 'L40 100L' + (38 - apart + ease) + ' 156H' + (26 - apart + ease) + 'V153L' + (32 - apart + ease) + ' 150Z"/>';
        g += '<path d="M36 28H44L' + (R - 3) + ' 33Q' + R + ' 34 ' + R + ' 41L' + (40 + v) + ' 66L' + (40 + v + (coat === 1 ? 5 : 1)) + ' ' + end + 'H' + (40 - v - (coat === 1 ? 5 : 1)) + 'L' + (40 - v) + ' 66L' + L + ' 41Q' + L + ' 34 ' + (L + 3) + ' 33Z"/>';
        var lim = coat === 2 ? 4.6 : 6.4, left = 'M' + (L + 3) + ' 38L' + (L - 2) + ' 62L' + (L - 1) + ' 86', right = 'M' + (R - 3) + ' 38L' + (R + 2) + ' 62L' + (R + 1) + ' 86';
        g += line([left + right, left + 'M' + (R - 3) + ' 38L' + (R + 10) + ' 58L' + (40 + v) + ' 74', 'M' + (L + 3) + ' 38L' + (L - 7) + ' 58L38 58' + right, 'M' + (L + 3) + ' 38L' + (L - 7) + ' 60L' + (L + 4) + ' 46M' + (R - 3) + ' 38L' + (R + 7) + ' 60L' + (R - 4) + ' 46', left + right][arm], lim);
        if (arm === 4) g += '<path d="M' + (R - 4) + ' 88L' + (R + 12) + ' 92L' + (R + 10) + ' 95L' + (R + 7) + ' 95L' + (R + 5) + ' 103L' + (R - 3) + ' 101L' + (R - 2) + ' 93Z"/>';
        cut = coat === 2 ? 'M36 36L34 82M44 36L46 82M' + (40 - v) + ' 84H' + (40 + v) : 'M40 44V' + (end - 2) + 'M35 32L40 44L45 32';
        if (age > 66) g += line('M' + (face > 0 ? R + 1 : L - 1) + ' 84L' + (40 + face * (w + 8)) + ' 155', 2.4);
      } else {
        w = 10.5 * b; v = 6.8 * b;
        var wide = 17 + pick(4, 8) + 3 * b, pose = pick(6, 4), old = age >= 55;
        g += '<path d="M37 28H43L' + (40 + w - 2) + ' 34Q' + (40 + w) + ' 36 ' + (40 + w - 1) + ' 44L' + (40 + v) + ' 64C' + (40 + wide * .7) + ' 78 ' + (40 + wide) + ' 118 ' + (40 + wide + 2) + ' 155C50 158 30 158 ' + (38 - wide) + ' 155C' + (40 - wide) + ' 118 ' + (40 - wide * .7) + ' 78 ' + (40 - v) + ' 64L' + (41 - w) + ' 44Q' + (40 - w) + ' 36 ' + (42 - w) + ' 34Z"/>';
        g += line(['M' + (42 - w) + ' 38L' + (36 - w) + ' 58L40 68L' + (44 + w) + ' 58L' + (38 + w) + ' 38', 'M' + (42 - w) + ' 38L' + (34 - w) + ' 56L' + (38 - v) + ' 68M' + (38 + w) + ' 38L' + (44 + w) + ' 62L' + (46 + w) + ' 82', 'M' + (42 - w) + ' 38L' + (34 - w) + ' 62L' + (32 - w) + ' 80M' + (38 + w) + ' 38L' + (47 + w) + ' 58L' + (56 + w) + ' 66', 'M' + (42 - w) + ' 38L' + (34 - w) + ' 62L' + (31 - w) + ' 82M' + (38 + w) + ' 38L' + (46 + w) + ' 62L' + (49 + w) + ' 82'][pose], 5);
        if (pose === 2) g += '<path d="M' + (44 + w) + ' 72H' + (66 + w) + 'L' + (63 + w) + ' 84H' + (47 + w) + 'Z"/>' + line('M' + (46 + w) + ' 73Q' + (55 + w) + ' 54 ' + (64 + w) + ' 73', 1.8);
        if (old || pick(7, 4) === 0) { g += '<path d="M40 27L' + (40 + w + 6) + ' 40L' + (40 + w + 5) + ' 62L40 80L' + (35 - w) + ' 62L' + (34 - w) + ' 40Z"/>'; cut = 'M' + (36 - w) + ' 62L40 80L' + (44 + w) + ' 62M36 32L40 50L44 32'; }
        else cut = (pick(8, 2) ? 'M' + (40 - v) + ' 66L' + (40 - wide * .55) + ' 138Q40 144 ' + (40 + wide * .55) + ' 138L' + (40 + v) + ' 66Z' : 'M' + (40 - wide + 1) + ' 140Q40 148 ' + (39 + wide) + ' 140') + 'M35 33Q40 40 45 33';
      }
      // the head is the portrait's, so that the same person is known again
      var id = 'ps' + Math.random().toString(36).slice(2, 8), k = .3 * (man ? 1 : .97);
      g += '<clipPath id="' + id + '"><path d="' + (man ? 'M-10 -14H130V102H51V86L34 74H-10Z' : 'M-10 -14H130V102H-10Z') + '"/></clipPath><g transform="translate(40 2) scale(' + face * k + ' ' + k + ') translate(-56 0)"><g clip-path="url(#' + id + ')">' + bust(x, age, man && (arm === 4 || pick(9, 3) === 0)) + '</g></g>';
    }
    return svg('0 0 80 160', 'pc-stand', '<g fill="' + ink + '" transform="translate(40 156) ' + (age > 64 ? 'rotate(' + face * 3 + ') ' : '') + 'scale(' + (tall * (x.child ? 1.08 : 1)).toFixed(3) + ' ' + tall.toFixed(3) + ') translate(-40 -156)">' + g + (cut ? '<path d="' + cut + '" fill="none" stroke="#f8edd3" stroke-width="1.100" stroke-linecap="round" stroke-linejoin="round"/>' : '') + '</g>');
  }
  function emblem(x) { var t = tool(x); return t ? svg('0 0 48 48', 'pc-tool', '<path fill-rule="evenodd" d="' + TOOLS[t] + '"/>') : ''; }

  // the large picture on a card: finished art if there is any for the trade (for a person of this age first), or the portrait
  // with the tool beside it. A list of files is shared out among the people, the same one always to the same person.
  function card(x) {
    var name = 'card-' + (tool(x) || 'plain') + '-' + x.sex, file = ART[name + (x.age < 30 ? '-young' : x.age < 50 ? '-middle' : '-older')] || ART[name];
    if (Array.isArray(file)) file = file[(x.at || 0) % file.length];
    return file ? '<img src="' + file + '" alt="" class="pc-art">' : portrait(x) + emblem(x);
  }

  // people standing, 60 by 150: the visitor with his hat on, the usher showing the way, the visitor with the block, and sitting on it;
  // a man in a tall hat, a woman in a bonnet, and a child
  var BODY = '<circle cx="30" cy="15" r="10"/><path d="M26 22H34V28C42 29 46 33 47 41L51 78L46 80L42 55L43 97L40 98L39 142L46 146V149H32L30 101L28 149H14V146L21 142L20 98L17 97L18 55L14 80L9 78L13 41C14 33 18 29 26 28Z"/>';
  var HAT = '<path d="M12 11C17 8 20 8 21 7C21 1 25 -1 30 -1C35 -1 39 1 39 7C40 8 43 8 48 11C40 14 20 14 12 11Z"/>';
  var MEN = {
    gentleman: '<circle cx="30" cy="16" r="9.500"/><path d="M17 10C19 8 21 8 22 8L21 -3H39L38 8C39 8 41 8 43 10C37 12 23 12 17 10Z"/><path d="M26 23H34V28C42 29 47 33 48 41L51 78L46 80L43 56L46 100L40 99L39 142L46 146V149H32L30 101L28 149H14V146L21 142L20 99L14 100L17 56L14 80L9 78L12 41C13 33 18 29 26 28Z"/>',
    woman: '<path d="M30 5C19 5 16 14 18 24L25 29C24 31 21 32 18 34C12 37 10 44 11 52L16 70C11 96 7 122 5 146C20 150 40 150 55 146C53 122 49 96 44 70L49 52C50 44 48 37 42 34C39 32 36 31 35 29L42 24C44 14 41 5 30 5Z"/>',
    child: '<circle cx="30" cy="18" r="12"/><path d="M25 27H35V33C43 34 46 39 47 47L50 80L44 81L41 62L46 104H40L39 142L45 146V149H32L30 106L28 149H15V146L21 142L20 104H14L19 62L16 81L10 80L13 47C14 39 17 34 25 33Z"/>',
    visitor: BODY + HAT,
    usher: '<circle cx="30" cy="15" r="10"/><path d="M26 22H34V28C41 29 45 32 46 37L66 47L64 53L43 48L43 97L40 98L39 142L46 146V149H32L30 101L28 149H14V146L21 142L20 98L17 97L18 55L14 80L9 78L13 41C14 33 18 29 26 28Z"/>',
    carrying: BODY + HAT + '<path d="M6 50H54V76H6Z" fill="#a9743a" stroke="#4a2c10" stroke-width="2"/><g stroke="#6b431a" stroke-width="1.500" fill="none"><ellipse cx="30" cy="63" rx="18" ry="9"/><ellipse cx="29" cy="63" rx="9" ry="4"/></g>',
    seated: '<path d="M10 106H46V149H10Z" fill="#a9743a" stroke="#4a2c10" stroke-width="2"/><g stroke="#6b431a" stroke-width="1.500" fill="none"><ellipse cx="28" cy="128" rx="13" ry="16"/><ellipse cx="27" cy="128" rx="6" ry="8"/></g><g transform="translate(-2 38)">' + HAT + '<circle cx="30" cy="15" r="10"/></g><path d="M24 60H32V66C38 68 41 72 41 78L42 93H56V142L63 146V149H47L46 106H16L15 78C15 71 18 67 24 66Z"/>' };
  var WOOD = '<g fill="#a9743a" stroke="#4a2c10" stroke-width="2">', RINGS = '<g stroke="#6b431a" stroke-width="1.500" fill="none">';
  var TORSO = '<path d="M26 22H34V28C41 29 45 32 46 38L44 99H16L14 38C15 32 19 29 26 28Z"/>';
  var LIMBS = '<g class="ps-leg"><path d="M18 90H30L30 101L28 149H14V146L21 142Z"/></g><g class="ps-leg ps-two"><path d="M30 90H42L39 142L46 146V149H32L30 101Z"/></g>';
  var ARMS = '<g class="ps-limb"><path d="M19 31C15 33 14 36 13 41L9 78L14 80L20 46Z"/></g><g class="ps-limb ps-two"><path d="M41 31C45 33 46 36 47 41L51 78L46 80L40 46Z"/></g>';
  var ROUND = '<circle cx="30" cy="15" r="10"/>';
  var STEPS = {
    visitor: LIMBS + ARMS + TORSO + ROUND + HAT,
    gentleman: LIMBS + ARMS + TORSO + '<path d="M17 60H43L46 112H14Z"/><circle cx="30" cy="16" r="9.500"/><path d="M17 10C19 8 21 8 22 8L21 -3H39L38 8C39 8 41 8 43 10C37 12 23 12 17 10Z"/>',
    plain: LIMBS + ARMS + TORSO + '<path d="M17 60H43L44 104H16Z"/>' + ROUND,
    woman: '<g class="ps-skirt">' + MEN.woman + '</g>',
    lady: '<g class="ps-skirt"><path d="M30 6C22 6 20 12 20 18C20 24 24 28 27 29V33C20 34 14 37 13 42L12 62L19 72C14 96 9 122 8 146C21 150 39 150 52 146C51 122 46 96 41 72L48 62L47 42C46 37 40 34 33 33V29C36 28 40 24 40 18C40 12 38 6 30 6Z"/><circle cx="30" cy="5" r="5"/></g>',
    child: MEN.child,
    usher: LIMBS + ARMS.slice(0, ARMS.indexOf('</g>') + 4) + TORSO + ROUND + '<path d="M40 30C44 31 46 34 46 37L66 47L64 53L40 47Z"/>',
    carrying: LIMBS + TORSO + ROUND + HAT + '<path d="M19 31L8 52L12 62L21 50ZM41 31L52 52L48 62L39 50Z"/>' + WOOD + '<path d="M6 50H54V76H6Z"/></g>' + RINGS + '<ellipse cx="30" cy="63" rx="18" ry="9"/><ellipse cx="29" cy="63" rx="9" ry="4"/></g>',
    setting: '<g transform="translate(0 26) scale(1 .825)">' + LIMBS + ARMS + TORSO + ROUND + HAT + '</g>' + WOOD + '<path d="M10 106H46V149H10Z"/></g>' + RINGS + '<ellipse cx="28" cy="128" rx="13" ry="16"/><ellipse cx="27" cy="128" rx="6" ry="8"/></g>',
    standing: LIMBS + ARMS + TORSO + ROUND + HAT + WOOD + '<path d="M10 106H46V149H10Z"/></g>' + RINGS + '<ellipse cx="28" cy="128" rx="13" ry="16"/><ellipse cx="27" cy="128" rx="6" ry="8"/></g>' };
  function man(which, cls) { return ART['man-' + which] ? '<img src="' + ART['man-' + which] + '" alt="" class="' + cls + '">' : svg('0 -3 68 153', cls, '<g fill="#1d1712">' + (STEPS[which] || MEN[which]) + '</g>'); }

  // the people of the churches, seen from behind: for each a strip of four steps (960 by 600) and a still (-idle); their feet are at the bottom edge.
  // sleeve is for the arms that offer a seat; cy and r, for the turned heads, the middle of the head and its half width, in the 240 by 600 still
  var SPRITES = {
    visitor: { file: 'man-visitor' }, carrying: { file: 'visitor-carrying' },
    gentleman: { file: 'man-gentleman', cy: 84, r: 36, hair: '#5a3220', sleeve: '#23284a', hat: true }, plain: { file: 'man-plain', cy: 70, r: 42, sleeve: '#f3dcb4' },
    woman: { file: 'woman-bonnet', cy: 72, r: 42, sleeve: '#4a69a6' }, lady: { file: 'woman-bun', cy: 74, r: 36, sleeve: '#8e2431' },
    child: { file: 'child', cy: 78, r: 56, sleeve: '#c8932e' } };
  var POSES = { setting: 'visitor-setting', standing: 'visitor-standing', seated: 'visitor-seated' }, came = 0;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame(name, cls) { return '<image class="' + cls + '" href="' + file(name) + '" x="-30" y="-150" width="60" height="150"/>'; }
  // fetched before they are wanted, so that nobody comes in unseen
  function load(list) {
    list.forEach(function (k) { (POSES[k] ? [POSES[k]] : still ? [SPRITES[k].file + '-idle'] : [SPRITES[k].file, SPRITES[k].file + '-idle']).forEach(function (n) { new Image().src = file(n); }); });
  }
  function put(d, fill, wide) { return '<path d="' + d + '" fill="' + fill + '"' + (wide ? ' stroke="#22140f" stroke-width="' + wide + '" stroke-linejoin="round" stroke-linecap="round"' : '') + '/>'; }
  // the still, and for the gentleman indoors the same without his tall hat: shown from under the brim, with the top of the head drawn
  function bare(k) {
    return '<svg x="-30" y="-129" width="60" height="129" viewBox="0 84 240 516" overflow="hidden"><image href="' + file(k.file + '-idle') + '" width="240" height="600"/></svg><g transform="translate(-30 -150) scale(.25)">' +
      put('M88 108C78 92 76 62 88 46C98 34 110 31 122 32C140 32 153 42 157 58C161 76 158 96 152 108C146 104 142 112 135 107C128 113 120 106 113 111C105 105 96 112 88 108Z', k.hair, 5) + put('M90 92C84 72 88 54 102 44C94 58 92 74 95 92Z', '#c07a2c') + '</g>';
  }
  function asSeen(which) { var k = SPRITES[which]; return k.hat ? bare(k) : frame(k.file + '-idle', 'ps-idle'); }
  // one of them standing still, as a picture of its own. The usher is the gentleman with his hat off.
  function person(which, cls) { return '<svg viewBox="-30 -150 60 150" class="' + cls + '" aria-hidden="true" focusable="false">' + asSeen(which === 'usher' ? 'gentleman' : which) + '</svg>'; }
  function size(which) { return which === 'child' ? .7 : 1; }
  // how high the top of somebody sitting is above the floor at y, behind a pew so high: the head and the shoulders show over it
  function sitting(which, y, pew) { return pew + high(y) * (which === 'child' ? .2 : which === 'gentleman' ? .31 : .25); }
  // somebody sitting at x, in the row whose floor is at y: the still let down behind the pew. look: which way he looks when he turns; toward: where his arm goes
  function sitter(which, x, y, pew, cls, look, toward) {
    var k = SPRITES[which], s = high(y) * size(which) / 150, more = '';
    if (look) {
      var r = k.r, a = function (dx, dy) { return (120 + look * r * dx).toFixed(0) + ' ' + (k.cy + r * dy).toFixed(0); }, A = function (dx, dy) { return (120 + toward * dx) + ' ' + dy; };
      more = '<g transform="translate(-30 -150) scale(.25)"><g class="ps-face">' +
        put('M' + a(-.05, -.5) + 'C' + a(.25, -.74) + ' ' + a(.78, -.68) + ' ' + a(.95, -.35) + 'L' + a(.97, -.04) + 'L' + a(1.16, .26) + 'L' + a(.98, .34) + 'C' + a(1.0, .78) + ' ' + a(.72, 1.0) + ' ' + a(.4, .98) + 'C' + a(.02, .93) + ' ' + a(-.14, .4) + ' ' + a(-.05, -.5) + 'Z', '#f0b184', 4) +
        put('M' + a(.5, .02) + 'a' + r * .1 + ' ' + r * .16 + ' 0 1 0 ' + r * .2 + ' 0a' + r * .1 + ' ' + r * .16 + ' 0 1 0 ' + -r * .2 + ' 0Z', '#22140f') +
        '<path d="M' + a(.4, -.3) + 'L' + a(.74, -.42) + 'M' + a(.6, .6) + 'L' + a(.88, .54) + '" stroke="#22140f" stroke-width="4" stroke-linecap="round"/></g>' +
        // the arm, bent at the elbow, with the open hand turned toward the empty place
        '<g class="ps-arm" style="transform-origin:' + (120 + toward * 92) + 'px 215px">' + put('M' + A(132, 104) + 'C' + A(122, 92) + ' ' + A(124, 76) + ' ' + A(134, 70) + 'C' + A(142, 58) + ' ' + A(166, 48) + ' ' + A(182, 52) + 'C' + A(190, 55) + ' ' + A(186, 64) + ' ' + A(176, 66) + 'C' + A(188, 70) + ' ' + A(186, 82) + ' ' + A(174, 84) + 'C' + A(170, 96) + ' ' + A(162, 104) + ' ' + A(156, 112) + 'Z', '#f0b184', 4) +
        put('M' + A(126, 102) + 'L' + A(162, 112) + 'L' + A(136, 208) + 'L' + A(70, 236) + 'L' + A(62, 196) + 'L' + A(98, 182) + 'Z', k.sleeve, 5) + '</g></g>';
    }
    return '<g class="ps-head' + cls + '" transform="translate(' + x.toFixed(1) + ' ' + (y + high(y) * size(which) - sitting(which, y, pew)).toFixed(1) + ') scale(' + s.toFixed(4) + ')">' + asSeen(which) + more + '</g>';
  }
  var WHO = ['gentleman', 'woman', 'plain', 'lady', 'child', 'plain', 'gentleman', 'lady', 'woman'];   // who sits where, in the order of the seats

  // the church from the door, 960 by 420: the walls and floor run back to the end wall, and the pews stand in rows between.
  // o.free: another church, lighter, with no doors or plates on its pews, and only the people in FREE
  // o.usher: he stands in the aisle, before the fourth row; o.rows and o.box: only so many rows, and only this part of the picture
  // It gives the picture, and where in it each person sits; each is .ps-in-0, -1 and so on, in the order of the seats.
  // o.who: who sits in the seats of that church, in the order of FREE
  var FREE = [[3, 1, .3], [5, 0, .62], [2, 0, .5], [2, 0, .76], [4, 1, .58], [1, 1, .4], [4, 0, .34], [5, 1, .3], [2, 1, .24]];   // row, side, place in the pew; the last is the visitor's
  function church(o) {
    var free = o.free, h = '', i, s, sits = [], set = free ? 'free' : 'church', id = 'pr' + Math.random().toString(36).slice(2, 8);
    function layer(name) { return '<image href="' + file(set + name) + '" width="960" height="420" preserveAspectRatio="none"/>'; }
    function head(x, y, tall, k, n, dark, cls, toward, which) {
      if (LAYERS) return sitter(which, x, y, tall, cls, free ? 0 : n ? -1 : 1, toward);
      var top = y - tall - k * .7;
      return '<g class="ps-head' + (cls || '') + '"><path d="M' + (x - k * 1.5) + ' ' + (y - tall + 4) + 'Q' + x + ' ' + (top + k * .2) + ' ' + (x + k * 1.5) + ' ' + (y - tall + 4) + 'Z" fill="#2b2118"/><ellipse cx="' + x + '" cy="' + top + '" rx="' + k * .72 + '" ry="' + k * (dark ? .95 : .85) + '" fill="' + (dark ? '#1d1712' : '#3b3a44') + '"/>' +
        (free ? '' : '<ellipse class="ps-face" cx="' + (x + (n ? -1 : 1) * k * .22) + '" cy="' + (top + k * .1) + '" rx="' + k * .42 + '" ry="' + k * .56 + '" fill="#c99f78"/>' +
          '<g class="ps-arm" style="transform-origin:' + (x + toward * k * .9) + 'px ' + (y - tall + 3) + 'px"><path d="M' + (x + toward * k * .9) + ' ' + (y - tall + 5) + 'L' + (x + toward * k * 2) + ' ' + (y - tall - k * .9) + 'L' + (x + toward * k * 2.7) + ' ' + (y - tall - k * 2.3) + '" fill="none" stroke="#2b2118" stroke-width="' + k * .62 + '" stroke-linecap="round" stroke-linejoin="round"/><circle cx="' + (x + toward * k * 2.8) + '" cy="' + (y - tall - k * 2.7) + '" r="' + k * .36 + '" fill="#c99f78"/></g>') + '</g>';
    }
    function at(x, f) { var t = x / 320, a = 90 * t, b = 420 - 150 * t; return [x, a + (b - a) * f]; }
    function pane(x1, x2, flip) {
      var a = at(x1, .2), b = at(x2, .2), c = at(x2, .62), d = at(x1, .62), m = at((x1 + x2) / 2, .08), X = function (q) { return (flip ? 960 - q[0] : q[0]).toFixed(0) + ' ' + q[1].toFixed(0); };
      return '<path d="M' + X(d) + 'L' + X(a) + 'Q' + X(m) + ' ' + X(b) + 'L' + X(c) + 'Z"/>';
    }
    var W = [[24, 92], [130, 184], [212, 252]], wall = free ? ['#d8d3c2', '#efe9d8', '#e4ddc8', '#f6f1e2'] : ['#8d7a5b', '#cbb78c', '#b9a478', '#dccaa0'];
    if (LAYERS) h = layer('-back'); else {
      h += '<path d="M0 0H960L640 90H320Z" fill="' + wall[0] + '"/><path d="M0 0L320 90V270L0 420Z" fill="' + wall[1] + '"/><path d="M960 0L640 90V270L960 420Z" fill="' + wall[2] + '"/><path d="M320 90H640V270H320Z" fill="' + wall[3] + '"/><path d="M0 420L320 270H640L960 420Z" fill="#8a6238"/>';
      h += '<g fill="#eef0dc" stroke="#6f5a3a" stroke-width="3">' + W.map(function (w) { return pane(w[0], w[1]); }).join('') + '</g><g fill="#a9bcc4" stroke="#5f4d33" stroke-width="3">' + W.map(function (w) { return pane(w[0], w[1], true); }).join('') + '</g>';
      h += '<path d="M446 196V140C446 112 514 112 514 140V196Z" fill="#b6c6cb" stroke="#6f5a3a" stroke-width="3"/><path d="M480 120V196M446 156H514" stroke="#6f5a3a" stroke-width="2"/>';
      h += '<path d="M450 270L462 262H498L510 270L606 420H354Z" fill="#74302c"/>';
      h += '<path d="M444 200H516L510 246H450Z" fill="#4a2c10"/><path d="M438 192H522V202H438Z" fill="#6b431a"/><path d="M462 246H498V266H462Z" fill="#3a220c"/><path d="M464 184H496L500 192H460Z" fill="#f4ead0"/>';
      h += '<path d="M332 262H440M520 262H628" stroke="#4a2c10" stroke-width="4"/>';
    }
    for (i = 0; i < (o.rows === undefined ? 7 : o.rows); i++) {
      s = Math.pow((i + 1) / 7, 1.7);
      var y = 276 + 150 * s, tall = 13 + 52 * s, side = 322 * (1 - s) - 8, end = 448 - 98 * s, k = 5 + 17 * s, n, people = '', pews = '';
      for (n = 0; n < 2; n++) {
        var L = n ? 960 - end : side, R = n ? 960 - side : end, hue = n ? '#6b431a' : '#7d5023';
        if (free) FREE.forEach(function (q, z) {
          if (q[0] !== i || q[1] !== n) return;
          var x = L + (R - L) * q[2], which = (o.who || WHO)[z] || 'plain'; sits[z] = { x: x, y: y, row: i, who: which, high: LAYERS ? sitting(which, y, tall) : tall + k * 1.65 }; people += head(x, y, tall, k, n, z % 2, ' ps-in ps-in-' + z, 0, which);
        });
        else [[.22, 1], [.47, 0], [.74, 1], [.9, 0]].forEach(function (q, z) {
          function taken(z) { return (i * 3 + z * 5 + n * 2) % 4 < 2; }
          if (!taken(z) || i > 5) return;
          var x = L + (R - L) * q[0], which = i === 5 && n && !z ? 'gentleman' : WHO[sits.length % WHO.length];      // the man who shuts his pew door sits at the back, on the right. He would motion toward the place beside him, if it is empty
          sits.push({ x: x, y: y, row: i, who: which, high: LAYERS ? sitting(which, y, tall) : tall + k * 1.65, room: z > 0 && !taken(z - 1) || z < 3 && !taken(z + 1) });
          people += head(x, y, tall, k, n, q[1], ' ps-in ps-in-' + (sits.length - 1), z > 0 && !taken(z - 1) ? -1 : 1, which);
        });
        pews += '<path d="M' + L + ' ' + (y - tall) + 'H' + R + 'V' + y + 'H' + L + 'Z" fill="' + hue + '"/><path d="M' + L + ' ' + (y - tall) + 'H' + R + 'V' + (y - tall * .84) + 'H' + L + 'Z" fill="#a9743a"/>';
        if (!free) pews += '<path d="M' + (n ? L : R - k * 1.1) + ' ' + (y - tall * 1.14) + 'h' + k * 1.1 + 'V' + y + 'h' + -k * 1.1 + 'Z" fill="#4a2c10"/><ellipse cx="' + (n ? L + k * .55 : R - k * .55) + '" cy="' + (y - tall * .8) + '" rx="' + k * .28 + '" ry="' + k * .2 + '" fill="#f4ead0"/>';
      }
      if (o.usher && i === 3) h += '<g transform="translate(447 318) scale(' + high(318) / 150 + ')">' + (LAYERS ? asSeen('gentleman') : inner('usher')) + '</g>';
      // the people of a row, cut off at the floor, and then the backs of its pews over them
      h += '<clipPath id="' + id + i + '"><path d="M0 -50H960V' + y + 'H0Z"/></clipPath><g class="ps-row-' + i + '" clip-path="url(#' + id + i + ')">' + people + '</g>' + (LAYERS ? layer('-row-' + (i + 1)) : pews);
    }
    if (!LAYERS) h += '<path d="M24 92L92 104L400 420H190Z" fill="#fff2c0" opacity=".16"/>';
    return { svg: '<svg viewBox="' + (o.box || '0 0 960 420') + '" preserveAspectRatio="' + (o.keep || 'xMid') + 'YMax slice" class="ps-scene" aria-hidden="true" focusable="false">' + h + '</svg>', seats: sits };
  }
  // how high a grown person stands with his feet at y, and the right or left side of the aisle there
  function high(y) { return (.54 - (420 - y) / 420 * 1.136) * 420; }
  function lane(y, side) { return 480 + side * 23 * (30 + 96 * (y - 270) / 150) / 126; }
  // somebody walking inside that picture: a group whose own 0, 0 is at the feet, 150 high
  function inner(which) { return '<g transform="translate(-30 -149)" fill="#1d1712">' + (STEPS[which] || MEN[which]) + '</g>'; }
  // In the finished art he is a strip of four steps, one shown at a time (site.css moves it; no two people are in step), and a still for when he waits
  function walker(which) {
    var g = '<g class="ps-walker ps-is-' + which + '">';
    if (!LAYERS) return g + '<g class="ps-step">' + inner(which) + '</g></g>';
    if (POSES[which]) return g + frame(POSES[which], 'ps-pose') + '</g>';
    return g + (still ? '' : '<svg class="ps-strip" x="-30" y="-150" width="60" height="150" viewBox="0 0 240 600" overflow="hidden"><image href="' + file(SPRITES[which].file) + '" width="960" height="600" style="animation-delay:-' + (came++ * 390 % 920) + 'ms"/></svg>') +
      frame(SPRITES[which].file + '-idle', 'ps-idle') + '</g>';
  }
  // the view from a pew: row 0 is beside the pulpit; the art has seven rows, and the nearest of them stand for all that are ahead.
  // out: -1 to 1, the left wall to the right wall
  function view(row, of, out) {
    var n = row < 2 ? 0 : Math.min(6, 1 + Math.round((row - 2) / (of - 2) * 5)), s = Math.pow(n / 7, 1.7), foot = n ? 276 + 150 * s - (13 + 52 * s) * .2 : 292;
    var w = row ? 470 + 62 * n : 560, left = Math.max(0, Math.min(960 - w, 480 + out * (row ? 190 : 140) - w / 2));
    // where a narrow screen cuts the picture, the side toward the pulpit is kept
    return church({ rows: n, keep: row && Math.abs(out) < .5 ? '' : out < 0 ? 'xMax' : 'xMin', box: [left, Math.max(0, foot - w * 420 / 960), w, w * 420 / 960].map(Math.round).join(' ') }).svg;
  }
  // outside: the brick wall, the door and the block of wood
  function door(who) {
    if (LAYERS) return '<svg viewBox="0 0 960 420" preserveAspectRatio="xMidYMax slice" class="ps-scene" aria-hidden="true" focusable="false"><image href="' + file('door') + '" width="960" height="420"/><image class="ps-block" href="' + file('block') + '" width="960" height="420"/></svg>' + who;
    var h = '<path d="M0 0H960V420H0Z" fill="#9db1b8"/><path d="M130 0H830V340H130Z" fill="#8c4a35"/>', x, y;
    for (y = 0; y < 17; y++) for (x = 0; x < 12; x++) h += '<path d="M' + (130 + x * 60 + (y % 2 ? 30 : 0)) + ' ' + y * 20 + 'h' + Math.min(56, 826 - (130 + x * 60 + (y % 2 ? 30 : 0))) + 'v16h' + -Math.min(56, 826 - (130 + x * 60 + (y % 2 ? 30 : 0))) + 'Z" fill="' + ((x * 7 + y * 3) % 5 ? '#9a5540' : '#a7634c') + '"/>';
    h += '<path d="M0 330H960V420H0Z" fill="#7f7a4e"/><path d="M340 330H620L690 420H270Z" fill="#b79d72"/>';
    h += '<path d="M370 340V130C370 60 590 60 590 130V340Z" fill="#e6d8b2"/><path d="M388 340V136C388 82 572 82 572 136V340Z" fill="#3a220c"/><path d="M394 336V146H476V336ZM484 336V146H566V336Z" fill="#6b431a"/><g fill="#552f0c"><path d="M404 160H466V226H404ZM404 242H466V322H404ZM494 160H556V226H494ZM494 242H556V322H494Z"/></g><circle cx="470" cy="244" r="4" fill="#d6a656"/><circle cx="490" cy="244" r="4" fill="#d6a656"/><path d="M350 334H610V350H350Z" fill="#cdbd97"/>';
    h += '<path d="M668 344H768V398H668Z" fill="#a9743a" stroke="#4a2c10" stroke-width="3"/><path d="M768 344L786 334V386L768 398Z" fill="#7d5023" stroke="#4a2c10" stroke-width="3"/><path d="M668 344L686 334H786L768 344Z" fill="#c48d4d" stroke="#4a2c10" stroke-width="3"/><g stroke="#6b431a" stroke-width="2" fill="none"><ellipse cx="718" cy="371" rx="40" ry="21"/><ellipse cx="716" cy="371" rx="26" ry="13"/><ellipse cx="714" cy="371" rx="11" ry="5"/><path d="M718 350L722 358M678 374L690 372M744 388L736 381"/></g>';
    return '<svg viewBox="0 0 960 420" preserveAspectRatio="xMidYMax slice" class="ps-scene" aria-hidden="true" focusable="false">' + h + '</svg>' + who;
  }
  function scene(which, who) {
    return ART[which] ? '<img src="' + ART[which] + '" alt="" class="ps-scene">' + (who || '') : which === 'church' ? church({}).svg + (who || '') : door(who || '');
  }
  window.PewCards = { portrait: portrait, emblem: emblem, tool: tool, card: card, man: man, stand: stand, scene: scene, church: church, view: view, high: high, lane: lane, walker: walker, person: person, load: load, size: size, step: inner, tools: TOOLS, svg: svg };
})();
