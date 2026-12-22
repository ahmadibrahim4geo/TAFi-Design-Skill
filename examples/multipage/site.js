// TAFi multipage demo: bilingual toggle that preserves the current page and all query parameters.
(function () {
  'use strict';
  var params = new URLSearchParams(location.search);
  var lang = params.get('lang') === 'en' ? 'en' : 'ar';
  var html = document.documentElement;

  function translateTo(next) {
    var toEn = next === 'en';
    html.lang = toEn ? 'en' : 'ar';
    html.dir = toEn ? 'ltr' : 'rtl';
    if (html.dataset.enTitle) document.title = toEn ? html.dataset.enTitle : (html.dataset.arTitle || document.title);
    document.querySelectorAll('[data-en]').forEach(function (el) {
      if (el.children.length > 0) return;
      if (toEn) {
        if (!el.dataset.arText && el.children.length === 0) el.dataset.arText = el.textContent;
        if (el.dataset.arText !== undefined) el.textContent = el.dataset.en;
      } else if (el.dataset.arText !== undefined) {
        el.textContent = el.dataset.arText;
      }
    });
    [['enAriaLabel', 'aria-label'], ['enPlaceholder', 'placeholder'], ['enTitleAttr', 'title']].forEach(function (pair) {
      document.querySelectorAll('[data-' + pair[0].replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase(); }) + ']').forEach(function (el) {
        var attr = 'data-' + pair[0].replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase(); });
        if (toEn) {
          if (el.dataset['ar' + pair[0].charAt(0).toUpperCase() + pair[0].slice(1)] === undefined) el.dataset['ar' + pair[0].charAt(0).toUpperCase() + pair[0].slice(1)] = el.getAttribute(pair[1]) || '';
          el.setAttribute(pair[1], el.getAttribute(attr));
        } else {
          var key = 'ar' + pair[0].charAt(0).toUpperCase() + pair[0].slice(1);
          if (el.dataset[key] !== undefined) el.setAttribute(pair[1], el.dataset[key]);
        }
      });
    });
    document.querySelectorAll('a[href]').forEach(function (a) {
      var raw = a.getAttribute('href');
      if (raw === undefined || raw === '' || raw.charAt(0) === '#' || /^(mailto:|tel:|https?:)/.test(raw)) return;
      if (a.classList.contains('lang-switch')) return;
      var u = new URL(raw, location.href);
      if (toEn) u.searchParams.set('lang', 'en'); else u.searchParams.delete('lang');
      a.setAttribute('href', u.pathname.split('/').pop() + u.search + u.hash);
    });
    var sw = document.querySelector('.lang-switch');
    if (sw) {
      var u2 = new URL(location.href);
      if (toEn) u2.searchParams.delete('lang'); else u2.searchParams.set('lang', 'en');
      sw.setAttribute('href', u2.pathname.split('/').pop() + u2.search + u2.hash);
      var label = sw.querySelector('[data-en]');
      if (label) {
        if (toEn) { if (!label.dataset.arText) label.dataset.arText = 'English'; label.textContent = 'العربية'; label.setAttribute('lang', 'ar'); }
        else { label.textContent = 'English'; label.setAttribute('lang', 'en'); }
      }
      sw.setAttribute('aria-label', toEn ? 'Switch to Arabic' : 'Switch to English');
    }
  }

  if (lang === 'en') translateTo('en');

  // Preserve current language when navigating via links (also handled by href rewrite).
  // Expose a small hook for automated tests.
  window.TAFI_LANG = { current: function () { return html.lang; }, apply: translateTo };
})();
