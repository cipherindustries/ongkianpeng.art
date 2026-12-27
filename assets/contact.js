// Contact form. With an endpoint set in the editor, the message is posted there and
// the service emails it to you. With none, the visitor's own mail app opens with the
// message filled in. No cookies, no tracking.
(function () {
  var form = document.getElementById('cform');
  if (!form) return;
  var status = document.getElementById('cstatus');
  var btn = form.querySelector('button[type=submit]');
  var endpoint = form.dataset.endpoint;
  // From a work's "Enquire about this work" link: start the message with the work's title.
  try {
    var about = new URLSearchParams(location.search).get('work');
    var msg = form.querySelector('[name=message]');
    if (about && msg && !msg.value) msg.value = 'I would like to ask about ' + about.slice(0, 120) + '.\n\n';
  } catch (e) {}
  var key = form.dataset.key;
  var to = '';
  try { to = atob(form.dataset.to || '').split('').reverse().join(''); } catch (e) {}

  function field(n) { return form.elements[n]; }
  function say(html) { status.innerHTML = html; }
  function mailLink(text) {
    return to ? '<a href="mailto:' + to + '">' + (text || to) + '</a>' : '';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = null;
    ['name', 'email', 'message'].forEach(function (n) {
      var el = field(n);
      var ok = el.value.trim() && (n !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()));
      el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !bad) bad = el;
    });
    if (bad) { say('Please fill in your name, a valid email and a message.'); bad.focus(); return; }
    if (field('botcheck').value) { say('Sent. Thank you.'); form.reset(); return; }

    var name = field('name').value.trim();
    var email = field('email').value.trim();
    var message = field('message').value.trim();
    var subject = 'Message from ' + name + ' via the website';

    if (!endpoint) {
      if (!to) { say('This form has no address to send to yet.'); return; }
      var body = message + '\n\n' + name + '\n' + email;
      window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      say('Your mail app should open with the message filled in. If it doesn’t, write to ' + mailLink() + '.');
      return;
    }

    btn.disabled = true;
    say('Sending…');
    // Web3Forms (a key is set) reads subject, from_name and replyto; other services read the underscore fields.
    var data = key
      ? { access_key: key, name: name, email: email, message: message, subject: subject, from_name: name, replyto: email, botcheck: '' }
      : { name: name, email: email, message: message, subject: subject, replyto: email, _replyto: email, _subject: subject, _captcha: 'false' };
    fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); form.reset(); say('Sent. Thank you, I’ll reply to ' + email.replace(/[<>&"]/g, '') + '.'); })
      .catch(function () { say('This didn’t send.' + (to ? ' You can write to ' + mailLink() + ' instead.' : ' Please try again later.')); })
      .then(function () { btn.disabled = false; });
  });
})();
