/* Small replacement for the page builder's runtime: menu, reveal-on-scroll, forms. */
(function () {
  'use strict';

  /* ------------------------------------------------------------------
     FORMS
     By default a form opens the visitor's email app with their message
     addressed to FORM_EMAIL. To have forms submit silently instead, sign
     up for a form service (Formspree, Basin, etc.), paste the endpoint
     URL it gives you into FORM_ENDPOINT, and re-upload this file.
     ------------------------------------------------------------------ */
  var FORM_EMAIL = 'info@embraceyourshine.org';
  var FORM_ENDPOINT = ''; // e.g. 'https://formspree.io/f/abcdwxyz'

  /* ---------- menu ---------- */
  var container = document.querySelector('.runtime-module-container');
  var button = document.getElementById('layout-drawer-hamburger');
  var drawer = button && document.getElementById(button.getAttribute('aria-controls'));
  var overlay = document.querySelector('.layout-drawer-overlay');

  function setMenu(open) {
    if (!drawer || !container) return;
    drawer.classList.add('layout-drawer_animate');
    if (open) drawer.setAttribute('open', ''); else drawer.removeAttribute('open');
    container.classList.toggle('layout-drawer_open', open);
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (button && drawer) {
    button.addEventListener('click', function () { setMenu(!drawer.hasAttribute('open')); });
    if (overlay) overlay.addEventListener('click', function () { setMenu(false); });
    drawer.addEventListener('click', function (e) { if (e.target.closest('a[href]')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------- header background once the page is scrolled ---------- */
  var header = document.querySelector('.hamburger-header[data-scrollable-target]');
  if (header) {
    var onScroll = function () { header.classList.toggle('scroll-responder_set', window.scrollY > 10); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- reveal on scroll ---------- */
  var animated = document.querySelectorAll('[data-anim-desktop], [data-anim-extended]');
  if (animated.length && 'IntersectionObserver' in window) {
    document.body.classList.add('js-reveal');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-revealed'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    animated.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (!r.width && !r.height) el.classList.add('is-revealed'); else io.observe(el);
    });
  }

  /* ---------- forms ---------- */
  function collect(form) {
    var rows = [];
    form.querySelectorAll('input, textarea, select').forEach(function (el) {
      if (!/^dmform-\d+$/.test(el.name || '')) return;
      if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
      var labelEl = form.querySelector('input[name="label-' + el.name + '"]');
      var label = (labelEl ? labelEl.value : el.name).replace(/:\s*$/, '');
      rows.push([label, (el.value || '').trim()]);
    });
    return rows;
  }
  function status(form, text) {
    var p = form.querySelector('.form-status');
    if (!p) { p = document.createElement('p'); p.className = 'form-status'; p.setAttribute('role', 'status'); form.appendChild(p); }
    p.textContent = text;
  }
  document.querySelectorAll('form').forEach(function (form) {
    if (!form.querySelector('[name^="dmform-"]')) return;
    form.querySelectorAll('.dmforminput.required input, .dmforminput.required textarea').forEach(function (el) {
      if (el.type !== 'hidden') el.required = true;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var rows = collect(form);
      var page = document.title;
      if (FORM_ENDPOINT) {
        var data = new FormData();
        rows.forEach(function (r) { data.append(r[0], r[1]); });
        data.append('Page', page);
        status(form, 'Sending...');
        fetch(FORM_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
          .then(function (res) {
            if (!res.ok) throw new Error(res.status);
            form.reset();
            status(form, 'Thank you. We received your message and will get back to you soon.');
          })
          .catch(function () {
            status(form, 'Sorry, that did not send. Please email us at ' + FORM_EMAIL + '.');
          });
        return;
      }
      var subject = 'Website message';
      var body = rows.map(function (r) {
        if (/^subject$/i.test(r[0]) && r[1]) subject = r[1];
        return r[0] + ': ' + r[1];
      }).join('\n');
      window.location.href = 'mailto:' + FORM_EMAIL +
        '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      status(form, 'Your email app should open with your message ready to send. If it does not, email us at ' + FORM_EMAIL + '.');
    });
  });
})();
