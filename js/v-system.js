/* Система: помощники и покрытие, роли и права, журнал аудита, отчёты */
(function () {
  var K = window.AKCK, D = K.D, esc = K.esc, U = K.ui, COL = K.charts.COL;

  /* ================= АГЕНТЫ И ПОКРЫТИЕ ================= */
  var AG_LAB = { ok: ['на связи', 'st-rec'], stale: ['давно не выходил', 'st-eval'], offline: ['нет связи', 't-warn'] };
  K.views.agents = {
    title: 'Компьютеры в больницах',
    render: function (c) {
      var scope = c.scope, mos = D.mos.filter(function (m) { return !scope || m.id === scope; });
      var arms = 0, ag = 0, off = 0, old = 0;
      mos.forEach(function (m) { arms += m.arms_total; ag += m.arms_agent; var s = K.agentState(m); if (s.state !== 'ok') off++; if (s.outdated) old++; });
      var canQ = K.can(c.role, 'agents.query');
      var h = U.head('На всех ли компьютерах работает помощник?', 'Помощник — маленькая программа на ПК. Раз в сутки она передаёт только список установленных программ.');
      h += U.ex('в каждой больнице: сколько компьютеров подключено и когда помощник выходил на связь.', 'пока помощник молчит, мы не знаем, какие программы там стоят. Если он давно не отвечал — позвоните в ИТ-службу больницы.', 'Зелёный значок — на связи, жёлтый — давно не выходил, красный — нет связи. Полоса — доля подключённых компьютеров.');
      h += '<div class="kpis k4">' + [['Больниц', mos.length, ''], ['ПК под наблюдением', ag + ' из ' + arms, 'охват ' + K.pct(arms ? ag / arms : 0)], ['Без связи > 24 ч', off, off ? 'требует внимания' : 'всё в порядке'], ['Помощник старой версии', old, 'свежая: ' + D.meta.latestAgent]].map(function (k) { return '<div class="kpi"><div class="l">' + k[0] + '</div><div class="v num">' + k[1] + '</div><div class="s">' + k[2] + '</div></div>'; }).join('') + '</div>';
      h += '<div class="callout ochre" style="margin:1rem 0"><b>Честная граница.</b> Видим только: название программы, версию, кто выпустил, когда поставлена, номер компьютера. <b>Не видим:</b> базы данных, данные пациентов, документы и экран. Это ограничение зашито в самом помощнике.</div>';
      h += '<div class="card flush"><div class="tw"><table class="tbl"><thead><tr><th>Больница</th><th>Район</th><th style="min-width:150px">Под наблюдением</th><th>Версия помощника</th><th>Последний контакт</th><th>Состояние</th><th></th></tr></thead><tbody>';
      mos.forEach(function (m) {
        var s = K.agentState(m), lab = AG_LAB[s.state], share = m.arms_agent / m.arms_total;
        h += '<tr><td><b>' + esc(m.short) + '</b><span class="sub">' + esc(m.type) + '</span></td><td>' + esc(K.district(m.district).name) + '</td><td><div style="display:flex;gap:.5rem;align-items:center"><span class="num xs" style="width:5.5em">' + m.arms_agent + ' / ' + m.arms_total + '</span><div class="bar"><i style="width:' + Math.round(share * 100) + '%"></i></div></div></td>' +
          '<td class="num">' + esc(m.agent_ver) + (s.outdated ? ' <span class="chip st-eval">старая</span>' : '') + '</td><td class="num">' + U.fmtTs(m.last) + '<span class="sub">' + (s.hours < 48 ? s.hours + ' ч назад' : Math.round(s.hours / 24) + ' сут. назад') + '</span></td><td><span class="chip ' + lab[1] + '">' + lab[0] + '</span></td>' +
          '<td>' + (canQ ? '<button class="btn sm ghost" data-act="ag-query" data-id="' + m.id + '">Внеплановый опрос</button>' : '') + '</td></tr>';
      });
      h += '</tbody></table></div></div>';
      if (!canQ) { h += '<p class="xs muted" style="margin:.6rem 0 1rem">Внеплановый опрос может запросить только администратор системы.</p>'; }
      h += '<div class="cols c2" style="margin-top:1.1rem"><div class="card"><h3>Что помощник записывает?</h3><ul class="plain">' + D.agentCollects.map(function (x) { return '<li><b>' + esc(x[0]) + '</b><span class="muted small"> — ' + esc(x[1]) + '</span></li>'; }).join('') + '</ul></div>' +
        '<div class="card" style="box-shadow:5px 5px 0 var(--coral)"><h3>Чего помощник не делает?</h3><ul class="plain">' + D.agentNot.map(function (x) { return '<li><b>' + esc(x[0]) + '</b><span class="muted small"> — ' + esc(x[1]) + '</span></li>'; }).join('') + '</ul></div></div>';
      // журнал
      var log = c.st.agentQueries.map(function (q) { return [q.ts, q.mo, 'ok', 'Запрошен внеплановый опрос (' + q.who + '). Помощник ответит при следующем сеансе связи']; }).concat(D.agentLog).filter(function (x) { return !scope || x[1] === scope; });
      h += '<div class="card" style="margin-top:1.1rem"><h3>Что происходило с помощниками?</h3><ul class="timeline">' + log.slice(0, 14).map(function (x) {
        return '<li><span class="ts">' + U.fmtTs(x[0]) + ' · ' + esc(U.moName(x[1])) + '</span><span class="dot-' + x[2] + '"></span>' + esc(x[3]) + '</li>'; }).join('') + '</ul></div>';
      return h;
    }
  };
  K.actions['ag-query'] = function (el, e, c) {
    var id = +el.getAttribute('data-id'), st = K.state();
    st.agentQueries.unshift({ ts: K.nowStamp(), mo: id, who: K.ROLES[c.role].name });
    K.log('human', K.ROLES[c.role].name, 'Внеплановый опрос помощника', U.moName(id), 'Запрос поставлен в очередь, ответ придёт при следующем сеансе связи');
    K.save(); K.render(true); K.toast('Запрос поставлен в очередь: ' + U.moName(id));
  };

  /* ================= РОЛИ И ПРАВА ================= */
  var ACT_LAB = {
    'discovery.act': 'Подтвердить, отклонить или объединить находку', 'request.create': 'Подать заявку на потребность', 'request.confirm': 'Подтвердить заявку врача',
    'request.dup': 'Решить вопрос «повтор / не повтор» по заявке', 'request.expert': 'Экспертная оценка заявки', 'request.ib': 'Заключение по безопасности по заявке', 'request.decide': 'Итоговое решение по заявке',
    'weights.edit': 'Менять важность критериев', 'wish.add': 'Добавить пожелание', 'wish.vote': 'Голосовать за пожелание', 'wish.triage': 'Разбирать пожелания',
    'dups.decide': 'Решение по похожим программам', 'agents.query': 'Запросить внеплановый опрос помощника', 'registry.expert': 'Вносить экспертные оценки в реестр', 'registry.ib': 'Вносить заключение по безопасности в реестр'
  };
  var ACC_LAB = { full: ['полный', 'st-rec'], own: ['своя МО', 'st-ok'], read: ['просмотр', 'line'] };
  K.views.roles = {
    title: 'Кто что может',
    render: function (c) {
      var h = U.head('Кто за что отвечает?', 'Семь ролей. Компьютер собирает и считает, человек подтверждает и решает. Ваша роль подсвечена.');
      h += '<div class="cols c3" style="margin-bottom:1.1rem">' + K.ROLE_ORDER.map(function (r) {
        var R = K.ROLES[r]; return '<div class="card' + (r === c.role ? ' me' : '') + '"><h3>' + esc(R.name) + (r === c.role ? '<span class="sp"></span><span class="chip st-rec">вы здесь</span>' : '') + '</h3><p class="small muted" style="margin:0 0 .4rem">' + esc(R.who) + '</p><p class="small" style="margin:0">' + esc(R.does) + '</p></div>'; }).join('') + '</div>';
      h += '<div class="card flush" style="margin-bottom:1.1rem"><div class="card-h"><h3>Кому какие разделы открыты?</h3></div>' + U.ex('таблица: роли по столбцам, разделы по строкам.', 'вы видите, к чему у вас доступ и кто может помочь с остальным.', 'Значки: «полный» — можно всё, «своя МО» — только по своей больнице, «просмотр» — только смотреть, прочерк — закрыто.') + '<div class="tw"><table class="tbl matrix"><thead><tr><th>Раздел</th>' + K.ROLE_ORDER.map(function (r) { return '<th class="c' + (r === c.role ? ' me' : '') + '">' + esc(K.ROLES[r].name.replace('Эксперт центра компетенций', 'Эксперт ЦК').replace('Наблюдатель управления здравоохранения', 'Наблюдатель')) + '</th>'; }).join('') + '</tr></thead><tbody>';
      K.SCREENS.forEach(function (s) {
        h += '<tr><td><b>' + esc(s.title) + '</b>' + (s.auto ? ' <span class="chip t-auto">авто</span>' : '') + '</td>' + K.ROLE_ORDER.map(function (r) { var a = s.access[r], l = a ? ACC_LAB[a] : null; return '<td class="c' + (r === c.role ? ' me' : '') + '">' + (l ? '<span class="chip ' + l[1] + '">' + l[0] + '</span>' : '<span class="muted">—</span>') + '</td>'; }).join('') + '</tr>';
      });
      h += '</tbody></table></div></div>';
      h += '<div class="card flush" style="margin-bottom:1.1rem"><div class="card-h"><h3>Кто что решает?</h3></div>' + U.ex('какое действие какой роли доступно.', 'понятно, к кому идти с конкретным вопросом.', 'Точка в столбце — роль может выполнять это действие.') + '<div class="tw"><table class="tbl matrix"><thead><tr><th>Действие</th>' + K.ROLE_ORDER.map(function (r) { return '<th class="c' + (r === c.role ? ' me' : '') + '">' + esc(K.ROLES[r].name.split(' ')[0]) + '</th>'; }).join('') + '</tr></thead><tbody>';
      Object.keys(K.ACTIONS).forEach(function (a) {
        h += '<tr><td>' + esc(ACT_LAB[a] || a) + '</td>' + K.ROLE_ORDER.map(function (r) { return '<td class="c' + (r === c.role ? ' me' : '') + '">' + (K.can(r, a) ? '<span class="tick">●</span>' : '<span class="muted">·</span>') + '</td>'; }).join('') + '</tr>';
      });
      h += '</tbody></table></div></div>';
      h += '<div class="cols c2"><div class="card" style="box-shadow:5px 5px 0 var(--cy)"><h3>Что делает компьютер <span class="chip t-auto">компьютер</span></h3><ul class="plain"><li>Раз в сутки записывает список программ с компьютеров из перечня наблюдения</li><li>Сопоставляет найденное с реестром и перечнем</li><li>Находит похожие программы и старые версии</li><li>Проверяет новую заявку на повторы по классу и ключевым словам</li><li>Пересчитывает четыре критерия оценки: U, D, V, S</li><li>Ведёт журнал и показывает, где помощник на связи</li></ul></div>' +
        '<div class="card" style="box-shadow:5px 5px 0 var(--sun)"><h3>Что решает человек <span class="chip t-human">человек</span></h3><ul class="plain"><li>Подтверждает или отклоняет находку, подаёт заявку</li><li>Ставит оценки (F, I, T, P, N) и заключение по безопасности (B)</li><li>Решает, повтор это или нет</li><li>Принимает итоговое решение: в реестр, закрыть существующей программой, отказать</li><li>Утверждает важность критериев и меняет статус программы</li><li>Администратор следит за помощниками, но по программам не решает</li></ul></div></div>';
      return h;
    }
  };

  /* ================= ЖУРНАЛ АУДИТА ================= */
  var aKind = '', aQ = '';
  K.views.audit = {
    title: 'Журнал действий',
    render: function (c) {
      var rows = c.st.audit.filter(function (a) { return (!aKind || a.kind === aKind) && (!aQ || (a.who + a.action + a.obj + a.text).toLowerCase().indexOf(aQ.toLowerCase()) >= 0); });
      var h = U.head('Кто и что сделал?', 'Каждое действие записано с временем и автором. Записи нельзя править или удалять.');
      h += U.ex('все действия компьютера и людей по порядку, свежие сверху.', 'если возник вопрос «кто это решил и когда» — ответ здесь.');
      h += '<div class="toolbar"><input type="search" id="aq" placeholder="Найти по слову, автору, номеру" value="' + esc(aQ) + '" data-input="afilter"><select id="ak" data-change="afilter"><option value="">Все записи</option><option value="auto"' + (aKind === 'auto' ? ' selected' : '') + '>Только компьютер</option><option value="human"' + (aKind === 'human' ? ' selected' : '') + '>Только человек</option></select><span class="xs muted">записей: ' + rows.length + '</span></div>';
      h += '<div class="card flush"><div class="tw"><table class="tbl"><thead><tr><th>Время</th><th>Кто</th><th>Действие</th><th>Объект</th><th>Подробности</th></tr></thead><tbody>';
      rows.slice(0, 200).forEach(function (a) { h += '<tr><td class="num nowrap">' + U.fmtTs(a.ts) + '</td><td>' + U.kindChip(a.kind) + ' ' + esc(a.who) + '</td><td>' + esc(a.action) + '</td><td class="small">' + esc(a.obj) + '</td><td class="small muted">' + esc(a.text) + '</td></tr>'; });
      return h + (rows.length ? '' : '<tr><td colspan="5">' + U.empty('Записей не найдено') + '</td></tr>') + '</tbody></table></div></div>';
    }
  };
  K.actions.afilter = function () {
    var q = document.getElementById('aq'), pos = q.selectionStart, had = document.activeElement === q;
    aQ = q.value; aKind = document.getElementById('ak').value; K.render(true);
    if (had) { var n = document.getElementById('aq'); n.focus(); n.setSelectionRange(pos, pos); }
  };

  /* ================= ОТЧЁТЫ ================= */
  var rep = 'summary';
  function stageLabel(id) { var s = K.STAGES.filter(function (x) { return x.id === id; })[0]; return s ? s.label : id; }
  var REPORTS = {
    summary: { title: 'Сводка для управления здравоохранения', desc: 'Ключевые показатели по области: охват наблюдением, реестр, заявки, повторы.',
      build: function (c) {
        var k = K.kpi(c.scope), rows = [
          ['Больниц под наблюдением', k.mos, ''], ['Компьютеров всего', k.armsT, ''], ['Компьютеров под наблюдением', k.armsA, K.pct(k.armsT ? k.armsA / k.armsT : 0) + ' от всех компьютеров'],
          ['Программ в реестре', k.programs, '']].concat(Object.keys(K.STATUS).map(function (s) { return ['  из них «' + K.STATUS[s].label + '»', k.counts[s] || 0, '']; })).concat([
          ['Найдено без заявки', k.noReq, 'ждут решения ответственного'], ['Заявок в работе', k.reqs, ''], ['Случаев повтора', k.dups, 'затронуто компьютеров: ' + k.dupArms], ['Старых версий', k.outdated, 'затронуто компьютеров: ' + k.outdatedArms]]);
        return { cols: ['Показатель', 'Значение', 'Комментарий'], rows: rows };
      } },
    registry: { title: 'Реестр программ с баллами', desc: 'Все программы с баллом, вкладом компьютера и людей, статусом.',
      build: function (c) {
        var rows = K.ranking().map(function (r) { var p = r.p, sc = r.sc, ar = 0, ver = 0; p.installs.forEach(function (i) { ar += i.arms; if (i.ver === p.latest) ver += i.arms; });
          return [p.id, p.name, K.className(p.cls), K.STATUS[p.status].label, K.round1(sc.total).toFixed(1) + (sc.partial ? ' (предв.)' : ''), K.round1(sc.autoPart).toFixed(1), K.round1(sc.expertPart).toFixed(1), p.installs.length, ar, ar ? K.pct(ver / ar) : '—']; });
        return { cols: ['Код', 'Программа', 'Класс', 'Статус', 'Балл', 'Вклад компьютера', 'Вклад людей', 'Больниц', 'ПК', 'Свежая версия'], rows: rows };
      } },
    dups: { title: 'Повторы и старые версии', desc: 'Похожие программы и старые версии по больницам.',
      build: function (c) {
        var rows = [];
        K.dupGroups().filter(function (g) { return !c.scope || g.mo === c.scope; }).forEach(function (g) { rows.push(['Повтор по назначению', U.moName(g.mo, false), K.className(g.cls) + ': ' + g.programs.join(', '), g.arms, g.decision ? 'Решено: ' + g.decision.text : 'Решения нет']); });
        K.outdated().filter(function (o) { return !c.scope || o.mo === c.scope; }).forEach(function (o) { rows.push(['Старая версия', U.moName(o.mo, false), o.p.name + ' ' + o.ver + ' (актуальная ' + o.latest + ')', o.arms, o.ended ? 'Поддержка закончилась' : 'Поддержка действует']); });
        return { cols: ['Тип', 'Больница', 'Описание', 'ПК', 'Примечание'], rows: rows };
      } },
    requests: { title: 'Заявки по этапам', desc: 'Все заявки с текущим этапом и итогом.',
      build: function (c) {
        var rows = c.st.requests.filter(function (r) { return !c.scope || r.mo === c.scope; }).map(function (r) { return [r.id, r.title, U.moName(r.mo, false), r.type === 'discovered' ? 'по обнаружению' : 'по потребности', stageLabel(r.stage), r.outcome ? K.OUTCOME[r.outcome] : '—', U.fmtDate(r.created)]; });
        return { cols: ['Номер', 'Название', 'Больница', 'Вход', 'Этап', 'Итог', 'Подана'], rows: rows };
      } }
  };
  function repData(c) { var d = REPORTS[rep].build(c); d.title = REPORTS[rep].title; return d; }
  K.views.reports = {
    title: 'Отчёты',
    render: function (c) {
      var d = repData(c);
      var h = U.head('Какие цифры принести на совещание?', 'Таблицы собираются сами из текущих данных. Можно распечатать или скачать в Excel (файл CSV).', '');
      if (c.scope) { h += U.lockNote('Отчёты ограничены вашей организацией: <b>' + esc(U.moName(c.mo, false)) + '</b>.'); }
      h += '<div class="tabs">' + Object.keys(REPORTS).map(function (k) { return '<button type="button" data-act="rep-tab" data-r="' + k + '" class="' + (rep === k ? 'on' : '') + '">' + esc(REPORTS[k].title) + '</button>'; }).join('') + '</div>';
      h += '<div class="card print-area"><div class="card-h"><div><h3>' + esc(d.title) + '</h3><p class="small muted" style="margin:.2rem 0 0">' + esc(REPORTS[rep].desc) + ' Сформирован ' + U.fmtDate(D.meta.today) + (c.scope ? ', ' + esc(U.moName(c.mo, false)) : ', ' + D.meta.region) + '. <b>Данные демонстрационные.</b></p></div><span class="sp"></span><div class="no-print" style="display:flex;gap:.5rem"><button class="btn ghost sm" data-act="rep-csv">Скачать CSV</button><button class="btn sm" data-act="rep-print">Печать</button></div></div>';
      h += '<div class="tw"><table class="tbl"><thead><tr>' + d.cols.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + d.rows.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + (d.rows.length ? '' : '<tr><td colspan="' + d.cols.length + '">' + U.empty('Нет данных') + '</td></tr>') + '</tbody></table></div></div>';
      return h;
    }
  };
  K.actions['rep-tab'] = function (el) { rep = el.getAttribute('data-r'); K.render(true); };
  K.actions['rep-print'] = function () { window.print(); };
  K.actions['rep-csv'] = function (el, e, c) {
    var d = repData(c);
    function q(x) { return '"' + String(x).replace(/"/g, '""') + '"'; }
    var csv = '\uFEFF' + [d.cols].concat(d.rows).map(function (r) { return r.map(q).join(';'); }).join('\r\n');
    try {
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'otchet_' + rep + '_' + D.meta.today + '.csv'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      K.log('human', K.ROLES[c.role].name, 'Выгружен отчёт CSV', d.title, ''); K.toast('Файл CSV сформирован');
    } catch (err) { K.toast('Не удалось сформировать файл'); }
  };
})();
