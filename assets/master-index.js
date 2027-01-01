// The Master Index (masterindex.htm, 2026-12-31): the View as buttons. The whole list is in the page (tools/master_index.py);
// they only show it differently: Two Columns, One Column, or Simple List (the links alone), kept in the address (?view=one,
// ?view=simple). Two Columns is away where only one fits, as on a phone; there the page is one column anyway.
(function () {
  var list = document.getElementById('mi-list'), controls = document.querySelector('.mi-controls'), wide = true;
  if (!list || !controls) return;
  var btns = Array.prototype.slice.call(controls.querySelectorAll('button'));
  var v0 = new URLSearchParams(location.search).get('view'), view = v0 === 'one' || v0 === 'simple' ? v0 : 'two';
  function draw() {
    list.classList.toggle('mi-one', view === 'one'); list.classList.toggle('mi-simple', view === 'simple');
    btns.forEach(function (b) {
      b.hidden = b.dataset.view === 'two' && !wide;
      b.setAttribute('aria-pressed', String(b.dataset.view === (view === 'two' && !wide ? 'one' : view)));
    });
  }
  function fit() { wide = list.clientWidth >= 2 * 22 * parseFloat(getComputedStyle(document.documentElement).fontSize) + 32; draw(); }
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      view = b.dataset.view; draw();
      history.replaceState(null, '', location.pathname + (view === 'two' ? '' : '?view=' + view) + location.hash);
    });
  });
  window.addEventListener('resize', fit);
  controls.hidden = false;
  fit();
  if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
})();
