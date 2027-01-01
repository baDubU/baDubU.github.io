// Contact form: live character count, friendly client-side checks, JSON submit.
// The server (tools/contact_filter.py) repeats every check; these are only for quick feedback.
(function () {
  var form = document.getElementById('contact-form');
  if (!form) return;
  var MAX = 2000, REVIEW = 'Review Submission', REVIEW_MAX = 10000;   // a review of a page may be longer (contact_filter.py)
  var msg = document.getElementById('c-msg'), count = document.getElementById('c-count');
  var status = document.getElementById('c-status'), btn = form.querySelector('button[type=submit]');
  // Time to submit, from the browser's own monotonic clock (B-63): a wrong system clock can't make a person look like a bot.
  var opened = performance.now(), elapsed = document.getElementById('c-elapsed');

  function isReview() { return !!topic && topic.value === REVIEW; }
  function max() { return isReview() ? REVIEW_MAX : MAX; }
  function updateCount() {
    var n = msg.value.length, m = max();
    count.textContent = n.toLocaleString() + ' / ' + m.toLocaleString() + ' characters';
    count.className = 'counter' + (n > m ? ' over' : n > m * 0.9 ? ' near' : '');
  }
  var topic = document.getElementById('c-topic'), fbField = document.getElementById('c-fb-field');
  var pageBox = document.getElementById('c-page');
  msg.addEventListener('input', updateCount); updateCount();

  // A bug report or a review needs no Facebook link: the field is hidden (and emptied) while either is the topic.
  // A review (Support, Review a Page) also asks for the page's address, needs no name and may be longer: the parts of
  // the page marked data-review="only" show for it, those marked "not" for every other topic.
  function updateTopic() {
    var review = isReview(), noFb = review || topic.value === 'Bug Report';
    fbField.hidden = noFb;
    if (noFb) { form.facebook.value = ''; mark(form.facebook, false); }
    document.querySelectorAll('[data-review]').forEach(function (el) { el.hidden = (el.getAttribute('data-review') === 'only') !== review; });
    form.name.required = !review; pageBox.required = review;
    if (review) { mark(form.name, false); msg.setAttribute('aria-describedby', 'c-review-hints'); }
    else { mark(pageBox, false); msg.removeAttribute('aria-describedby'); }
    msg.maxLength = max(); updateCount();
  }

  function show(text, kind) { status.textContent = text; status.className = 'form-status ' + (kind || ''); }
  function mark(el, bad) { el.setAttribute('aria-invalid', bad ? 'true' : 'false'); }
  if (topic && fbField) {
    topic.addEventListener('change', updateTopic); updateTopic();
    window.addEventListener('pageshow', updateTopic);   // Back can bring an earlier topic back after this script has run
  }

  // The page's address: on the real site, or on the copy being read now (the beta site, a preview). https:// may be left off.
  function pageOk(v) {
    var m = /^(?:https?:\/\/)?([^\/?#\s]+)(?:[\/?#][^\s<>"`\\]*)?$/i.exec(v), host = m ? m[1].toLowerCase() : '';
    return /^(www\.)?therestorationmovement\.com$/.test(host) || (!!host && host === location.host.toLowerCase());
  }

  // From Support, Review a Page (?topic=review): the topic is chosen, and the page the visitor came from is filled in,
  // unless it is one nobody would mean (the homepage, search, this page).
  if (topic && new URLSearchParams(location.search).get('topic') === 'review') {
    topic.value = REVIEW; updateTopic();
    var from = null;
    try { from = new URL(document.referrer); } catch (e) { /* opened directly */ }
    if (from && !pageBox.value && from.origin === location.origin
        && !/^\/((index|contact|search|404)\.html?)?$/i.test(from.pathname)) pageBox.value = from.href;
  }

  // From "Send Us More" on a biography (?about=<name>, tools/bio_icons.py): the topic is chosen and the message starts with the name.
  var about = (new URLSearchParams(location.search).get('about') || '').replace(/\s+/g, ' ').trim().slice(0, 100);
  var start = about ? 'About ' + about + ':' : '';
  if (start && !msg.value) {
    msg.value = start + '\n\n'; updateCount();
    if (topic) { topic.value = 'Contribution (photos, documents, records)'; updateTopic(); }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var review = isReview(), limit = max();
    var name = form.name.value.trim(), email = form.email.value.trim(), fb = form.facebook.value.trim(), text = msg.value.trim();
    var errs = [];
    var nameOk = review || !!name;
    mark(form.name, !nameOk); if (!nameOk) errs.push('Please enter your name.');
    var emailOk = /^[^\s@<>()"]{1,64}@[^\s@<>()"]+\.[A-Za-z]{2,24}$/.test(email);
    mark(form.email, !emailOk); if (!emailOk) errs.push('Please enter a valid email address so we can reply.');
    var fbOk = !fb || /^(https:\/\/)?(www\.|m\.|web\.)?(facebook\.com|fb\.com)\//i.test(fb);
    mark(form.facebook, !fbOk); if (!fbOk) errs.push('The Facebook link should look like https://facebook.com/yourname (or leave it blank).');
    var pgOk = !review || pageOk(pageBox.value.trim());
    mark(pageBox, !pgOk); if (!pgOk) errs.push('Please give the address of the page you reviewed. It should start with https://therestorationmovement.com/.');
    var msgOk = text.length >= 10 && text.length <= limit && text !== start;
    mark(msg, !msgOk); if (!msgOk) errs.push('Please write a ' + (review ? 'review' : 'message') + ' between 10 and ' + limit.toLocaleString() + ' characters.');
    if (errs.length) { show(errs.join(' '), 'error'); return; }

    btn.disabled = true; show('Sending…');
    elapsed.value = String(Math.round(performance.now() - opened));
    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, errors: ['Messages can\'t be sent from this site yet. What you wrote is still here: please copy it and keep it, and send it later.'] }; }); })
      .then(function (res) {
        if (res.ok) { form.reset(); if (review) topic.value = REVIEW; updateTopic(); opened = performance.now(); show(res.message, 'ok'); }
        else show((res.errors || ['Something went wrong.']).join(' '), 'error');
      })
      .catch(function () { show('Could not send right now. Please try again later.', 'error'); })
      .then(function () { btn.disabled = false; });
  });
})();
