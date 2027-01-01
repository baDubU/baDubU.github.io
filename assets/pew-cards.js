// The pictures of the game Could You Afford A Pew? (pew-game.js): the character cards' cut-paper portraits and tools, the
// two scenes (the church, the door outside) and the small figures on the chart. All are drawn here and are nobody's
// likeness and no real building. A tool, a hat or a trade's picture goes only to a person whose own work the census lists.
// Finished art can take the place of any of them: put the file in tools/demo_assets/pew-art/ and name it in ART below
// (the names and sizes are in planning/chatGPT_designs/Pew-Game-2026-12-31/ART-BRIEF.md). page_shell.py adds this file.
(function () {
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

  // age: the person's age at some later year, for the passing years
  function portrait(x, age) {
    age = age || x.age;
    var man = x.sex !== 'f', hat = '', more = '';
    if (x.sex === '?') return svg('0 0 120 140', 'pc-cut', '<ellipse cx="60" cy="70" rx="57" ry="67" class="pc-oval"/>');
    if (man && x.means !== 'E' && !x.head) hat = /sailor|seaman|boat/.test(x.work) ? HATS.sailor : x.means === 'L' ? HATS.slouch : /merchant$|physician|lawyer|judge|bank|mayor/.test(x.work) ? HATS.top : '';
    if (!man && age >= 45) hat = HATS.cap;
    if (man && age >= 50) more = BEARD; else if (man && age >= 30) more = WHISKERS;
    var id = 'pc' + Math.random().toString(36).slice(2, 8);
    return svg('0 0 120 140', 'pc-cut', '<clipPath id="' + id + '"><ellipse cx="60" cy="70" rx="55" ry="65"/></clipPath><ellipse cx="60" cy="70" rx="57" ry="67" class="pc-oval"/><g clip-path="url(#' + id + ')"><g transform="translate(6 9) scale(.93)">' +
      '<g fill="#1d1712"><path d="' + (man ? MAN : WOMAN) + '"/>' + (more ? '<path d="' + more + '"/>' : '') + (hat ? '<path d="' + hat + '"/>' : '') + '</g><g fill="none" stroke="#f8edd3" stroke-width="1.600" stroke-linecap="round">' + (man ? CUTS.man : CUTS.woman) + '</g></g></g>');
  }
  function emblem(x) { var t = tool(x); return t ? svg('0 0 48 48', 'pc-tool', '<path fill-rule="evenodd" d="' + TOOLS[t] + '"/>') : ''; }

  // the large picture on a card: finished art if there is any for the trade (for a person of this age first), or the portrait
  // with the tool beside it. A list of files is shared out among the people, the same one always to the same person.
  function card(x) {
    var name = 'card-' + (tool(x) || 'plain') + '-' + x.sex, file = ART[name + (x.age < 30 ? '-young' : x.age < 50 ? '-middle' : '-older')] || ART[name];
    if (Array.isArray(file)) file = file[(x.at || 0) % file.length];
    return file ? '<img src="' + file + '" alt="" class="pc-art">' : portrait(x) + emblem(x);
  }

  // people standing, 60 by 150: the visitor with his hat on, the usher showing the way, the visitor with the block, and sitting on it
  var BODY = '<circle cx="30" cy="15" r="10"/><path d="M26 22H34V28C42 29 46 33 47 41L51 78L46 80L42 55L43 97L40 98L39 142L46 146V149H32L30 101L28 149H14V146L21 142L20 98L17 97L18 55L14 80L9 78L13 41C14 33 18 29 26 28Z"/>';
  var HAT = '<path d="M12 11C17 8 20 8 21 7C21 1 25 -1 30 -1C35 -1 39 1 39 7C40 8 43 8 48 11C40 14 20 14 12 11Z"/>';
  var MEN = {
    visitor: BODY + HAT,
    usher: '<circle cx="30" cy="15" r="10"/><path d="M26 22H34V28C41 29 45 32 46 37L66 47L64 53L43 48L43 97L40 98L39 142L46 146V149H32L30 101L28 149H14V146L21 142L20 98L17 97L18 55L14 80L9 78L13 41C14 33 18 29 26 28Z"/>',
    carrying: BODY + HAT + '<path d="M6 50H54V76H6Z" fill="#a9743a" stroke="#4a2c10" stroke-width="2"/><g stroke="#6b431a" stroke-width="1.500" fill="none"><ellipse cx="30" cy="63" rx="18" ry="9"/><ellipse cx="29" cy="63" rx="9" ry="4"/></g>',
    seated: '<path d="M10 106H46V149H10Z" fill="#a9743a" stroke="#4a2c10" stroke-width="2"/><g stroke="#6b431a" stroke-width="1.500" fill="none"><ellipse cx="28" cy="128" rx="13" ry="16"/><ellipse cx="27" cy="128" rx="6" ry="8"/></g><g transform="translate(-2 38)">' + HAT + '<circle cx="30" cy="15" r="10"/></g><path d="M24 60H32V66C38 68 41 72 41 78L42 93H56V142L63 146V149H47L46 106H16L15 78C15 71 18 67 24 66Z"/>' };
  function man(which, cls) { return ART['man-' + which] ? '<img src="' + ART['man-' + which] + '" alt="" class="' + cls + '">' : svg('0 -3 68 153', cls, '<g fill="#1d1712">' + MEN[which] + '</g>'); }

  // the church from the door, 960 by 420: the walls and floor run back to the end wall, and the pews stand in rows between
  function church(who) {
    var h = '', i, s;
    function at(x, f) { var t = x / 320, a = 90 * t, b = 420 - 150 * t; return [x, a + (b - a) * f]; }
    function pane(x1, x2, flip) {
      var a = at(x1, .2), b = at(x2, .2), c = at(x2, .62), d = at(x1, .62), m = at((x1 + x2) / 2, .08), X = function (q) { return (flip ? 960 - q[0] : q[0]).toFixed(0) + ' ' + q[1].toFixed(0); };
      return '<path d="M' + X(d) + 'L' + X(a) + 'Q' + X(m) + ' ' + X(b) + 'L' + X(c) + 'Z"/>';
    }
    var W = [[24, 92], [130, 184], [212, 252]];
    h += '<path d="M0 0H960L640 90H320Z" fill="#8d7a5b"/><path d="M0 0L320 90V270L0 420Z" fill="#cbb78c"/><path d="M960 0L640 90V270L960 420Z" fill="#b9a478"/><path d="M320 90H640V270H320Z" fill="#dccaa0"/><path d="M0 420L320 270H640L960 420Z" fill="#8a6238"/>';
    h += '<g fill="#eef0dc" stroke="#6f5a3a" stroke-width="3">' + W.map(function (w) { return pane(w[0], w[1]); }).join('') + '</g><g fill="#a9bcc4" stroke="#5f4d33" stroke-width="3">' + W.map(function (w) { return pane(w[0], w[1], true); }).join('') + '</g>';
    h += '<path d="M446 196V140C446 112 514 112 514 140V196Z" fill="#b6c6cb" stroke="#6f5a3a" stroke-width="3"/><path d="M480 120V196M446 156H514" stroke="#6f5a3a" stroke-width="2"/>';
    h += '<path d="M450 270L462 262H498L510 270L606 420H354Z" fill="#74302c"/>';
    h += '<path d="M444 200H516L510 246H450Z" fill="#4a2c10"/><path d="M438 192H522V202H438Z" fill="#6b431a"/><path d="M462 246H498V266H462Z" fill="#3a220c"/><path d="M464 184H496L500 192H460Z" fill="#f4ead0"/>';
    h += '<path d="M332 262H440M520 262H628" stroke="#4a2c10" stroke-width="4"/>';
    for (i = 0; i < 7; i++) {
      s = Math.pow((i + 1) / 7, 1.7);
      var y = 276 + 150 * s, tall = 13 + 52 * s, wall = 322 * (1 - s) - 8, end = 448 - 98 * s, k = 5 + 17 * s, n;
      for (n = 0; n < 2; n++) {
        var L = n ? 960 - end : wall, R = n ? 960 - wall : end, hue = n ? '#6b431a' : '#7d5023';
        [[.22, 1], [.47, 0], [.74, 1], [.9, 0]].forEach(function (q, z) {
          if ((i * 3 + z * 5 + n * 2) % 4 > 1 || i > 5) return;
          var x = L + (R - L) * q[0], top = y - tall - k * .7;
          h += '<g class="ps-head"><path d="M' + (x - k * 1.5) + ' ' + (y - tall + 4) + 'Q' + x + ' ' + (top + k * .2) + ' ' + (x + k * 1.5) + ' ' + (y - tall + 4) + 'Z" fill="#2b2118"/><ellipse cx="' + x + '" cy="' + top + '" rx="' + k * .72 + '" ry="' + k * (q[1] ? .95 : .85) + '" fill="' + (q[1] ? '#1d1712' : '#3b3a44') + '"/><ellipse class="ps-face" cx="' + (x + (n ? -1 : 1) * k * .22) + '" cy="' + (top + k * .1) + '" rx="' + k * .42 + '" ry="' + k * .56 + '" fill="#c99f78"/></g>';
        });
        h += '<path d="M' + L + ' ' + (y - tall) + 'H' + R + 'V' + y + 'H' + L + 'Z" fill="' + hue + '"/><path d="M' + L + ' ' + (y - tall) + 'H' + R + 'V' + (y - tall * .84) + 'H' + L + 'Z" fill="#a9743a"/>';
        h += '<path d="M' + (n ? L : R - k * 1.1) + ' ' + (y - tall * 1.14) + 'h' + k * 1.1 + 'V' + y + 'h' + -k * 1.1 + 'Z" fill="#4a2c10"/><ellipse cx="' + (n ? L + k * .55 : R - k * .55) + '" cy="' + (y - tall * .8) + '" rx="' + k * .28 + '" ry="' + k * .2 + '" fill="#f4ead0"/>';
      }
    }
    h += '<path d="M24 92L92 104L400 420H190Z" fill="#fff2c0" opacity=".16"/>';
    return '<svg viewBox="0 0 960 420" preserveAspectRatio="xMidYMax slice" class="ps-scene" aria-hidden="true" focusable="false">' + h + '</svg>' + who;
  }
  // outside: the brick wall, the door and the block of wood
  function door(who) {
    var h = '<path d="M0 0H960V420H0Z" fill="#9db1b8"/><path d="M130 0H830V340H130Z" fill="#8c4a35"/>', x, y;
    for (y = 0; y < 17; y++) for (x = 0; x < 12; x++) h += '<path d="M' + (130 + x * 60 + (y % 2 ? 30 : 0)) + ' ' + y * 20 + 'h' + Math.min(56, 826 - (130 + x * 60 + (y % 2 ? 30 : 0))) + 'v16h' + -Math.min(56, 826 - (130 + x * 60 + (y % 2 ? 30 : 0))) + 'Z" fill="' + ((x * 7 + y * 3) % 5 ? '#9a5540' : '#a7634c') + '"/>';
    h += '<path d="M0 330H960V420H0Z" fill="#7f7a4e"/><path d="M340 330H620L690 420H270Z" fill="#b79d72"/>';
    h += '<path d="M370 340V130C370 60 590 60 590 130V340Z" fill="#e6d8b2"/><path d="M388 340V136C388 82 572 82 572 136V340Z" fill="#3a220c"/><path d="M394 336V146H476V336ZM484 336V146H566V336Z" fill="#6b431a"/><g fill="#552f0c"><path d="M404 160H466V226H404ZM404 242H466V322H404ZM494 160H556V226H494ZM494 242H556V322H494Z"/></g><circle cx="470" cy="244" r="4" fill="#d6a656"/><circle cx="490" cy="244" r="4" fill="#d6a656"/><path d="M350 334H610V350H350Z" fill="#cdbd97"/>';
    h += '<path d="M668 344H768V398H668Z" fill="#a9743a" stroke="#4a2c10" stroke-width="3"/><path d="M768 344L786 334V386L768 398Z" fill="#7d5023" stroke="#4a2c10" stroke-width="3"/><path d="M668 344L686 334H786L768 344Z" fill="#c48d4d" stroke="#4a2c10" stroke-width="3"/><g stroke="#6b431a" stroke-width="2" fill="none"><ellipse cx="718" cy="371" rx="40" ry="21"/><ellipse cx="716" cy="371" rx="26" ry="13"/><ellipse cx="714" cy="371" rx="11" ry="5"/><path d="M718 350L722 358M678 374L690 372M744 388L736 381"/></g>';
    return '<svg viewBox="0 0 960 420" preserveAspectRatio="xMidYMax slice" class="ps-scene" aria-hidden="true" focusable="false">' + h + '</svg>' + who;
  }
  function scene(which, who) {
    return ART[which] ? '<img src="' + ART[which] + '" alt="" class="ps-scene">' + (who || '') : (which === 'church' ? church : door)(who || '');
  }
  window.PewCards = { portrait: portrait, emblem: emblem, tool: tool, card: card, man: man, scene: scene, tools: TOOLS, svg: svg };
})();
