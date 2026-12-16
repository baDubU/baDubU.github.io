/* Page Not Found (404.html, N-08/N-09): an illustrated tombstone (tools/tombstone.py)
   carrying one of the owner's epitaphs (planning/404-EPITAPHS.md). The stones and epitaphs are put in the page as
   #nf-epitaphs by tools/special_pages.py; each visit picks a stone and an epitaph at random, and the Refresh button
   under the stone reloads for another. Without scripts the page keeps the stone and epitaph it was built with. */
(function () {
  var data = JSON.parse(document.getElementById('nf-epitaphs').textContent);
  var pick = function (list) { return list[Math.floor(Math.random() * list.length)]; };
  var stone = pick(data.stones), lines = pick(data.epitaphs)[1];

  var wrap = document.getElementById('nf-stone'), img = document.getElementById('nf-stone-img');
  var box = document.getElementById('nf-epi');
  wrap.style.aspectRatio = stone.w + ' / ' + stone.h;
  wrap.style.setProperty('--wh', (stone.w / stone.h).toFixed(4));
  wrap.style.setProperty('--zoom', stone.zoom);
  wrap.style.setProperty('--mid', stone.mid);
  wrap.classList.toggle('nf-clear', !!stone.four);
  img.src = stone.src;
  img.width = stone.w;
  img.height = stone.h;
  box.style.left = stone.box[0] + '%';
  box.style.top = stone.box[1] + '%';
  box.style.width = stone.box[2] + '%';
  box.style.height = stone.box[3] + '%';
  box.style.color = stone.ink;
  box.textContent = '';
  if (stone.four) {   // a blank stone: write the "404" on it (the others have it painted on)
    var four = document.createElement('span');
    four.className = 'nf-404';
    four.setAttribute('aria-hidden', 'true');
    four.style.color = stone.four;
    four.textContent = '404';
    box.appendChild(four);
  }
  lines.forEach(function (t) {
    var s = document.createElement('span');
    s.className = 'nf-l';
    s.textContent = t;
    box.appendChild(s);
  });

  // shrink a long epitaph only as far as it needs to fit the stone's face (sizes are in the stone's own width, cqw);
  // when that makes the letters small (a phone), make the written "404" smaller and try again
  function shrink(tight) {
    var size = 5.2;
    wrap.classList.toggle('nf-tight', tight);
    box.style.fontSize = size + 'cqw';
    while ((box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1) && size > 2.6) {
      size -= 0.1;
      box.style.fontSize = size + 'cqw';
    }
    return parseFloat(getComputedStyle(box).fontSize);
  }
  function fit() {
    if (shrink(false) < 14 && stone.four) shrink(true);
  }
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  window.addEventListener('resize', fit);
})();
