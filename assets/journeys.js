// Journeys page (journeys/index.html, tools/journeys.py): the buttons at the top show one kind of journey, or all of them.
// The choice is kept in the address (?kind=tours), so it can be shared and is still there after the Back button.
(function () {
  var chips = Array.prototype.slice.call(document.querySelectorAll('.pp-chips button[data-kind]'));
  var kinds = Array.prototype.slice.call(document.querySelectorAll('.jn-kind'));
  function show(kind) {
    if (!kinds.some(function (s) { return s.getAttribute('data-kind') === kind; })) kind = 'all';
    kinds.forEach(function (s) { s.hidden = kind !== 'all' && s.getAttribute('data-kind') !== kind; });
    chips.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-kind') === kind)); });
    return kind;
  }
  chips.forEach(function (b) {
    b.addEventListener('click', function () {
      var kind = show(b.getAttribute('data-kind'));
      history.replaceState(null, '', location.pathname + (kind === 'all' ? '' : '?kind=' + kind));
    });
  });
  show(new URLSearchParams(location.search).get('kind') || 'all');
})();
