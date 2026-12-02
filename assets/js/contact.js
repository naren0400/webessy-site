/* Webessy contact (P7): the short form. Contact page only, after core.js. It works with reduced motion too.
   It sends to the studio's inbox through Web3Forms without leaving the page (the old site's form, js/sections.js).
   Before anything goes:
   - Each field with a line under it (aria-describedby) is checked: empty but required (the words are in the HTML:
     data-empty) or a number with fewer than 10 digits (data-short). A problem gets a plain line under its field and
     the first such field gets the focus. Once a field has a line, it updates as you type and goes when it is right.
   - Spam. "botcheck" is Web3Forms' trap, a box people never see: if it is ticked, a bot filled the form in, and the
     form only pretends to send. Anything sent less than 3 seconds after the page opened is too quick for a person:
     nothing goes, and "That did not send" shows, so a real person can simply press Send again.
   - "What you need": the ticked boxes go as one line ("Websites, SEO").
   - While it sends, Send is disabled and reads "Sending…", so a second tap cannot send it twice.
   Once sent, the form makes way for "Sent."; if it cannot send (or takes over 15 seconds), the line offers WhatsApp.
   Without script the browser checks the two required fields and posts the form itself.
   Testing: a real send is an email in Naren's inbox. Stub fetch (only requests to web3forms) instead. */
(function () {
  'use strict';
  var form = document.querySelector('.cform'), done = document.querySelector('.cform__done');
  if (!form || !done || !window.fetch || !window.FormData) return;
  var fail = form.querySelector('.cform__fail'), send = form.querySelector('[type="submit"]');
  var trap = form.querySelector('[name="botcheck"]');
  var fields = Array.prototype.slice.call(form.querySelectorAll('[aria-describedby]'));
  var label = send.textContent, busy = false;
  function now() { return window.performance && performance.now ? performance.now() : Date.now(); }
  var opened = now();
  form.noValidate = true;   // our lines from here on, not the browser's bubbles

  function problem(input) {
    var v = input.value.trim();
    if (!v) return input.required ? input.getAttribute('data-empty') : '';
    if (input.type === 'tel' && v.replace(/[^0-9]/g, '').length < 10) return input.getAttribute('data-short');
    return '';
  }
  function mark(input, msg) {
    document.getElementById(input.getAttribute('aria-describedby')).textContent = msg || '';
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }
  function sent() { form.hidden = true; done.hidden = false; done.focus(); }
  fields.forEach(function (input) {
    input.addEventListener('input', function () { if (input.hasAttribute('aria-invalid')) mark(input, problem(input)); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    fail.hidden = true;
    var first = null;
    fields.forEach(function (input) {
      var msg = problem(input);
      mark(input, msg);
      if (msg && !first) first = input;
    });
    if (first) { first.focus(); return; }
    if (trap && trap.checked) { sent(); return; }              // a bot: it only looks sent
    if (now() - opened < 3000) { fail.hidden = false; return; } // too quick for a person

    var body = new FormData(form);
    var needs = body.getAll('need');
    body.delete('need');
    if (needs.length) body.append('need', needs.join(', '));
    busy = true;
    var focused = document.activeElement === send;
    send.disabled = true;
    send.textContent = send.getAttribute('data-sending');
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
    fetch(form.action, { method: 'POST', body: body, headers: { Accept: 'application/json' }, signal: ctrl ? ctrl.signal : undefined })
      .then(function (res) {
        return res.json().then(function (data) { if (!res.ok || !data.success) throw new Error(data.message || 'not sent'); });
      })
      .then(sent, function () { fail.hidden = false; })
      .then(function () {
        clearTimeout(timer); busy = false;
        send.disabled = false;
        send.textContent = label;
        // a button loses the focus while it is disabled: give it back if it had it
        if (focused && !form.hidden && (!document.activeElement || document.activeElement === document.body)) send.focus();
      });
  });
})();
