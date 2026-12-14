/* Общий вывод расчёта балла: используется в закрытой части и на странице «Как работает» */
(function () {
  var K = window.AKCK, esc = K.esc;
  K.ui = K.ui || {};

  K.ui.statusChip = function (st) { var s = K.STATUS[st]; return s ? '<span class="chip ' + s.cls + '"><i></i>' + s.label + '</span>' : ''; };
  K.ui.typeTag = function (t) { return t === 'auto' ? '<span class="chip t-auto">компьютер</span>' : '<span class="chip t-human">человек</span>'; };

  K.ui.dots = function (s) {
    if (s == null) { return '<span class="dots empty" title="не оценено">— / 5</span>'; }
    var h = '<span class="dots" title="' + K.round1(s) + ' из 5">';
    for (var i = 1; i <= 5; i++) { var f = Math.max(0, Math.min(1, s - (i - 1))); h += '<b style="--f:' + f + '"></b>'; }
    return h + '</span> <span class="num sd">' + K.round1(s).toFixed(1) + '</span>';
  };

  // Полоса вкладов: голубая часть — компьютер, жёлтая — человек
  K.ui.splitBar = function (sc, width) {
    var a = sc.autoPart, e = sc.expertPart, rest = Math.max(0, 100 - a - e);
    return '<div class="sbar" style="' + (width ? 'width:' + width + 'px' : '') + '" title="Компьютер ' + K.round1(a) + ' + эксперты ' + K.round1(e) + ' = ' + K.round1(sc.total) + '">' +
      '<i class="a" style="width:' + a + '%"></i><i class="h" style="width:' + e + '%"></i><i class="r" style="width:' + rest + '%"></i></div>';
  };

  K.ui.breakdown = function (p, sc, opts) {
    var rows = sc.items.map(function (it) {
      return '<tr>' +
        '<td data-label="Критерий"><b>' + esc(it.key) + '</b> ' + esc(it.name) + '<div class="xs muted">' + esc(it.src) + '</div></td>' +
        '<td data-label="Кто считает">' + K.ui.typeTag(it.type) + '</td>' +
        '<td class="num c" data-label="Вес">' + K.round1(it.share) + '%</td>' +
        '<td class="num" data-label="Оценка">' + K.ui.dots(it.s) + '</td>' +
        '<td class="num c" data-label="Вклад в балл">' + (it.filled ? '<b>' + K.round1(it.contrib).toFixed(1) + '</b>' : '<span class="muted">—</span>') + '</td>' +
        '<td class="xs why" data-label="Почему">' + esc(it.text) + '</td></tr>';
    }).join('');
    var h = '<table class="tbl bd"><thead><tr><th>Критерий</th><th>Кто считает</th><th class="c">Вес</th><th>Оценка</th><th class="c">Вклад</th><th>Почему такая оценка</th></tr></thead><tbody>' + rows + '</tbody>' +
      '<tfoot><tr><td colspan="4" class="r"><b>Итоговый балл</b>' + (sc.partial ? ' <span class="chip st-eval">предварительный</span>' : '') + '<div class="xs muted">Компьютер даёт ' + K.round1(sc.autoPart) + ', эксперты ' + K.round1(sc.expertPart) + ' из 100. Оценено: ' + Math.round(sc.completeness * 100) + '% критериев по весу.</div></td>' +
      '<td class="num c big">' + K.round1(sc.total).toFixed(1) + '</td><td class="xs">Подсказка системы: ' + K.ui.statusChip(sc.suggested) + ' <span class="muted">(' + sc.suggestedWhy + ')</span></td></tr></tfoot></table>';
    if (sc.stop.length) { h += '<div class="note warn"><b>Стоп-правило.</b> ' + sc.stop.map(esc).join(' ') + '</div>'; }
    return h;
  };

  K.ui.formulaHTML = function () {
    return '<ul class="fm">' +
      '<li class="au"><span data-ic="scale"></span><div><b>Как считаем.</b> Оценка критерия (0–5) × его вес. Складываем и переводим в шкалу 0–100.</div></li>' +
      '<li class="ok"><span data-ic="thermo"></span><div><b>Что значит балл.</b> 80 и выше — рекомендована. 60–79 — допустима. Ниже 60 — не рекомендована.</div></li>' +
      '<li class="stop"><span data-ic="alert"></span><div><b>Стоп-правило.</b> Безопасность или закон на 1 и ниже — «не рекомендована» при любом балле.</div></li>' +
      '<li><span data-ic="clock"></span><div><b>Оценок экспертов ещё нет.</b> Статус «на оценке», балл помечен как предварительный.</div></li></ul>';
  };
})();
