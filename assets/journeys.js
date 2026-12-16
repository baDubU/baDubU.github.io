// Journeys page (journeys/index.html, tools/journeys.py): the buttons at the top show one kind of journey, or all of them.
// The page opens on the first button. Another choice is kept in the address (?kind=tours, ?kind=all), so it can be shared and is
// still there after the Back button.
(function () {
  var chips = Array.prototype.slice.call(document.querySelectorAll('.pp-chips button[data-kind]'));
  var kinds = Array.prototype.slice.call(document.querySelectorAll('.jn-kind'));
  if (!chips.length) return;
  var first = chips[0].getAttribute('data-kind');
  function show(kind) {
    if (!chips.some(function (b) { return b.getAttribute('data-kind') === kind; })) kind = first;
    kinds.forEach(function (s) { s.hidden = kind !== 'all' && s.getAttribute('data-kind') !== kind; });
    chips.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-kind') === kind)); });
    return kind;
  }
  chips.forEach(function (b) {
    b.addEventListener('click', function () {
      var kind = show(b.getAttribute('data-kind'));
      history.replaceState(null, '', location.pathname + (kind === first ? '' : '?kind=' + kind));
    });
  });
  show(new URLSearchParams(location.search).get('kind') || location.hash.slice(1));
})();
