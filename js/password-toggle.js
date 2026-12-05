// password-toggle.js — Adds a show/hide (eye) button to every password field,
// including fields rendered later (admin settings, quick login gateway).
(function () {
  'use strict';

  var EYE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYE_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="2" y1="2" x2="22" y2="22"/></svg>';

  function injectStyles() {
    if (document.getElementById('pwd-toggle-styles')) return;
    var style = document.createElement('style');
    style.id = 'pwd-toggle-styles';
    style.textContent =
      '.pwd-toggle-wrap{position:relative;display:block;width:100%;}' +
      '.pwd-toggle-wrap>input{width:100%;padding-right:44px !important;box-sizing:border-box;}' +
      '.pwd-toggle-btn{position:absolute;top:50%;right:6px;transform:translateY(-50%);display:inline-flex;align-items:center;justify-content:center;' +
      'width:34px;height:34px;padding:0;border:0;border-radius:6px;background:transparent;color:#64748b;cursor:pointer;}' +
      '.pwd-toggle-btn:hover{color:#0f172a;background:rgba(15,23,42,.06);}' +
      '.pwd-toggle-btn:focus-visible{outline:2px solid #2563eb;outline-offset:1px;}' +
      '.pwd-toggle-btn svg{pointer-events:none;}';
    document.head.appendChild(style);
  }

  function label(shown) {
    var lang = document.documentElement.lang;
    if (lang === 'te') return shown ? 'పాస్‌వర్డ్ దాచు' : 'పాస్‌వర్డ్ చూపించు';
    if (lang === 'hi') return shown ? 'पासवर्ड छिपाएं' : 'पासवर्ड दिखाएं';
    return shown ? 'Hide password' : 'Show password';
  }

  function enhance(input) {
    if (input.dataset.pwdToggle) return;
    input.dataset.pwdToggle = '1';

    var wrap = document.createElement('span');
    wrap.className = 'pwd-toggle-wrap';
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pwd-toggle-btn';
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', label(false));
    btn.title = label(false);
    btn.innerHTML = EYE;
    if (input.id) btn.setAttribute('aria-controls', input.id);
    wrap.appendChild(btn);

    btn.addEventListener('click', function () {
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.innerHTML = show ? EYE_OFF : EYE;
      btn.setAttribute('aria-pressed', String(show));
      btn.setAttribute('aria-label', label(show));
      btn.title = label(show);
      input.focus({ preventScroll: true });
    });

    // Never leave a password readable after the form is sent.
    var form = input.form;
    if (form && !form.dataset.pwdToggleReset) {
      form.dataset.pwdToggleReset = '1';
      form.addEventListener('submit', function () {
        form.querySelectorAll('.pwd-toggle-wrap > input').forEach(function (el) {
          if (el.type === 'text') el.nextElementSibling && el.nextElementSibling.click();
        });
      }, true);
    }
  }

  function scan(root) {
    if (!root || !root.querySelectorAll) return;
    if (root.matches && root.matches('input[type="password"]')) enhance(root);
    root.querySelectorAll('input[type="password"]').forEach(enhance);
  }

  function init() {
    injectStyles();
    scan(document);
    new MutationObserver(function (records) {
      records.forEach(function (r) {
        r.addedNodes.forEach(function (n) { if (n.nodeType === 1) scan(n); });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
