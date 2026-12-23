// Contact form: live character count, friendly client-side checks, JSON submit.
// The server (tools/contact_filter.py) repeats every check; these are only for quick feedback.
(function () {
  var form = document.getElementById('contact-form');
  if (!form) return;
  var MAX = 2000;
  var msg = document.getElementById('c-msg'), count = document.getElementById('c-count');
  var status = document.getElementById('c-status'), btn = form.querySelector('button[type=submit]');
  // Time to submit, from the browser's own monotonic clock (B-63): a wrong system clock can't make a person look like a bot.
  var opened = performance.now(), elapsed = document.getElementById('c-elapsed');

  function updateCount() {
    var n = msg.value.length;
    count.textContent = n.toLocaleString() + ' / ' + MAX.toLocaleString() + ' characters';
    count.className = 'counter' + (n > MAX ? ' over' : n > MAX * 0.9 ? ' near' : '');
  }
  msg.addEventListener('input', updateCount); updateCount();

  // A bug report needs no Facebook link: the field is hidden (and emptied) while Bug Report is the topic.
  var topic = document.getElementById('c-topic'), fbField = document.getElementById('c-fb-field');
  function updateTopic() {
    var bug = topic.value === 'Bug Report';
    fbField.hidden = bug;
    if (bug) { form.facebook.value = ''; mark(form.facebook, false); }
  }

  function show(text, kind) { status.textContent = text; status.className = 'form-status ' + (kind || ''); }
  function mark(el, bad) { el.setAttribute('aria-invalid', bad ? 'true' : 'false'); }
  if (topic && fbField) { topic.addEventListener('change', updateTopic); updateTopic(); }

  // From "Send Us More" on a biography (?about=<name>, tools/bio_icons.py): the topic is chosen and the message starts with the name.
  var about = (new URLSearchParams(location.search).get('about') || '').replace(/\s+/g, ' ').trim().slice(0, 100);
  var start = about ? 'About ' + about + ':' : '';
  if (start && !msg.value) {
    msg.value = start + '\n\n'; updateCount();
    if (topic) { topic.value = 'Contribution (photos, documents, records)'; updateTopic(); }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.name.value.trim(), email = form.email.value.trim(), fb = form.facebook.value.trim(), text = msg.value.trim();
    var errs = [];
    mark(form.name, !name); if (!name) errs.push('Please enter your name.');
    var emailOk = /^[^\s@<>()"]{1,64}@[^\s@<>()"]+\.[A-Za-z]{2,24}$/.test(email);
    mark(form.email, !emailOk); if (!emailOk) errs.push('Please enter a valid email address so we can reply.');
    var fbOk = !fb || /^(https:\/\/)?(www\.|m\.|web\.)?(facebook\.com|fb\.com)\//i.test(fb);
    mark(form.facebook, !fbOk); if (!fbOk) errs.push('The Facebook link should look like https://facebook.com/yourname (or leave it blank).');
    var msgOk = text.length >= 10 && text.length <= MAX && text !== start;
    mark(msg, !msgOk); if (!msgOk) errs.push('Please write a message between 10 and ' + MAX.toLocaleString() + ' characters.');
    if (errs.length) { show(errs.join(' '), 'error'); return; }

    btn.disabled = true; show('Sending…');
    elapsed.value = String(Math.round(performance.now() - opened));
    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, errors: ['Unexpected response.'] }; }); })
      .then(function (res) {
        if (res.ok) { form.reset(); updateCount(); updateTopic(); opened = performance.now(); show(res.message, 'ok'); }
        else show((res.errors || ['Something went wrong.']).join(' '), 'error');
      })
      .catch(function () { show('Could not send right now. Please try again later.', 'error'); })
      .then(function () { btn.disabled = false; });
  });
})();
