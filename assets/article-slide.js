// The homepage's Articles slide (2026-12-31; tools/home_page.py articles_slide): an article at random, with its picture, each
// time the slide comes up, never the same one twice running. The next picture is fetched one ahead, so it doesn't pop in late.
(function () {
  var slide = document.querySelector('.ar-slide'), data = document.getElementById('ar-slide-list');
  if (!slide || !data) return;
  var LIST = JSON.parse(data.textContent), KEY = 'trm-article-slide';
  var pic = slide.querySelector('.ar-slide-pic'), name = slide.querySelector('.ar-slide-name'), go = slide.querySelector('.ar-slide-go');
  var last = null, next = null, up = false;
  try { last = sessionStorage.getItem(KEY); } catch (e) {}

  function pick() {
    var a;
    do { a = LIST[Math.floor(Math.random() * LIST.length)]; } while (LIST.length > 1 && a.u === last);
    last = a.u;
    next = a;
    new Image().src = a.p;
  }

  function show() {
    var a = next;
    try { sessionStorage.setItem(KEY, a.u); } catch (e) {}
    pic.href = name.href = go.href = a.u;
    pic.querySelector('img').src = a.p;
    name.textContent = a.t;
    slide.querySelector('.ar-slide-sub').textContent = a.s;
    slide.querySelector('.ar-slide-by').textContent = a.b;
    pick();
  }

  function look() {                                       // site.js marks the slide that is showing with data-active
    var on = slide.hasAttribute('data-active');
    if (on && !up) show();
    up = on;
  }
  pick();
  new MutationObserver(look).observe(slide, { attributes: true, attributeFilter: ['data-active'] });
  look();
})();
