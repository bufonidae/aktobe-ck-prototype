/* Рабочие экраны: Обнаружения, Заявки (список, карточка, подача), Пожелания */
(function () {
  var K = window.AKCK, D = K.D, esc = K.esc, U = K.ui, COL = K.charts.COL;
  var DEPTS = ['Терапия', 'Хирургия', 'Педиатрия', 'Акушерство и гинекология', 'Неонатология', 'Травматология', 'Лаборатория', 'Лучевая диагностика', 'Функциональная диагностика', 'Реанимация', 'Регистратура', 'Аптека', 'Стоматология', 'Профилактика и эпидемиология', 'Администрация', 'Другое'];
  function deptOpts(sel) { return '<option value="">— выберите —</option>' + DEPTS.map(function (d) { return '<option' + (d === sel ? ' selected' : '') + '>' + d + '</option>'; }).join(''); }
  function clsOpts(sel, withNone) {
    var h = withNone ? '<option value="">Не знаю / нет подходящего</option>' : '';
    Object.keys(D.classes).forEach(function (k) { h += '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(D.classes[k]) + '</option>'; });
    return h;
  }
  function progOpts(sel) {
    return K.programs().slice().sort(function (a, b) { return a.id < b.id ? -1 : 1; }).map(function (p) { return '<option value="' + p.id + '"' + (p.id === sel ? ' selected' : '') + '>' + p.id + ' · ' + esc(p.name) + '</option>'; }).join('');
  }
  var DISC_STATUS = {
    no_request: ['Заявка не подана', 't-warn'], request_filed: ['Заявка подана', 't-human'], merged: ['Объединено с реестром', 'st-ok'], out_of_scope: ['Вне реестра', 't-neutral']
  };
  var TYPE_LBL = { discovered: 'Обнаружено помощником', need: 'Потребность' };
  var discTab = 'no_request';

  /* ================= ОБНАРУЖЕНИЯ ================= */
  K.views.discoveries = {
    title: 'Найденные программы',
    render: function (c) {
      var all = c.st.discoveries.filter(function (d) { return !c.scope || d.mo === c.scope; });
      var cnt = { no_request: 0, request_filed: 0, merged: 0, out_of_scope: 0 }; all.forEach(function (d) { cnt[d.status]++; });
      var f = document.getElementById('dq') ? document.getElementById('dq').value.toLowerCase() : '';
      var list = all.filter(function (d) { return (discTab === 'all' || d.status === discTab) && (!f || (d.name + d.publisher + U.moName(d.mo)).toLowerCase().indexOf(f) >= 0); });
      var canAct = K.can(c.role, 'discovery.act');
      var h = U.head('Какие программы нашли и что с ними делать?', 'Компьютер нашёл их в больницах. Решает человек: подать заявку, объединить с известной или отклонить.');
      h += U.ex('программы, которые помощник нашёл на компьютерах, и на скольких именно.', 'нужная врачам программа попадёт в реестр после вашей заявки; случайную — отклоните.', 'Слева — что нашёл компьютер: название, версия, число ПК. Последний столбец — ваше решение. Содержимое баз и данные пациентов помощник не передаёт.');
      if (!canAct) { h += U.lockNote('Вы только смотрите. Решение по находкам принимает <b>ответственный в больнице</b> (по своей больнице).'); }
      var tabs = [['no_request', 'Ждут решения'], ['request_filed', 'Заявка подана'], ['merged', 'Объединено'], ['out_of_scope', 'Вне реестра'], ['all', 'Все']];
      h += '<div class="tabs">' + tabs.map(function (t) { return '<button type="button" data-act="dtab" data-t="' + t[0] + '" class="' + (discTab === t[0] ? 'on' : '') + '">' + t[1] + '<span class="n">' + (t[0] === 'all' ? all.length : cnt[t[0]]) + '</span></button>'; }).join('') + '</div>';
      h += '<div class="toolbar"><input type="search" id="dq" placeholder="Найти по названию, издателю, больнице" value="' + esc(f) + '" data-input="dfilter"></div>';
      h += '<div class="card flush"><div class="tw"><table class="tbl"><thead><tr><th>Программа</th><th>Больница</th><th class="c">Компьютеров</th><th>Когда нашли</th><th>Похожая в реестре</th><th>Статус</th><th>Ваше решение</th></tr></thead><tbody>';
      if (!list.length) { h += '<tr><td colspan="7">' + U.empty('В этой вкладке пока ничего нет') + '</td></tr>'; }
      list.forEach(function (d) {
        var st = DISC_STATUS[d.status], mt = d.match ? K.program(d.match) : null;
        var verWarn = mt && K.cmpVer(d.ver, mt.latest) < 0 ? ' <span class="chip t-warn" title="Актуальная: ' + esc(mt.latest) + '">версия ниже ' + esc(mt.latest) + '</span>' : '';
        h += '<tr><td><b>' + esc(d.name) + '</b> <span class="num">' + esc(d.ver) + '</span>' + verWarn + '<span class="sub">' + esc(d.publisher) + '</span><span class="mono">' + esc(d.path) + '</span>' + (d.ib ? '<span class="chip t-warn" style="margin-top:.3rem">Безопасность: программа удалённого доступа</span>' : '') + '</td>' +
          '<td>' + esc(U.moName(d.mo)) + '</td><td class="c num">' + d.arms + '</td>' +
          '<td class="num xs">' + U.fmtDate(d.first) + '<span class="sub">последний раз: ' + U.fmtDate(d.last) + '</span></td>' +
          '<td>' + (mt ? '<a href="#/registry/' + mt.id + '"><b>' + mt.id + '</b> ' + esc(mt.name) + '</a><span class="sub">совпадение ' + Math.round(d.conf * 100) + '%: ' + esc(d.why) + '</span>' : '<span class="chip t-neutral">нет в реестре</span><span class="sub">' + esc(d.why) + '</span>') + '</td>' +
          '<td><span class="chip ' + st[1] + '">' + st[0] + '</span>' + (d.req ? '<span class="sub"><a href="#/requests/' + encodeURIComponent(d.req) + '">' + esc(d.req) + '</a></span>' : '') + (d.decision ? '<span class="sub">' + esc(d.decision) + '</span>' : '') + '</td>' +
          '<td>' + (d.status === 'no_request' ? '<div class="rowact">' +
            '<button class="btn sm" data-act="d-file" data-id="' + d.id + '"' + U.dis(canAct, 'Решение принимает ответственный МО') + '>Подать заявку</button>' +
            '<button class="btn sm ghost" data-act="d-merge" data-id="' + d.id + '"' + U.dis(canAct, 'Решение принимает ответственный МО') + '>Объединить</button>' +
            '<button class="btn sm danger" data-act="d-reject" data-id="' + d.id + '"' + U.dis(canAct, 'Решение принимает ответственный МО') + '>Отклонить</button></div>' : '<span class="muted xs">решение принято</span>') + '</td></tr>';
      });
      return h + '</tbody></table></div></div>';
    }
  };
  K.actions.dtab = function (el) { discTab = el.getAttribute('data-t'); K.render(true); };
  K.actions.dfilter = function () { var v = document.getElementById('dq').value, pos = document.getElementById('dq').selectionStart; K.render(true); var e = document.getElementById('dq'); if (e) { e.focus(); e.setSelectionRange(pos, pos); } };
  function findDisc(id) { var r = null; K.state().discoveries.forEach(function (d) { if (d.id === id) r = d; }); return r; }

  K.actions['d-file'] = function (el, e, c) {
    var d = findDisc(el.getAttribute('data-id')), mt = d.match ? K.program(d.match) : null;
    K.modal('Подать заявку на обнаруженную программу',
      '<div class="callout" style="margin-bottom:1rem"><b>' + esc(d.name) + ' ' + esc(d.ver) + '</b><span class="sub">' + esc(d.publisher) + ' · ' + esc(U.moName(d.mo, false)) + ' · ПК: ' + d.arms + '</span></div>' +
      '<div data-form="d-file-go" id="dfform" data-id="' + d.id + '">' +
      '<div class="fld"><label class="f">Отделение, где используется</label><select data-req id="ff_dept">' + deptOpts('') + '</select><div class="err">Выберите отделение</div></div>' +
      '<div class="fld"><label class="f">Класс программы</label><select id="ff_cls">' + clsOpts(mt ? mt.cls : 'OTHER', false) + '</select><div class="hint">Подсказка компьютера; можно изменить.</div></div>' +
      '<div class="fld"><label class="f">Как часто используется</label><select id="ff_freq"><option>ежедневно</option><option>еженедельно</option><option>по мере необходимости</option></select></div>' +
      '<div class="fld"><label class="f">Комментарий (для чего программа нужна врачам)</label><textarea id="ff_note" data-req data-min="10" placeholder="Например: используется врачами отделения для ..."></textarea><div class="err">Напишите не менее 10 символов</div></div></div>',
      '<button class="btn ghost" data-act="close">Отмена</button><button class="btn" data-act="d-file-submit">Подать заявку</button>');
  };
  K.actions['d-file-submit'] = function (el, e, c) {
    var f = document.getElementById('dfform'); if (!K.validate(f)) return;
    var req = K.discoveryAction(f.getAttribute('data-id'), 'file', { dept: document.getElementById('ff_dept').value, cls: document.getElementById('ff_cls').value, freq: document.getElementById('ff_freq').value, note: document.getElementById('ff_note').value.trim() }, c.role, c.mo);
    K.closeModal(); K.render(true);
    if (req) { K.toast('Заявка ' + req.id + ' подана. ' + (req.stage === 'dup' ? 'Автоматика нашла возможные повторы.' : 'Повторов нет, заявка передана эксперту.')); }
  };
  K.actions['d-reject'] = function (el) {
    var d = findDisc(el.getAttribute('data-id'));
    K.modal('Отклонить: не относится к реестру',
      '<div class="callout" style="margin-bottom:1rem"><b>' + esc(d.name) + ' ' + esc(d.ver) + '</b><span class="sub">' + esc(U.moName(d.mo, false)) + '</span></div>' +
      '<div id="rjform" data-id="' + d.id + '"><div class="fld"><label class="f">Причина</label><select data-req id="rj_r"><option value="">— выберите —</option><option>Не относится к медицинским информационным системам</option><option>Служебное ПО ИТ-отдела</option><option>Тестовая установка, будет удалена</option><option>Личное ПО сотрудника</option><option>Другое (указать в комментарии)</option></select><div class="err">Выберите причину</div></div>' +
      '<div class="fld"><label class="f">Комментарий</label><textarea id="rj_c" placeholder="Необязательно"></textarea></div></div>',
      '<button class="btn ghost" data-act="close">Отмена</button><button class="btn danger" data-act="d-reject-go">Отклонить</button>');
  };
  K.actions['d-reject-go'] = function (el, e, c) {
    var f = document.getElementById('rjform'); if (!K.validate(f)) return;
    var r = document.getElementById('rj_r').value, cm = document.getElementById('rj_c').value.trim();
    if (/Другое/.test(r) && cm.length < 5) { f.querySelector('#rj_c').focus(); K.toast('Для «Другое» напишите комментарий'); return; }
    K.discoveryAction(f.getAttribute('data-id'), 'reject', { reason: r + (cm ? ' (' + cm + ')' : '') }, c.role, c.mo);
    K.closeModal(); K.render(true); K.toast('Обнаружение отклонено, решение записано в журнал');
  };
  K.actions['d-merge'] = function (el) {
    var d = findDisc(el.getAttribute('data-id'));
    K.modal('Объединить с существующей программой реестра',
      '<div class="callout" style="margin-bottom:1rem"><b>' + esc(d.name) + ' ' + esc(d.ver) + '</b><span class="sub">' + esc(U.moName(d.mo, false)) + '</span></div>' +
      '<div id="mgform" data-id="' + d.id + '"><div class="fld"><label class="f">Программа в реестре</label><select data-req id="mg_p"><option value="">— выберите —</option>' + progOpts(d.match) + '</select><div class="err">Выберите программу</div><div class="hint">Подставлено автоматическое предложение, если оно есть. Проверьте его.</div></div></div>',
      '<button class="btn ghost" data-act="close">Отмена</button><button class="btn" data-act="d-merge-go">Объединить</button>');
  };
  K.actions['d-merge-go'] = function (el, e, c) {
    var f = document.getElementById('mgform'); if (!K.validate(f)) return;
    K.discoveryAction(f.getAttribute('data-id'), 'merge', { program: document.getElementById('mg_p').value }, c.role, c.mo);
    K.closeModal(); K.render(true); K.toast('Обнаружение объединено с программой реестра');
  };

  /* ================= ЗАЯВКИ ================= */
  var reqView = 'kanban', reqType = '', reqMine = false;
  function reqScope(c) { return c.st.requests.filter(function (r) { return !c.scope || r.mo === c.scope; }); }
  function myStage(role) { return { mo_resp: ['new'], expert: ['dup', 'expert'], ib: ['ib'], curator: ['curator'] }[role] || []; }

  K.views.requests = {
    title: 'Заявки',
    render: function (c) {
      var list = reqScope(c).filter(function (r) { return (!reqType || r.type === reqType) && (!reqMine || myStage(c.role).indexOf(r.stage) >= 0); });
      var canNew = K.can(c.role, 'request.create');
      var h = U.head('Где мои заявки и что с ними?', 'Путь заявки: подтвердили, проверили повторы, оценили, проверили безопасность, решили.',
        canNew ? '<a class="btn" href="#/requests/new">+ Подать заявку</a>' : '<button class="btn" disabled title="Подают врач и ответственный МО">+ Подать заявку</button>');
      h += U.ex('все заявки по этапам пути.', 'видно, где застряла заявка и кто сейчас должен действовать.', 'Колонки идут слева направо — это этапы. Карточка — заявка, нажмите, чтобы открыть. Голубая рамка — шаг делает компьютер, жёлтая — человек.');
      h += '<div class="toolbar"><div class="tabs" style="margin:0;border:0"><button type="button" class="' + (reqView === 'kanban' ? 'on' : '') + '" data-act="rview" data-v="kanban">По этапам</button><button type="button" class="' + (reqView === 'list' ? 'on' : '') + '" data-act="rview" data-v="list">Список</button></div>' +
        '<select data-change="rtype"><option value="">Все типы</option><option value="discovered"' + (reqType === 'discovered' ? ' selected' : '') + '>Обнаружено помощником</option><option value="need"' + (reqType === 'need' ? ' selected' : '') + '>Потребность</option></select>' +
        (myStage(c.role).length ? '<label class="chk"><input type="checkbox" data-change="rmine"' + (reqMine ? ' checked' : '') + '> Только то, что ждёт меня</label>' : '') + '<span class="sp" style="flex:1"></span><span class="chip t-auto">компьютер</span><span class="chip t-human">человек</span></div>';
      if (reqView === 'kanban') {
        h += '<div class="kanban">' + K.STAGES.map(function (s) {
          var cards = list.filter(function (r) { return r.stage === s.id; });
          return '<div class="kcol"><h4>' + esc(s.label) + '<span class="n num">' + cards.length + '</span></h4><div class="hint2">' + esc(s.hint) + '</div>' + (cards.length ? cards.map(function (r) {
            return '<a class="kcard' + (s.who === 'human' ? ' h' : '') + (r.prio === 'high' ? ' prio-high' : '') + '" href="#/requests/' + encodeURIComponent(r.id) + '" style="display:block;text-decoration:none;color:inherit"><span class="id">' + esc(r.id) + '</span><b>' + esc(r.title) + '</b><div class="m"><span class="chip line">' + esc(U.moName(r.mo)) + '</span>' + (r.type === 'discovered' ? '<span class="chip t-auto">из обнаружения</span>' : '') + (r.stage === 'closed' ? '<span class="chip ' + (r.outcome === 'rejected' ? 't-neutral' : 'st-rec') + '">' + esc(K.OUTCOME[r.outcome] || '') + '</span>' : '') + (r.dups && r.dups.length && r.stage === 'dup' ? '<span class="chip t-warn">повторы: ' + r.dups.length + '</span>' : '') + '</div></a>';
          }).join('') : '<div class="xs muted" style="padding:.4rem">—</div>') + '</div>';
        }).join('') + '</div>';
      } else {
        h += '<div class="card flush"><div class="tw"><table class="tbl"><thead><tr><th>№</th><th>Заявка</th><th>Больница</th><th>Тип</th><th>Важность</th><th>Этап</th><th>Подана</th></tr></thead><tbody>' +
          list.map(function (r) {
            var s = K.STAGES.filter(function (x) { return x.id === r.stage; })[0];
            return '<tr><td class="num"><a href="#/requests/' + encodeURIComponent(r.id) + '">' + esc(r.id) + '</a></td><td><b>' + esc(r.title) + '</b><span class="sub">' + esc(r.dept || '') + '</span></td><td>' + esc(U.moName(r.mo)) + '</td><td>' + esc(TYPE_LBL[r.type]) + '</td><td>' + U.prio(r.prio) + '</td><td>' + U.kindChip(s.who) + ' ' + esc(s.label) + (r.stage === 'closed' ? '<span class="sub">' + esc(K.OUTCOME[r.outcome] || '') + '</span>' : '') + '</td><td class="num">' + U.fmtDate(r.created) + '</td></tr>';
          }).join('') + (list.length ? '' : '<tr><td colspan="7">' + U.empty('Заявок нет') + '</td></tr>') + '</tbody></table></div></div>';
      }
      return h;
    }
  };
  K.actions.rview = function (el) { reqView = el.getAttribute('data-v'); K.render(true); };
  K.actions.rtype = function (el) { reqType = el.value; K.render(true); };
  K.actions.rmine = function (el) { reqMine = el.checked; K.render(true); };

  /* ---- подача заявки на потребность ---- */
  function newForm(c) {
    var canNew = K.can(c.role, 'request.create');
    var h = U.head('Какая программа вам нужна?', 'Если программа уже стоит на компьютере — заявка создаётся из раздела «Найденные программы». Если её ещё нет — опишите задачу ниже.');
    var own = c.st.discoveries.filter(function (d) { return c.scope && d.mo === c.scope && d.status === 'no_request'; }).length;
    h += '<div class="cols c2" style="margin-bottom:1.1rem"><div class="card"><h3><span class="chip t-auto">вход А</span>Программа найдена, заявки нет</h3><p class="small">Помощник нашёл программу, ответственный подаёт заявку одной кнопкой. Писать ничего не нужно.</p>' + (c.role === 'mo_resp' ? '<a class="btn ghost" href="#/discoveries">Открыть найденные (' + own + ' ждут решения)</a>' : '<span class="xs muted">Доступно ответственному МО</span>') + '</div>' +
      '<div class="card" style="border-color:var(--ochre)"><h3><span class="chip t-human">вход Б</span>Нужна программа, которой ещё нет</h3><p class="small" style="margin:0">Опишите задачу в нескольких строках. Система сразу покажет, что похожее уже есть.</p></div></div>';
    if (!canNew) { return h + U.lockNote('Заявку подают <b>врач</b> и <b>ответственный в больнице</b>. Переключите роль вверху.'); }
    h += '<div class="cols main2"><div class="card"><h3>Опишите, что нужно</h3><form data-form="req-submit" id="rqform" novalidate>' +
      '<div class="fld"><label class="f" for="n_title">Что нужно (кратко)</label><input type="text" id="n_title" data-req data-min="6" data-input="dupcheck" placeholder="Например: единый журнал дежурств отделения"><div class="err">Минимум 6 символов</div></div>' +
      '<div class="fld"><label class="f" for="n_desc">Описание задачи</label><textarea id="n_desc" data-req data-min="20" data-input="dupcheck" placeholder="Какую задачу врачи решают сейчас и чем это неудобно (без персональных данных пациентов)"></textarea><div class="err">Опишите задачу, минимум 20 символов</div><div class="hint">Не указывайте фамилии и данные пациентов.</div></div>' +
      '<div class="cols c2"><div class="fld"><label class="f" for="n_dept">Отделение</label><select id="n_dept" data-req>' + deptOpts('') + '</select><div class="err">Выберите отделение</div></div>' +
      '<div class="fld"><label class="f" for="n_cls">Для какой задачи (тип программы)</label><select id="n_cls" data-change="dupcheck">' + clsOpts('', true) + '</select></div></div>' +
      '<div class="cols c2"><div class="fld"><label class="f" for="n_freq">Частота использования</label><select id="n_freq" data-req><option value="">— выберите —</option><option>ежедневно</option><option>еженедельно</option><option>по мере необходимости</option></select><div class="err">Выберите частоту</div></div>' +
      '<div class="fld"><label class="f" for="n_prio">Приоритет</label><select id="n_prio" data-req><option value="">— выберите —</option><option value="high">Высокий: без этого работа затруднена</option><option value="normal">Обычный</option><option value="low">Низкий: было бы удобно</option></select><div class="err">Выберите приоритет</div></div></div>' +
      '<div class="fld"><label class="f" for="n_exp">Ожидаемый результат</label><textarea id="n_exp" data-req data-min="10" style="min-height:64px" placeholder="Что должно стать лучше, если задача будет решена"></textarea><div class="err">Минимум 10 символов</div></div>' +
      '<div style="display:flex;gap:.6rem;align-items:center"><button class="btn" type="submit">Подать заявку</button><a class="btn ghost" href="#/requests">Отмена</a><span class="xs muted">' + (c.role === 'doctor' ? 'Заявку сначала подтвердит ответственный МО.' : 'Заявка сразу пойдёт на проверку повторов.') + '</span></div></form></div>' +
      '<div class="stack"><div class="card" id="dupbox"></div><div class="callout teal small"><b>Зачем проверка повторов.</b> Прежде чем что-то ставить, система показывает похожие программы, которые уже есть в области. Компьютер ничего не отклоняет — решает эксперт.</div></div></div>';
    return h;
  }
  function dupBoxHTML() {
    var t = (document.getElementById('n_title') || {}).value || '', d = (document.getElementById('n_desc') || {}).value || '', cl = (document.getElementById('n_cls') || {}).value || '';
    if (!cl && t.length + d.length < 12) { return '<h3>Что уже есть в реестре?</h3><p class="small muted">Выберите тип задачи или начните писать — компьютер подберёт похожие программы.</p>'; }
    var chk = K.autoDupCheck({ title: t, desc: d, expected: '', cls: cl || 'OTHER' });
    var h = '<h3>Что уже есть в реестре? <span class="sp"></span><span class="chip t-auto">компьютер</span></h3>';
    if (!chk.dups.length) { return h + '<p class="small">Совпадений не найдено. Заявка пойдёт эксперту напрямую.</p>'; }
    h += '<p class="small">Найдено совпадений: <b>' + chk.dups.length + '</b>. Возможно, нужная функция уже закрыта.</p><ul class="plain">';
    chk.dups.slice(0, 6).forEach(function (id) {
      var p = K.program(id), sc = K.score(p);
      h += '<li><a href="#/registry/' + id + '" target="_blank"><b>' + id + '</b> ' + esc(p.name) + '</a><span class="sub">' + esc(chk.why[id]) + ' · ' + K.ui.statusChipText(p.status) + ' · МО: ' + p.installs.length + ' · балл ' + K.round1(sc.total) + '</span></li>';
    });
    return h + '</ul>';
  }
  K.ui.statusChipText = function (st) { return K.STATUS[st] ? K.STATUS[st].label : ''; };
  K.actions.dupcheck = function () { var b = document.getElementById('dupbox'); if (b) { b.innerHTML = dupBoxHTML(); } };
  K.actions['req-submit'] = function (form, e, c) {
    if (!K.validate(form)) { K.toast('Заполните обязательные поля'); return; }
    var r = K.createRequest({
      type: 'need', title: document.getElementById('n_title').value.trim(), desc: document.getElementById('n_desc').value.trim(), dept: document.getElementById('n_dept').value,
      cls: document.getElementById('n_cls').value || 'OTHER', freq: document.getElementById('n_freq').value, prio: document.getElementById('n_prio').value, expected: document.getElementById('n_exp').value.trim(),
      author: c.role === 'doctor' ? 'Врач' : 'Ответственный МО'
    }, c.role, c.mo);
    K.invalidate();
    var chk = r.dups.length ? 'Автоматика нашла возможные повторы: ' + r.dups.map(esc).join(', ') + '. Эксперт решит, повтор это или нет.' : 'Повторов в реестре не найдено.';
    document.getElementById('view').innerHTML = U.head('Заявка подана', '') +
      '<div class="card" style="max-width:760px"><h3>Заявка ' + esc(r.id) + ' принята</h3><p><b>' + esc(r.title) + '</b></p>' +
      '<div class="pipeline">' + K.STAGES.map(function (s) { return '<div class="ps ' + (s.id === r.stage ? 'cur' : (K.STAGES.indexOf(s) < K.STAGES.map(function (x) { return x.id; }).indexOf(r.stage) ? 'done' : '')) + '">' + esc(s.label) + '<small>' + (s.who === 'auto' ? 'автоматика' : 'человек') + '</small></div>'; }).join('') + '</div>' +
      '<ul class="timeline">' + r.hist.map(function (x) { return '<li class="' + x.kind + '"><span class="ts">' + U.fmtTs(x.ts) + '</span>' + esc(x.text) + '</li>'; }).join('') + '</ul>' +
      '<p class="small" style="margin-top:.8rem">' + chk + '</p>' +
      '<p><a class="btn" href="#/requests/' + encodeURIComponent(r.id) + '">Открыть заявку</a> <a class="btn ghost" href="#/requests">К списку заявок</a></p></div>';
    window.scrollTo(0, 0);
    K.toast('Заявка ' + r.id + ' подана');
  };

  /* ---- карточка заявки ---- */
  function scoreTemp(r) {
    var disc = null; K.state().discoveries.forEach(function (d) { if (d.id === r.disc) { disc = d; } });
    var p = { id: 'TMP', name: r.title, cls: r.cls || 'OTHER', latest: disc ? disc.ver : '1.0', support_until: null, use: null, cov: .8, status: 'evaluating',
      ex: { F: r.scores.F, I: r.scores.I, B: r.ib ? r.ib.B : null, T: r.scores.T, P: r.scores.P, N: r.scores.N }, installs: disc ? [{ mo: disc.mo, ver: disc.ver, arms: disc.arms, target: Math.max(disc.arms, Math.round(disc.arms / .8)), active: null }] : [] };
    return { p: p, sc: K.score(p) };
  }
  function scoreSel(id, label, v) {
    var o = '<option value="">—</option>'; for (var i = 0; i <= 5; i++) { o += '<option value="' + i + '"' + (v === i ? ' selected' : '') + '>' + i + '</option>'; }
    return '<div class="fld" style="margin-bottom:.7rem"><label class="f" for="' + id + '">' + label + '</label><select id="' + id + '" data-req>' + o + '</select><div class="err">Поставьте оценку</div></div>';
  }
  function actionPanel(r, c) {
    var role = c.role, h = '<div class="card" style="border-color:var(--ochre)"><h3>Что делать дальше?</h3>';
    var scopeOk = !c.scope || r.mo === c.scope;
    if (r.stage === 'new') {
      if (role === 'mo_resp' && scopeOk) {
        h += '<p class="small">Заявку подал врач вашей МО. Проверьте и направьте в центр или верните врачу.</p><div class="rowact"><button class="btn" data-act="r-confirm" data-id="' + r.id + '">Подтвердить и отправить в центр</button><button class="btn danger" data-act="r-return" data-id="' + r.id + '">Вернуть врачу</button></div>';
      } else { h += '<p class="small">Ожидает подтверждения <b>ответственного МО</b>. Затем автоматика проверит повторы.</p>'; }
    } else if (r.stage === 'dup') {
      h += '<p class="small"><span class="chip t-auto">авто</span> Автоматика нашла возможные повторы (см. слева). <span class="chip t-human">человек</span> Эксперт решает, повтор это или нет.</p>';
      if (K.can(role, 'request.dup')) {
        h += '<div class="fld"><label class="f">Заметка (необязательно)</label><input type="text" id="dp_note"></div><div class="rowact"><button class="btn" data-act="r-notdup" data-id="' + r.id + '">Не повтор: продолжить</button></div>' +
          '<div class="fld" style="margin-top:.9rem"><label class="f">Или закрыть заявку: потребность закрывается программой</label><select id="dp_prog">' + (r.dups || []).map(function (id) { return '<option value="' + id + '">' + id + ' · ' + esc(K.program(id).name) + '</option>'; }).join('') + '</select></div><button class="btn ghost" data-act="r-isdup" data-id="' + r.id + '">Закрыть как повтор</button>';
      } else { h += '<p class="small muted">Решение принимает эксперт центра.</p>'; }
    } else if (r.stage === 'expert') {
      if (K.can(role, 'request.expert')) {
        h += '<p class="small">Поставьте оценки от 0 до 5 по критериям. Вес и смысл каждого критерия — на странице «Как считается балл».</p><div id="exform" data-id="' + r.id + '">' +
          scoreSel('ex_F', 'F · Полезность для врача', r.scores.F) + scoreSel('ex_I', 'I · Связь с другими системами', r.scores.I) + scoreSel('ex_T', 'T · Стоимость владения', r.scores.T) + scoreSel('ex_P', 'P · Поддержка производителя', r.scores.P) + scoreSel('ex_N', 'N · Соответствие закону РК', r.scores.N) +
          '<div class="fld"><label class="f">Заключение эксперта</label><textarea id="ex_note" data-req data-min="10" style="min-height:64px"></textarea><div class="err">Минимум 10 символов</div></div></div><button class="btn" data-act="r-expert" data-id="' + r.id + '">Передать на заключение по безопасности</button>';
      } else { h += '<p class="small">Оценку ставит <b>эксперт центра</b>.</p>'; }
    } else if (r.stage === 'ib') {
      if (K.can(role, 'request.ib')) {
        h += '<p class="small">Дайте заключение по безопасности: 0 — недопустимо, 5 — замечаний нет. Значение ≤ 1 блокирует рекомендацию (стоп-правило).</p><div id="ibform" data-id="' + r.id + '">' + scoreSel('ib_B', 'B · Безопасность', null) +
          '<div class="fld"><label class="f">Заключение</label><textarea id="ib_note" data-req data-min="10" style="min-height:64px"></textarea><div class="err">Минимум 10 символов</div></div></div><button class="btn" data-act="r-ib" data-id="' + r.id + '">Передать куратору</button>';
      } else { h += '<p class="small">Заключение даёт <b>Специалист по безопасности</b>.</p>'; }
    } else if (r.stage === 'curator') {
      if (K.can(role, 'request.decide')) {
        h += '<p class="small">Расчётный балл — рекомендация. Решение принимаете вы, оно попадёт в журнал.</p><div id="dcform" data-id="' + r.id + '">';
        if (r.type === 'discovered') {
          h += '<div class="fld"><label class="f">Решение</label><select id="dc_o"><option value="registry">Включить в реестр</option><option value="rejected">Отказать</option></select></div><div class="fld" id="dc_sw"><label class="f">Статус в реестре</label><select id="dc_s"><option value="allowed">Допустима</option><option value="recommended">Рекомендована</option><option value="evaluating">На оценке</option></select></div>';
        } else {
          h += '<div class="fld"><label class="f">Решение</label><select id="dc_o"><option value="accepted">Принять потребность в проработку</option><option value="covered">Закрыть: есть решение в реестре</option><option value="rejected">Отказать</option></select></div>' +
            '<div class="fld"><label class="f">Если закрывается программой реестра</label><select id="dc_p"><option value="">—</option>' + progOpts((r.dups || [])[0]) + '</select></div>';
        }
        h += '<div class="fld"><label class="f">Обоснование</label><textarea id="dc_r" data-req data-min="8" style="min-height:64px"></textarea><div class="err">Напишите обоснование (минимум 8 символов)</div></div></div>' +
          '<div class="rowact"><button class="btn" data-act="r-decide" data-id="' + r.id + '">Принять решение</button><button class="btn ghost" data-act="r-back" data-id="' + r.id + '">Вернуть эксперту</button></div>';
      } else { h += '<p class="small">Решение принимает <b>куратор центра</b>.</p>'; }
    } else {
      h += '<p class="small">Заявка закрыта: <b>' + esc(K.OUTCOME[r.outcome] || '') + '</b>.</p>' + (r.program ? '<p><a href="#/registry/' + r.program + '">Программа ' + r.program + ' в реестре</a></p>' : '');
    }
    return h + '</div>';
  }
  function requestDetail(c, id) {
    var r = null; c.st.requests.forEach(function (x) { if (x.id === id) r = x; });
    if (!r) { return U.head('Заявка не найдена', '') + '<a href="#/requests">К списку</a>'; }
    if (c.scope && r.mo !== c.scope) { return U.head(r.id, '') + U.lockNote('Эта заявка относится к другой организации. Ваша роль видит заявки только своей МО.') + '<a class="btn ghost" href="#/requests">К списку</a>'; }
    var idx = K.STAGES.map(function (s) { return s.id; }).indexOf(r.stage);
    var h = U.head(r.id + ' · ' + r.title, '', '<a class="btn ghost" href="#/requests">← К заявкам</a>');
    h += '<div class="pipeline">' + K.STAGES.map(function (s, i) { return '<div class="ps ' + (i < idx || r.stage === 'closed' && i < 5 ? 'done' : (i === idx ? 'cur' : '')) + '">' + esc(s.label) + '<small>' + (s.who === 'auto' ? 'автоматика' : 'человек') + '</small></div>'; }).join('') + '</div>';
    var left = '<div class="card"><h3>О чём заявка?</h3><dl class="kv"><dt>Тип</dt><dd>' + esc(TYPE_LBL[r.type]) + '</dd><dt>Организация</dt><dd>' + esc(U.moName(r.mo, false)) + '</dd><dt>Отделение</dt><dd>' + esc(r.dept || '—') + '</dd><dt>Подал</dt><dd>' + esc(r.author || '—') + '</dd><dt>Класс</dt><dd>' + esc(K.className(r.cls)) + '</dd><dt>Частота</dt><dd>' + esc(r.freq || '—') + '</dd><dt>Приоритет</dt><dd>' + U.prio(r.prio) + '</dd><dt>Ожидаемый результат</dt><dd>' + esc(r.expected || '—') + '</dd><dt>Описание</dt><dd>' + esc(r.desc || '—') + '</dd><dt>Подана</dt><dd>' + U.fmtDate(r.created) + '</dd>' +
      (r.disc ? '<dt>Обнаружение</dt><dd><a href="#/discoveries">' + esc(r.disc) + '</a></dd>' : '') + '</dl></div>';
    var dups = '<div class="card"><h3>Нет ли уже такой программы? <span class="sp"></span><span class="chip t-auto">компьютер</span></h3>';
    if (r.stage === 'new') { dups += '<p class="small muted">Автоматическая проверка запустится после подтверждения заявки ответственным МО.</p>'; }
    else if (!r.dups || !r.dups.length) { dups += '<p class="small">Совпадений в реестре не найдено.</p>'; }
    else {
      dups += '<ul class="plain">' + r.dups.map(function (pid) { var p = K.program(pid); if (!p) return ''; var sc = K.score(p); return '<li><a href="#/registry/' + pid + '"><b>' + pid + '</b> ' + esc(p.name) + '</a><span class="sub">' + esc((r.dupWhy && r.dupWhy[pid]) || 'тот же класс «' + K.className(p.cls) + '»') + ' · ' + K.ui.statusChipText(p.status) + ' · установлена в МО: ' + p.installs.length + ' · балл ' + K.round1(sc.total) + '</span></li>'; }).join('') + '</ul>';
      if (r.dupDecision === 'not_dup') { dups += '<p class="small"><span class="chip t-human">человек</span> Эксперт решил: это не повтор.</p>'; }
    }
    dups += '</div>';
    var sc = '';
    if (['expert', 'ib', 'curator', 'closed'].indexOf(r.stage) >= 0 && (r.scores && Object.keys(r.scores).length || r.ib)) {
      var t = scoreTemp(r);
      sc = '<div class="card"><h3>Какие оценки получила заявка?</h3>' + K.ui.breakdown(t.p, t.sc) + '<p class="xs muted" style="margin:.7rem 0 0">Автоматические критерии (U, V, S) появятся после включения программы в реестр и сбора данных помощником.' + (r.expertNote ? ' Заключение эксперта: ' + esc(r.expertNote) : '') + (r.ib && r.ib.note ? ' ИБ: ' + esc(r.ib.note) : '') + '</p></div>';
    }
    var tl = '<div class="card"><h3>Что с ней происходило?</h3><ul class="timeline">' + r.hist.map(function (x) { return '<li class="' + x.kind + '"><span class="ts">' + U.fmtTs(x.ts) + ' · ' + (x.kind === 'auto' ? 'автоматика' : 'человек') + '</span>' + esc(x.text) + '</li>'; }).join('') + '</ul></div>';
    return h + '<div class="cols main2"><div class="stack">' + left + dups + sc + tl + '</div><div class="stack">' + actionPanel(r, c) + '</div></div>';
  }
  K.views.request = {
    title: 'Заявка',
    render: function (c, args) { return args[0] === 'new' ? newForm(c) : requestDetail(c, args[0]); },
    mount: function (el, c, args) { if (args[0] === 'new') { K.actions.dupcheck(); } }
  };

  function doAct(id, act, payload, c, msg) {
    if (K.requestAction(id, act, payload, c.role, c.mo)) { K.render(true); K.toast(msg); } else { K.toast('Действие недоступно на этой стадии'); }
  }
  K.actions['r-confirm'] = function (el, e, c) { doAct(el.getAttribute('data-id'), 'confirm', {}, c, 'Заявка подтверждена и передана на проверку повторов'); };
  K.actions['r-return'] = function (el, e, c) {
    var id = el.getAttribute('data-id');
    K.modal('Вернуть заявку врачу', '<div class="fld" id="rtform"><label class="f">Что нужно уточнить</label><textarea id="rt_r" data-req data-min="8"></textarea><div class="err">Напишите причину</div></div>', '<button class="btn ghost" data-act="close">Отмена</button><button class="btn danger" data-act="r-return-go" data-id="' + id + '">Вернуть</button>');
  };
  K.actions['r-return-go'] = function (el, e, c) { var f = document.getElementById('rtform'); if (!K.validate(f)) return; var id = el.getAttribute('data-id'); K.closeModal(); doAct(id, 'return', { reason: document.getElementById('rt_r').value.trim() }, c, 'Заявка возвращена врачу'); };
  K.actions['r-notdup'] = function (el, e, c) { doAct(el.getAttribute('data-id'), 'not_dup', { note: (document.getElementById('dp_note') || {}).value }, c, 'Отмечено: не повтор. Заявка передана эксперту'); };
  K.actions['r-isdup'] = function (el, e, c) { doAct(el.getAttribute('data-id'), 'is_dup', { program: document.getElementById('dp_prog').value, note: (document.getElementById('dp_note') || {}).value }, c, 'Заявка закрыта как повтор'); };
  K.actions['r-expert'] = function (el, e, c) {
    var f = document.getElementById('exform'); if (!K.validate(f)) { K.toast('Поставьте все оценки'); return; }
    var s = {}; ['F', 'I', 'T', 'P', 'N'].forEach(function (k) { s[k] = +document.getElementById('ex_' + k).value; });
    doAct(f.getAttribute('data-id'), 'expert_done', { scores: s, note: document.getElementById('ex_note').value.trim() }, c, 'Оценки внесены, заявка передана ИБ');
  };
  K.actions['r-ib'] = function (el, e, c) {
    var f = document.getElementById('ibform'); if (!K.validate(f)) { K.toast('Поставьте оценку и напишите заключение'); return; }
    doAct(f.getAttribute('data-id'), 'ib_done', { B: +document.getElementById('ib_B').value, note: document.getElementById('ib_note').value.trim() }, c, 'Заключение по безопасности внесено, заявка у куратора');
  };
  K.actions['r-decide'] = function (el, e, c) {
    var f = document.getElementById('dcform'); if (!K.validate(f)) return;
    var o = document.getElementById('dc_o').value, p = document.getElementById('dc_p'), s = document.getElementById('dc_s');
    var payload = { outcome: o, reason: document.getElementById('dc_r').value.trim(), status: s ? s.value : null };
    if (o === 'covered') { if (!p || !p.value) { K.toast('Выберите программу реестра, которая закрывает потребность'); return; } payload.program = p.value; }
    if (o === 'registry') {
      var req = null; c.st.requests.forEach(function (x) { if (x.id === f.getAttribute('data-id')) req = x; });
      var tmp = scoreTemp(req); if (tmp.sc.stop.length && payload.status !== 'evaluating') { K.toast('Стоп-правило: безопасность или закон: нельзя включить как «' + K.STATUS[payload.status].label + '»'); return; }
    }
    var id = f.getAttribute('data-id');
    if (K.requestAction(id, 'decide', payload, c.role, c.mo)) {
      if (o === 'covered') { c.st.requests.forEach(function (x) { if (x.id === id) { x.program = payload.program; } }); K.save(); }
      K.render(true); K.toast('Решение принято и записано в журнал');
    }
  };
  K.actions['r-back'] = function (el, e, c) { doAct(el.getAttribute('data-id'), 'back', { reason: 'нужно уточнить оценку' }, c, 'Заявка возвращена эксперту'); };

  /* ================= ПОЖЕЛАНИЯ ================= */
  var wTab = 'review';
  var W_ST = { review: ['На рассмотрении', 'st-eval'], in_request: ['Оформлено заявкой', 'st-rec'], declined: ['Отклонено', 'st-no'], duplicate: ['Повтор', 't-neutral'] };
  K.views.wishes = {
    title: 'Пожелания врачей',
    render: function (c) {
      var list = c.st.wishes.slice().sort(function (a, b) { return K.wishVotes(b) - K.wishVotes(a); });
      var cnt = {}; list.forEach(function (w) { cnt[w.status] = (cnt[w.status] || 0) + 1; });
      var shown = list.filter(function (w) { return wTab === 'all' || w.status === wTab; });
      var canAdd = K.can(c.role, 'wish.add'), canVote = K.can(c.role, 'wish.vote'), canTri = K.can(c.role, 'wish.triage');
      var h = U.head('Чего не хватает вашим коллегам?', 'Идеи и просьбы врачей. Голос «Поддерживаю» — <b>сигнал, а не решение</b>: эксперт потом оформит заявку или объяснит отказ.',
        canAdd ? '<button class="btn" data-act="w-add">+ Добавить пожелание</button>' : '<button class="btn" disabled title="Добавляют врачи и ответственные МО">+ Добавить пожелание</button>');
      var tabs = [['review', 'На рассмотрении'], ['in_request', 'Оформлено заявкой'], ['declined', 'Отклонено'], ['duplicate', 'Повторы'], ['all', 'Все']];
      h += '<div class="tabs">' + tabs.map(function (t) { return '<button type="button" data-act="wtab" data-t="' + t[0] + '" class="' + (wTab === t[0] ? 'on' : '') + '">' + t[1] + '<span class="n">' + (t[0] === 'all' ? list.length : (cnt[t[0]] || 0)) + '</span></button>'; }).join('') + '</div>';
      h += '<div class="card flush">' + (shown.length ? shown.map(function (w) {
        var voted = K.hasVoted(w.id, c.role, c.mo), st = W_ST[w.status];
        return '<div class="wish"><div class="vc num">' + K.wishVotes(w) + '<small>поддерживают</small></div><div><b>' + esc(w.text) + '</b><div class="small muted">' + esc(w.dept) + ' · ' + esc(U.moName(w.mo)) + ' · ' + U.fmtDate(w.created) + '</div><div style="margin-top:.4rem"><span class="chip ' + st[1] + '">' + st[0] + '</span>' +
          (w.req ? ' <a class="xs" href="#/requests/' + encodeURIComponent(w.req) + '">' + esc(w.req) + '</a>' : '') + (w.reason ? '<span class="sub">' + esc(w.reason) + '</span>' : '') + '</div></div>' +
          '<div class="rowact" style="justify-content:flex-end">' + (w.status === 'review' ? '<span class="vote"><button class="' + (voted ? 'on' : '') + '" data-act="w-vote" data-id="' + w.id + '"' + U.dis(canVote, 'Голосуют врачи и ответственные МО') + '>' + (voted ? '✓ Вы поддержали' : 'Поддерживаю') + '</button></span>' +
            (canTri ? '<button class="btn sm" data-act="w-req" data-id="' + w.id + '">Оформить заявкой</button><button class="btn sm danger" data-act="w-dec" data-id="' + w.id + '">Отклонить</button>' : '') : '') + '</div></div>';
      }).join('') : U.empty('Здесь пока пусто')) + '</div>';
      return h;
    }
  };
  K.actions.wtab = function (el) { wTab = el.getAttribute('data-t'); K.render(true); };
  K.actions['w-vote'] = function (el, e, c) { var on = K.toggleVote(el.getAttribute('data-id'), c.role, c.mo); K.render(true); K.toast(on ? 'Ваш голос учтён как сигнал' : 'Голос снят'); };
  K.actions['w-add'] = function () {
    K.modal('Добавить пожелание', '<div id="wform"><div class="fld"><label class="f">Что хотелось бы улучшить</label><textarea id="w_t" data-req data-min="15" placeholder="Опишите идею своими словами (без данных пациентов)"></textarea><div class="err">Минимум 15 символов</div></div><div class="fld"><label class="f">Отделение</label><select id="w_d" data-req>' + deptOpts('') + '</select><div class="err">Выберите отделение</div></div></div>',
      '<button class="btn ghost" data-act="close">Отмена</button><button class="btn" data-act="w-add-go">Добавить</button>');
  };
  K.actions['w-add-go'] = function (el, e, c) {
    var f = document.getElementById('wform'); if (!K.validate(f)) return;
    K.addWish({ text: document.getElementById('w_t').value.trim(), dept: document.getElementById('w_d').value }, c.role, c.mo);
    wTab = 'review'; K.closeModal(); K.render(true); K.toast('Пожелание добавлено');
  };
  K.actions['w-req'] = function (el, e, c) {
    var id = el.getAttribute('data-id'), w = null; c.st.wishes.forEach(function (x) { if (x.id === id) w = x; });
    var r = K.createRequest({ type: 'need', title: w.text.length > 70 ? w.text.slice(0, 67) + '…' : w.text, desc: w.text, dept: w.dept, cls: 'OTHER', freq: 'по мере необходимости', prio: 'normal', expected: 'Решение вопроса, поднятого врачами (поддержали: ' + K.wishVotes(w) + ')', author: 'Врачи МО (по пожеланию ' + w.id + ')' }, 'mo_resp', w.mo, K.actorLabel(c.role, c.mo));
    w.status = 'in_request'; w.req = r.id; K.save(); K.render(true); K.toast('Создана заявка ' + r.id);
  };
  K.actions['w-dec'] = function (el) {
    var id = el.getAttribute('data-id');
    K.modal('Отклонить пожелание', '<div class="fld" id="wdform"><label class="f">Причина (увидят авторы)</label><textarea id="wd_r" data-req data-min="8"></textarea><div class="err">Напишите причину</div></div>', '<button class="btn ghost" data-act="close">Отмена</button><button class="btn danger" data-act="w-dec-go" data-id="' + id + '">Отклонить</button>');
  };
  K.actions['w-dec-go'] = function (el, e, c) {
    var f = document.getElementById('wdform'); if (!K.validate(f)) return;
    var id = el.getAttribute('data-id'), w = null; c.st.wishes.forEach(function (x) { if (x.id === id) w = x; });
    w.status = 'declined'; w.reason = document.getElementById('wd_r').value.trim();
    K.log('human', K.actorLabel(c.role, c.mo), 'Пожелание отклонено', id, w.reason); K.save(); K.closeModal(); K.render(true); K.toast('Пожелание отклонено');
  };
})();
