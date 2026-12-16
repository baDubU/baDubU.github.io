// Marks the words a visitor searched for when they open a page from the search results (?highlight=word, added by
// search.js). Loaded by site.js only when that parameter is there. Uses Pagefind's highlighter (mark.js) on the page's
// own text, not the menu or footer, scrolls to the first match, and shows a small bar: count, Next, Clear.
import '/pagefind/pagefind-highlight.js';

new window.PagefindHighlight({
  highlightParam: 'highlight', markContext: 'main', addStyles: false,
  markOptions: { className: 'sx-mark', exclude: ['.crumbs *', '.mh-runhead *', '.nearby *', '.sx-bar *', 'script', 'style'] }
});

var marks = Array.prototype.slice.call(document.querySelectorAll('main mark.sx-mark'));
var words = new URLSearchParams(location.search).getAll('highlight').join(' ');
if (marks.length) {
  var i = 0, bar = document.createElement('div');
  bar.className = 'sx-bar'; bar.setAttribute('role', 'status');
  bar.innerHTML = '<span></span> <button type="button" class="linkish" data-act="next">Next</button> · ' +
    '<button type="button" class="linkish" data-act="clear">Clear</button>';
  bar.firstChild.textContent = marks.length + ' match' + (marks.length === 1 ? '' : 'es') + ' for “' + words + '” marked.';
  var main = document.querySelector('main');
  main.insertBefore(bar, main.firstChild);
  var go = function () {
    marks.forEach(function (m) { m.classList.remove('sx-cur'); });
    var m = marks[i % marks.length];
    m.classList.add('sx-cur');
    var d = m.closest('details'); if (d && !d.open) d.open = true;
    m.scrollIntoView({ block: 'center' });
  };
  bar.addEventListener('click', function (e) {
    var a = e.target.dataset && e.target.dataset.act;
    if (a === 'next') { i++; go(); }
    if (a === 'clear') {
      marks.forEach(function (m) { m.replaceWith(document.createTextNode(m.textContent)); });
      bar.remove();
      var u = new URL(location.href); u.searchParams.delete('highlight'); history.replaceState(null, '', u);
    }
  });
  if (!location.hash) go();
}
