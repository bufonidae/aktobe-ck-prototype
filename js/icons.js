/* Пиктограммы, нарисованные вручную (SVG, 24x24, линия). ICON('имя') -> строка svg; <i data-ic="имя"></i> заменяется автоматически */
(function () {
  var P = {
    pulse: '<path d="M2 12h5l2.5-7 4 14 2.5-7H22"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M6 10h3l1.5-3 2 6 1.5-3h3"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    stamp: '<path d="M9 3h6v6l3.5 4.5H5.5L9 9z"/><path d="M4 17h16v3H4z"/>',
    scale: '<path d="M12 4v16M6 20h12M5 7h14"/><path d="M5 7l-3 7a3.2 3.2 0 006 0zM19 7l-3 7a3.2 3.2 0 006 0z"/>',
    book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5M8 7h7M8 11h7"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    eye: '<path d="M2 12s3.7-7 10-7 10 7 10 7-3.7 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 5.1A9.7 9.7 0 0112 5c6.3 0 10 7 10 7a17 17 0 01-3.2 4M6.5 6.6C3.7 8.4 2 12 2 12s3.7 7 10 7a9.5 9.5 0 004-.9"/><path d="M9.9 9.9a3 3 0 004.2 4.2"/>',
    pill: '<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="M9.3 7.8l6.9 8.4" />',
    clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.6-4.2 3.8-6 8-6s7.4 1.8 8 6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.6 3-5 6.5-5s6 1.4 6.5 5"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.6 0 4.2 1.2 4.6 4"/>',
    doctor: '<circle cx="12" cy="7" r="3.8"/><path d="M5 21c.4-4 3-6 7-6s6.6 2 7 6"/><path d="M12 15v3M10.5 16.5h3"/>',
    building: '<path d="M4 21V6l8-3 8 3v15M2 21h20"/><path d="M8 10h2M14 10h2M8 14h2M14 14h2M11 21v-4h2v4"/>',
    pc: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>',
    bell: '<path d="M6 17V11a6 6 0 0112 0v6l2 2H4z"/><path d="M10 21a2 2 0 004 0"/>',
    thermo: '<path d="M10 14.5V5a2 2 0 014 0v9.5a4 4 0 11-4 0z"/><path d="M12 9v7"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arrow: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    back: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.5M3.5 12h.5M3.5 18h.5"/>',
    chart: '<path d="M4 20V4M4 20h17"/><path d="M8 16v-5M12 16V8M16 16v-8M20 16v-3"/>',
    up: '<path d="M12 20V6M6 12l6-6 6 6"/>',
    pin: '<path d="M12 21s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    print: '<path d="M7 9V3h10v6M7 17H4v-8h16v8h-3"/><rect x="7" y="14" width="10" height="7"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    home: '<path d="M3 11l9-8 9 8M5 10v11h5v-6h4v6h5V10"/>',
    flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
    face: '<circle cx="12" cy="12" r="9"/><path d="M8 15c1 1.5 2.5 2 4 2s3-.5 4-2M9 9.5h.01M15 9.5h.01"/>',
    star: '<path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1-1"/>'
  };
  window.ICON = function (n, size) {
    var s = size ? ' style="width:' + size + ';height:' + size + '"' : '';
    return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + s + '>' + (P[n] || '') + '</svg>';
  };
  window.ICON.names = Object.keys(P);
  function fill(root) {
    var els = (root || document).querySelectorAll('[data-ic]');
    for (var i = 0; i < els.length; i++) { var e = els[i]; if (!e.getAttribute('data-done')) { e.innerHTML = window.ICON(e.getAttribute('data-ic'), e.getAttribute('data-size')); e.setAttribute('data-done', '1'); } }
  }
  window.ICON.fill = fill;
  function start() {
    fill();
    if (window.MutationObserver) {
      var t = 0;
      new MutationObserver(function () { if (t) return; t = setTimeout(function () { t = 0; fill(); }, 0); }).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
})();
