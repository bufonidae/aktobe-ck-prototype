/* Каталог: реестр программ, карточка, «Как считается балл», повторы и устаревание */
(function () {
  var K = window.AKCK, D = K.D, esc = K.esc, U = K.ui, COL = K.charts.COL;
  var fSt = '', fCls = '', fQ = '', fSort = 'score';

  function totals(p) { var a = 0, t = 0, act = 0, hasAct = p.use != null; p.installs.forEach(function (i) { a += i.arms; t += i.target; if (i.active != null) act += i.active; }); return { arms: a, target: t, act: act, hasAct: hasAct }; }
  function curShare(p) { var a = 0, cur = 0; p.installs.forEach(function (i) { a += i.arms; if (i.ver === p.latest) cur += i.arms; }); return a ? cur / a : 1; }

  /* ================= РЕЕСТР ================= */
  K.views.registry = {
    title: 'Реестр программ',
    render: function (c) {
      var rows = K.programs().map(function (p) { return { p: p, sc: K.score(p) }; });
      rows = rows.filter(function (r) { return (!fSt || r.p.status === fSt) && (!fCls || r.p.cls === fCls) && (!fQ || (r.p.name + r.p.vendor + r.p.id).toLowerCase().indexOf(fQ.toLowerCase()) >= 0); });
      rows.sort(function (a, b) { return fSort === 'score' ? b.sc.total - a.sc.total : (fSort === 'name' ? (a.p.name < b.p.name ? -1 : 1) : totals(b.p).arms - totals(a.p).arms); });
      var h = U.head('Какие программы можно рекомендовать?', 'Список программ, которые стоят в больницах области. Статус — как светофор. Балл подсказывает, решает куратор.');
      h += U.ex('все программы с их статусом и баллом из 100.', 'перед закупкой или установкой проверьте, нет ли уже подходящей программы и что о ней думают эксперты.', 'Зелёный статус — рекомендована, голубой — допустима, жёлтый — на оценке, красный — не рекомендована. Полоса баллa: голубая часть — вклад компьютера, жёлтая — вклад людей. Нажмите на название, чтобы увидеть подробности.');
      if (c.role === 'doctor') { h += U.lockNote('Вы видите, где программа установлена <b>только в своей организации</b>. Полная картина по области доступна ролям центра.'); }
      h += '<div class="toolbar"><input type="search" id="rq" placeholder="Найти по названию или производителю" value="' + esc(fQ) + '" data-input="rfilter">' +
        '<select data-change="rfilter"  id="rst"><option value="">Все статусы</option>' + Object.keys(K.STATUS).map(function (k) { return '<option value="' + k + '"' + (fSt === k ? ' selected' : '') + '>' + K.STATUS[k].label + '</option>'; }).join('') + '</select>' +
        '<select data-change="rfilter" id="rcl"><option value="">Все классы</option>' + Object.keys(D.classes).map(function (k) { return '<option value="' + k + '"' + (fCls === k ? ' selected' : '') + '>' + esc(D.classes[k]) + '</option>'; }).join('') + '</select>' +
        '<select data-change="rfilter" id="rso"><option value="score"' + (fSort === 'score' ? ' selected' : '') + '>По баллу</option><option value="name"' + (fSort === 'name' ? ' selected' : '') + '>По названию</option><option value="arms"' + (fSort === 'arms' ? ' selected' : '') + '>По числу ПК</option></select>' +
        '<span class="xs muted">найдено: ' + rows.length + '</span></div>';
      h += '<div class="card flush"><div class="tw"><table class="tbl"><thead><tr><th>Программа</th><th>Статус</th><th style="min-width:170px">Балл из 100</th><th class="c">Больниц / ПК</th><th class="c">Свежая версия</th><th class="c">Пользуются</th><th>Подсказка по баллу</th></tr></thead><tbody>';
      rows.forEach(function (r) {
        var p = r.p, t = totals(p), sc = r.sc, diff = sc.suggested !== p.status && !(p.status === 'phase_out' && sc.suggested === 'not_recommended');
        var scope = c.role === 'doctor' ? '' : '';
        h += '<tr><td><a href="#/registry/' + p.id + '"><b>' + esc(p.name) + '</b></a><span class="sub">' + p.id + ' · ' + esc(K.className(p.cls)) + ' · ' + esc(p.vendor) + '</span></td><td>' + U.statusChip(p.status) + '</td>' +
          '<td><div style="display:flex;align-items:center;gap:.6rem"><b class="num" style="font-family:var(--head);font-size:1.2rem;width:2.4em">' + K.round1(sc.total).toFixed(0) + '</b>' + U.splitBar(sc) + '</div>' + (sc.partial ? '<span class="sub">предварительный: нет оценок ' + sc.missing.join(', ') + '</span>' : '') + '</td>' +
          '<td class="c num">' + p.installs.length + ' / ' + t.arms + '</td><td class="c num">' + K.pct(curShare(p)) + '</td><td class="c num">' + (t.hasAct ? K.pct(t.act / t.arms) : '<span class="muted" title="Помощник не измеряет">нет данных</span>') + '</td>' +
          '<td>' + (diff ? '<span class="chip t-warn" title="Решение куратора отличается от расчётной рекомендации">по баллу: ' + K.STATUS[sc.suggested].label.toLowerCase() + '</span>' : '<span class="muted xs">согласуется</span>') + '</td></tr>';
      });
      return h + (rows.length ? '' : '<tr><td colspan="7">' + U.empty('Ничего не найдено') + '</td></tr>') + '</tbody></table></div></div>';
    }
  };
  K.actions.rfilter = function (el) {
    var q = document.getElementById('rq'), pos = q.selectionStart, had = document.activeElement === q;
    fQ = q.value; fSt = document.getElementById('rst').value; fCls = document.getElementById('rcl').value; fSort = document.getElementById('rso').value;
    K.render(true);
    if (had) { var n = document.getElementById('rq'); n.focus(); n.setSelectionRange(pos, pos); }
  };

  /* ================= КАРТОЧКА ПРОГРАММЫ ================= */
  K.views.program = {
    title: 'Карточка программы',
    render: function (c, args) {
      var p = K.program(args[0]);
      if (!p) { return U.head('Программа не найдена', '') + '<a href="#/registry">К реестру</a>'; }
      var sc = K.score(p), t = totals(p);
      var h = U.head(p.name, p.id + ' · ' + esc(K.className(p.cls)) + ' · ' + esc(p.vendor), '<a class="btn ghost" href="#/registry">← К реестру</a>');
      // Балл
      h += '<div class="card" style="margin-bottom:1.1rem"><h3>Почему такой балл?</h3>' + U.ex('сколько баллов из 100 набрала программа и из чего они сложились.', 'видно, на чём держится рекомендация: на данных компьютера или на мнении экспертов.', 'Каждая строка — один критерий. «Вклад» — сколько баллов он дал. Справа — объяснение простыми словами.') + '<div style="display:flex;gap:1.5rem;align-items:center;flex-wrap:wrap;margin-bottom:1rem"><div class="big-score num">' + K.round1(sc.total).toFixed(1) + '</div><div style="flex:1;min-width:220px">' + K.ui.splitBar(sc) +
        '<div class="xs muted" style="margin-top:.4rem"><span class="legend-dot" style="background:' + COL.teal + '"></span>компьютер ' + K.round1(sc.autoPart) + ' &nbsp; <span class="legend-dot" style="background:' + COL.ochre + '"></span>эксперты ' + K.round1(sc.expertPart) + '</div></div></div>' +
        '<div class="tw">' + K.ui.breakdown(p, sc) + '</div></div>';
      h += '<div class="cols main2"><div class="stack">';
      // установки
      h += '<div class="card"><h3>Где она стоит?<span class="sp"></span><span class="chip t-auto">данные компьютера</span></h3><div class="tw"><table class="tbl"><thead><tr><th>Больница</th><th>Версия</th><th class="c">Компьютеров</th><th class="c">Нужно по плану</th><th class="c">Пользуются</th></tr></thead><tbody>';
      var shown = 0;
      p.installs.forEach(function (i) {
        if (c.role === 'doctor' && i.mo !== c.mo) return; shown++;
        h += '<tr><td>' + esc(U.moName(i.mo, false)) + '</td><td class="num">' + esc(i.ver) + (K.cmpVer(i.ver, p.latest) < 0 ? ' <span class="chip t-warn">ниже ' + esc(p.latest) + '</span>' : ' <span class="chip st-rec">актуальная</span>') + '</td><td class="c num">' + i.arms + '</td><td class="c num">' + i.target + '</td><td class="c num">' + (i.active == null ? '<span class="muted">нет данных</span>' : i.active + ' (' + Math.round(i.active / i.arms * 100) + '%)') + '</td></tr>';
      });
      if (!shown) { h += '<tr><td colspan="5">' + U.empty(c.role === 'doctor' ? 'В вашей организации программа не обнаружена' : 'Установок нет') + '</td></tr>'; }
      h += '</tbody></table></div>' + (c.role === 'doctor' && p.installs.length > shown ? '<p class="xs muted" style="margin:.6rem 0 0">Остальные ' + (p.installs.length - shown) + ' МО скрыты для вашей роли.</p>' : '') + '<p class="xs muted" style="margin:.6rem 0 0">Показаны только версия, число компьютеров и признак использования. Содержимое баз данных программы системе недоступно.</p></div>';
      h += '</div><div class="stack">';
      // паспорт
      var dec = K.STATUS[p.status];
      h += '<div class="card"><h3>Что это за программа?</h3><dl class="kv"><dt>Статус</dt><dd>' + U.statusChip(p.status) + (p.decided ? '<div class="xs muted">решение куратора ' + U.fmtDate(p.decided) + '</div>' : '') + '</dd>' +
        '<dt>По баллу</dt><dd>' + U.statusChip(sc.suggested) + '<div class="xs muted">' + esc(sc.suggestedWhy) + '</div></dd><dt>Описание</dt><dd>' + esc(p.desc) + '</dd><dt>Производитель</dt><dd>' + esc(p.vendor) + '</dd>' +
        '<dt>Актуальная версия</dt><dd class="num">' + esc(p.latest) + '</dd><dt>Поддержка производителя</dt><dd>' + (p.support_until ? 'до ' + p.support_until + ' г.' + (p.support_until < D.meta.year ? ' <span class="chip t-warn">закончилась</span>' : (p.support_until === D.meta.year ? ' <span class="chip st-eval">заканчивается</span>' : '')) : 'не определена') + '</dd>' +
        '<dt>Лицензия</dt><dd>' + esc(p.license) + '</dd><dt>Ответственный в больнице</dt><dd>' + esc(p.owner) + '</dd><dt>Интеграции</dt><dd>' + p.integ.map(function (x) { return '<span class="chip line" style="margin:0 .25em .25em 0">' + esc(x) + '</span>'; }).join('') + '</dd>' +
        '<dt>Охват</dt><dd class="num">МО: ' + p.installs.length + ', ПК: ' + t.arms + ' из ' + t.target + ' целевых</dd></dl></div>';
      // действия
      h += actionBlock(p, c);
      // история
      h += '<div class="card"><h3>Что менялось?</h3><ul class="timeline">' + (p.history || []).slice().reverse().map(function (x) { return '<li><span class="ts">' + U.fmtDate(x[0]) + '</span>' + esc(x[1]) + '</li>'; }).join('') + '</ul></div>';
      return h + '</div></div>';
    }
  };
  function selScore(id, label, v) {
    var o = '<option value="">—</option>'; for (var i = 0; i <= 5; i++) { o += '<option value="' + i + '"' + (v === i ? ' selected' : '') + '>' + i + '</option>'; }
    return '<div class="fld" style="margin-bottom:.6rem"><label class="f" for="' + id + '">' + label + '</label><select id="' + id + '">' + o + '</select></div>';
  }
  function actionBlock(p, c) {
    var h = '';
    if (K.can(c.role, 'registry.expert')) {
      h += '<div class="card" style="border-color:var(--ochre)"><h3>Оценки эксперта<span class="sp"></span><span class="chip t-human">человек</span></h3><div id="peform" data-id="' + p.id + '"><div class="cols c2">' + selScore('pe_F', 'F · Полезность для врача', p.ex.F) + selScore('pe_I', 'I · Связь с системами', p.ex.I) + selScore('pe_T', 'T · Стоимость', p.ex.T) + selScore('pe_P', 'P · Поддержка', p.ex.P) + selScore('pe_N', 'N · Закон РК', p.ex.N) + '</div></div><button class="btn sm" data-act="p-expert" data-id="' + p.id + '">Сохранить оценки</button><div class="hint">Изменения попадут в журнал действий и пересчитают балл.</div></div>';
    }
    if (K.can(c.role, 'registry.ib')) {
      h += '<div class="card" style="border-color:var(--ochre)"><h3>Заключение по безопасности<span class="sp"></span><span class="chip t-human">человек</span></h3>' + selScore('pi_B', 'B · Безопасность', p.ex.B) + '<button class="btn sm" data-act="p-ib" data-id="' + p.id + '">Сохранить заключение</button><div class="hint">Значение ≤ 1 блокирует рекомендацию независимо от общего балла.</div></div>';
    }
    if (c.role === 'curator') {
      h += '<div class="card" style="border-color:var(--ochre)"><h3>Решение куратора<span class="sp"></span><span class="chip t-human">человек</span></h3><div class="fld"><label class="f" for="ps_s">Статус программы</label><select id="ps_s">' + Object.keys(K.STATUS).map(function (k) { return '<option value="' + k + '"' + (k === p.status ? ' selected' : '') + '>' + K.STATUS[k].label + '</option>'; }).join('') + '</select></div><button class="btn sm" data-act="p-status" data-id="' + p.id + '">Применить</button></div>';
    }
    return h;
  }
  K.actions['p-expert'] = function (el, e, c) {
    var ex = {}; ['F', 'I', 'T', 'P', 'N'].forEach(function (k) { var v = document.getElementById('pe_' + k).value; if (v !== '') ex[k] = +v; });
    if (!Object.keys(ex).length) { K.toast('Нет оценок для сохранения'); return; }
    K.setExpert(el.getAttribute('data-id'), ex, c.role); K.render(true); K.toast('Оценки сохранены, балл пересчитан');
  };
  K.actions['p-ib'] = function (el, e, c) {
    var v = document.getElementById('pi_B').value; if (v === '') { K.toast('Выберите оценку'); return; }
    K.setExpert(el.getAttribute('data-id'), { B: +v }, c.role); K.render(true); K.toast('Заключение по безопасности сохранено');
  };
  K.actions['p-status'] = function (el, e, c) {
    var id = el.getAttribute('data-id'), s = document.getElementById('ps_s').value, p = K.program(id), sc = K.score(p);
    if (sc.stop.length && (s === 'recommended' || s === 'allowed')) { K.toast('Стоп-правило: ' + sc.stop[0]); return; }
    K.setStatus(id, s); K.render(true); K.toast('Статус обновлён');
  };

  /* ================= КАК СЧИТАЕТСЯ БАЛЛ ================= */
  var tmpW = null, openRank = null, exampleId = 'P01';
  function curW() { if (!tmpW) { tmpW = K.weights(); } return tmpW; }
  function rankHTML(c) {
    var W = curW(), saved = K.ranking(), now = K.ranking({ weights: W });
    var prev = {}; saved.forEach(function (r, i) { prev[r.p.id] = i + 1; });
    var sumW = D.criteria.reduce(function (s, x) { return s + (W[x.key] || 0); }, 0);
    var h = '<div class="tw"><table class="tbl"><thead><tr><th>#</th><th>Программа</th><th>Статус</th><th class="c">Балл</th><th class="c">Было</th><th style="min-width:160px">Вклад</th></tr></thead><tbody>';
    now.forEach(function (r, i) {
      var p = r.p, was = saved.filter(function (x) { return x.p.id === p.id; })[0], ch = prev[p.id] - (i + 1), d = r.sc.total - was.sc.total;
      h += '<tr style="cursor:pointer" data-act="rank-open" data-id="' + p.id + '"><td class="num">' + (i + 1) + (ch ? ' <span class="xs" style="color:' + (ch > 0 ? COL.green : COL.rust) + '">' + (ch > 0 ? '▲' + ch : '▼' + (-ch)) + '</span>' : '') + '</td><td><b>' + esc(p.name) + '</b><span class="sub">' + p.id + '</span></td><td>' + U.statusChip(p.status) + '</td>' +
        '<td class="c num"><b>' + K.round1(r.sc.total).toFixed(1) + '</b>' + (Math.abs(d) >= 0.05 ? '<span class="sub" style="color:' + (d > 0 ? COL.green : COL.rust) + '">' + (d > 0 ? '+' : '') + K.round1(d) + '</span>' : '') + '</td><td class="c num muted">' + K.round1(was.sc.total).toFixed(1) + '</td><td>' + K.ui.splitBar(r.sc) + '</td></tr>';
      if (openRank === p.id) { h += '<tr><td colspan="6" style="background:var(--paper)"><div class="tw">' + K.ui.breakdown(p, r.sc) + '</div></td></tr>'; }
    });
    return h + '</tbody></table></div><p class="xs muted" style="margin:.7rem 0 0">Нажмите строку, чтобы увидеть разбор «почему такой балл». Сумма весов: ' + sumW + ' (нормируется автоматически). Страница пересчитывает рейтинг сразу, пока вы двигаете ползунки.</p>';
  }
  K.views.scoring = {
    title: 'Как считается балл',
    render: function (c) {
      tmpW = K.weights();
      var canEdit = K.can(c.role, 'weights.edit'), st = c.st;
      var h = U.head('Откуда берётся балл программы?', 'Десять критериев и открытые веса. Четыре считает компьютер, шесть — люди. Итог подсказывает, но решает куратор.');
      h += '<div class="cols c2" style="margin-bottom:1.1rem"><div class="card"><h3>По какому правилу считаем?</h3>' + K.ui.formulaHTML() + '</div><div class="card"><h3>Кто что оценивает?</h3><div class="whorows">' +
        '<div class="wr"><div class="wr-h"><b>U</b> Использование ' + K.ui.typeTag('auto') + '</div><div class="small">доля ПК с запуском ≥ 5 дней за 30. Если помощник не измеряет, критерий исключается, вес распределяется между остальными</div></div>' +
        '<div class="wr"><div class="wr-h"><b>D</b> Повторы ' + K.ui.typeTag('auto') + '</div><div class="small">доля МО, где есть другая программа того же класса</div></div>' +
        '<div class="wr"><div class="wr-h"><b>V</b> Версии ' + K.ui.typeTag('auto') + '</div><div class="small">доля ПК на актуальной версии; поддержка закончилась → не выше 1</div></div>' +
        '<div class="wr"><div class="wr-h"><b>S</b> Охват ' + K.ui.typeTag('auto') + '</div><div class="small">доля целевых ПК, где программа установлена</div></div>' +
        '<div class="wr"><div class="wr-h"><b>F, I, T, P, N</b> ' + K.ui.typeTag('human') + '</div><div class="small">эксперт центра, 0–5, с пояснением</div></div><div class="wr"><div class="wr-h"><b>B</b> Безопасность ' + K.ui.typeTag('human') + '</div><div class="small">Специалист по безопасности, 0–5; ≤ 1 блокирует рекомендацию</div></div></div></div></div>';
      h += '<div class="card" style="margin-bottom:1.1rem"><h3>Что важнее при оценке?' + (canEdit ? '<span class="sp"></span><span class="chip t-human">редактирует куратор</span>' : '<span class="sp"></span><span class="chip line">только просмотр</span>') + '</h3>' + U.ex('какую долю итогового балла даёт каждый критерий.', 'вы видите, на чём держится оценка, и при желании (куратор) меняете акценты. Каждое изменение остаётся в журнале.', 'Чем правее ползунок, тем важнее критерий. Рейтинг ниже пересчитывается сразу, пока вы двигаете ползунок.') +
        (canEdit ? '' : '<div class="callout ochre" style="margin-bottom:.8rem">Менять веса может <b>куратор центра</b>. Ползунки показывают текущие значения. Чтобы попробовать менять — выберите роль «Куратор центра».</div>') + '<div id="wrows">' +
        D.criteria.map(function (cr) {
          return '<div class="range-row ' + (cr.type === 'auto' ? 'auto' : 'human') + '"><div><b>' + cr.key + '</b> ' + esc(cr.name) + ' ' + K.ui.typeTag(cr.type) + '<div class="xs muted">' + esc(cr.src) + ' · базовый вес ' + cr.w + '</div></div><input type="range" min="0" max="30" step="1" value="' + tmpW[cr.key] + '" data-input="wslide" data-k="' + cr.key + '"' + (canEdit ? '' : ' disabled') + ' aria-label="Вес ' + cr.key + '"><div class="num" style="text-align:right"><b id="wv_' + cr.key + '">' + tmpW[cr.key] + '</b><span class="xs muted" id="wp_' + cr.key + '"></span></div></div>';
        }).join('') + '</div><div class="toolbar" style="margin-top:.9rem"><button class="btn" data-act="w-save"' + (canEdit ? '' : ' disabled') + '>Сохранить веса в журнал</button><button class="btn ghost" data-act="w-base"' + (canEdit ? '' : ' disabled') + '>Вернуть базовые</button><span class="xs muted" id="wsum"></span></div>' +
        '<h4 style="margin-top:1rem;font-size:.9rem">Журнал изменения весов (версия ' + esc(st.weightsVersion) + ')</h4><ul class="timeline">' + st.weightsLog.slice(0, 6).map(function (x) { return '<li><span class="ts">' + U.fmtTs(x.ts) + ' · ' + esc(x.who) + '</span>' + esc(x.text) + '</li>'; }).join('') + '</ul></div>';
      h += '<div class="card"><h3>Как выстроятся программы при этих весах?</h3>' + U.ex('программы от лучшей к худшей по баллу.', 'видно, меняется ли порядок, если сделать важнее другие критерии.', 'Стрелки ▲▼ — на сколько мест программа сдвинулась. Нажмите строку — увидите разбор баллов.') + '<div id="rank">' + rankHTML(c) + '</div></div>';
      return h;
    },
    mount: function () { wsync(); }
  };
  function wsync() {
    var W = curW(), sum = D.criteria.reduce(function (s, x) { return s + (W[x.key] || 0); }, 0);
    D.criteria.forEach(function (cr) { var v = document.getElementById('wv_' + cr.key), p = document.getElementById('wp_' + cr.key); if (v) { v.textContent = W[cr.key]; } if (p) { p.textContent = ' (' + (sum ? Math.round(W[cr.key] / sum * 1000) / 10 : 0) + '%)'; } });
    var s = document.getElementById('wsum'); if (s) { var autoW = 0; D.criteria.forEach(function (x) { if (x.type === 'auto') autoW += W[x.key]; }); s.textContent = 'Сумма весов: ' + sum + '. Автоматика: ' + (sum ? Math.round(autoW / sum * 100) : 0) + '%, человек: ' + (sum ? 100 - Math.round(autoW / sum * 100) : 0) + '%.'; }
  }
  K.actions.wslide = function (el, e, c) { curW()[el.getAttribute('data-k')] = +el.value; wsync(); document.getElementById('rank').innerHTML = rankHTML(c); K.adaptTables(document.getElementById('rank')); };
  K.actions['rank-open'] = function (el, e, c) { var id = el.getAttribute('data-id'); openRank = openRank === id ? null : id; var y = window.scrollY; document.getElementById('rank').innerHTML = rankHTML(c); K.adaptTables(document.getElementById('rank')); window.scrollTo(0, y); };
  K.actions['w-save'] = function (el, e, c) {
    var sum = D.criteria.reduce(function (s, x) { return s + (curW()[x.key] || 0); }, 0);
    if (sum <= 0) { K.toast('Сумма весов должна быть больше нуля'); return; }
    if (K.setWeights(curW(), 'Куратор центра')) { K.render(true); K.toast('Веса сохранены, запись добавлена в журнал'); } else { K.toast('Веса не менялись'); }
  };
  K.actions['w-base'] = function (el, e, c) { K.resetWeights('Куратор центра'); K.render(true); K.toast('Возвращены базовые веса'); };

  /* ================= ДУБЛИ И УСТАРЕВАНИЕ ================= */
  var dTab = 'dups';
  K.views.dups = {
    title: 'Повторы и старые версии',
    render: function (c, args) {
      dTab = args && args[0] ? args[0] : 'dups';
      var scope = c.scope, canDec = K.can(c.role, 'dups.decide');
      var groups = K.dupGroups().filter(function (g) { return !scope || g.mo === scope; });
      var od = K.outdated().filter(function (o) { return !scope || o.mo === scope; });
      var un = K.unsupported().filter(function (u) { return !scope || u.p.installs.some(function (i) { return i.mo === scope; }); });
      var lic = K.licenseRows().filter(function (l) { return !scope || l.p.installs.some(function (i) { return i.mo === scope; }); });
      var h = U.head('Где мы тратим силы зря?', 'Компьютер находит похожие программы в одной больнице, старые версии и программы без поддержки. Что делать — решают эксперт и куратор.');
      var tabs = [['dups', 'Похожие программы', groups.length], ['outdated', 'Старые версии', od.length], ['unsupported', 'Без поддержки', un.length], ['lic', 'Лицензии и активация', lic.length]];
      h += '<div class="tabs">' + tabs.map(function (t) { return '<button type="button" data-act="dtab2" data-t="' + t[0] + '" class="' + (dTab === t[0] ? 'on' : '') + '">' + t[1] + '<span class="n">' + t[2] + '</span></button>'; }).join('') + '</div>';
      if (dTab === 'dups') {
        h += U.ex('больницы, где стоят две и больше программ для одной задачи.', 'за каждую платят и обучают людей. Возможно, одну можно убрать.', 'Это не всегда ошибка, поэтому компьютер только подсказывает, а решение принимает человек.');
        h += '<div class="card flush"><div class="tw"><table class="tbl"><thead><tr><th>Для какой задачи</th><th>Больница</th><th>Программы</th><th class="c">Компьютеров</th><th>Подсказка компьютера</th><th>Решение человека</th></tr></thead><tbody>';
        groups.forEach(function (g) {
          var ps = g.programs.map(function (id) { var p = K.program(id); return { p: p, sc: K.score(p) }; }).sort(function (a, b) { return b.sc.total - a.sc.total; });
          h += '<tr><td><b>' + esc(K.className(g.cls)) + '</b></td><td>' + esc(U.moName(g.mo, false)) + '</td><td>' + ps.map(function (x) { return '<div><a href="#/registry/' + x.p.id + '"><b>' + x.p.id + '</b> ' + esc(x.p.name) + '</a> <span class="xs muted">балл ' + K.round1(x.sc.total).toFixed(0) + '</span></div>'; }).join('') + '</td><td class="c num">' + g.arms + '</td>' +
            '<td class="small">Сильнее по баллу: <b>' + ps[0].p.id + '</b>. Кандидат на вывод: <b>' + ps[ps.length - 1].p.id + '</b>' + (ps[ps.length - 1].p.status === 'phase_out' ? ' (уже выводится)' : '') + '</td><td>' +
            (g.decision ? '<span class="chip t-human">решено</span><span class="sub">' + esc(g.decision.text) + '<br>' + esc(g.decision.who) + ', ' + U.fmtDate(g.decision.date) + '</span>' : '<button class="btn sm" data-act="dup-dec" data-k="' + esc(g.key) + '"' + U.dis(canDec, 'Решение принимают эксперт и куратор') + '>Принять решение</button>') + '</td></tr>';
        });
        h += (groups.length ? '' : '<tr><td colspan="6">' + U.empty('Повторов не найдено') + '</td></tr>') + '</tbody></table></div></div>';
      } else if (dTab === 'outdated') {
        h += U.ex('где на компьютерах стоит версия старее, чем в реестре.', 'старые версии чаще ломаются и опаснее. Обновление выполняет ИТ-служба больницы.', 'Сравниваем версию на компьютере с актуальной в реестре.');
        h += '<div class="card flush"><div class="tw"><table class="tbl"><thead><tr><th>Программа</th><th>Больница</th><th>Стоит</th><th>Свежая</th><th class="c">Компьютеров</th><th>Поддержка</th></tr></thead><tbody>';
        od.forEach(function (o) { h += '<tr><td><a href="#/registry/' + o.p.id + '"><b>' + esc(o.p.name) + '</b></a><span class="sub">' + o.p.id + '</span></td><td>' + esc(U.moName(o.mo)) + '</td><td class="num">' + esc(o.ver) + '</td><td class="num">' + esc(o.latest) + '</td><td class="c num">' + o.arms + '</td><td>' + (o.ended ? '<span class="chip t-warn">закончилась</span>' : '<span class="muted xs">действует</span>') + '</td></tr>'; });
        h += (od.length ? '' : '<tr><td colspan="6">' + U.empty('Устаревших версий нет') + '</td></tr>') + '</tbody></table></div></div>';
      } else if (dTab === 'unsupported') {
        h += '<div class="card flush"><div class="tw"><table class="tbl"><thead><tr><th>Программа</th><th>Поддержка до</th><th>Состояние</th><th class="c">Больниц / ПК</th><th>Статус в реестре</th></tr></thead><tbody>';
        un.forEach(function (u) { h += '<tr><td><a href="#/registry/' + u.p.id + '"><b>' + esc(u.p.name) + '</b></a><span class="sub">' + u.p.id + ' · ' + esc(u.p.vendor) + '</span></td><td class="num">' + u.p.support_until + '</td><td>' + (u.ended ? '<span class="chip t-warn">закончилась</span>' : '<span class="chip st-eval">заканчивается в этом году</span>') + '</td><td class="c num">' + u.p.installs.length + ' / ' + u.arms + '</td><td>' + U.statusChip(u.p.status) + '</td></tr>'; });
        h += (un.length ? '' : '<tr><td colspan="5">' + U.empty('Программ без поддержки нет') + '</td></tr>') + '</tbody></table></div></div>';
      } else {
        h += '<div class="callout ochre" style="margin-bottom:1rem">Статус активации берётся только из данных, которые программа сама публикует в системе. Если их нет, система пишет «не определена» и ничего не угадывает. Юридическую проверку лицензий выполняет больница.</div>';
        h += '<div class="card flush"><div class="tw"><table class="tbl"><thead><tr><th>Программа</th><th>Тип лицензии</th><th>Активация</th><th class="c">Компьютеров</th></tr></thead><tbody>';
        lic.forEach(function (l) { h += '<tr><td><a href="#/registry/' + l.p.id + '">' + esc(l.p.name) + '</a><span class="sub">' + l.p.id + '</span></td><td>' + esc(l.license) + '</td><td>' + (l.act === 'не определена' ? '<span class="chip st-eval">не определена</span>' : '<span class="muted">' + esc(l.act) + '</span>') + '</td><td class="c num">' + l.arms + '</td></tr>'; });
        h += '</tbody></table></div></div>';
      }
      return h;
    }
  };
  K.actions.dtab2 = function (el) { dTab = el.getAttribute('data-t'); location.hash = '#/dups/' + dTab; };
  K.actions['dup-dec'] = function (el) {
    var key = el.getAttribute('data-k'), parts = key.split('|'), g = K.dupGroups().filter(function (x) { return x.key === key; })[0];
    var ps = g.programs.map(function (id) { return K.program(id); });
    K.modal('Решение по похожим программам',
      '<p class="small"><b>' + esc(K.className(parts[0])) + '</b> · ' + esc(U.moName(+parts[1], false)) + '</p><div id="dcf" data-k="' + esc(key) + '"><div class="fld"><label class="f">Решение</label><select id="dd_a" data-req><option value="">— выберите —</option>' +
      ps.map(function (p) { return '<option value="keep:' + p.id + '">Оставить ' + p.id + ', остальные вывести из МО</option>'; }).join('') + '<option value="both">Оставить обе: разное назначение (обосновать)</option><option value="study">Нужна дополнительная проверка</option></select><div class="err">Выберите решение</div></div>' +
      '<div class="fld"><label class="f">Обоснование</label><textarea id="dd_t" data-req data-min="8" style="min-height:64px"></textarea><div class="err">Минимум 8 символов</div></div></div>',
      '<button class="btn ghost" data-act="close">Отмена</button><button class="btn" data-act="dup-dec-go">Записать решение</button>');
  };
  K.actions['dup-dec-go'] = function (el, e, c) {
    var f = document.getElementById('dcf'); if (!K.validate(f)) return;
    var a = document.getElementById('dd_a'), txt = a.options[a.selectedIndex].text + '. ' + document.getElementById('dd_t').value.trim();
    var st = K.state(); st.dupDecisions[f.getAttribute('data-k')] = { text: txt, who: K.ROLES[c.role].name, date: D.meta.today };
    K.log('human', K.ROLES[c.role].name, 'Решение по повтору', f.getAttribute('data-k').replace('|', ' · МО '), txt); K.save();
    K.closeModal(); K.render(true); K.toast('Решение записано в журнал');
  };
})();
