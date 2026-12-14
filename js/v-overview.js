/* Экран «Обзор» */
(function () {
  var K = window.AKCK, D = K.D, esc = K.esc, U = K.ui, Ch = K.charts, COL = Ch.COL;
  var metric = 'noreq', selDist = null;

  function distVals(m, st) {
    var vals = {};
    D.districts.forEach(function (d) {
      var mos = D.mos.filter(function (x) { return x.district === d.id; });
      if (!mos.length) { return; }
      var ids = mos.map(function (x) { return x.id; }), v = { mos: mos };
      if (m === 'noreq') {
        var n = st.discoveries.filter(function (x) { return x.status === 'no_request' && ids.indexOf(x.mo) >= 0; }).length;
        v.n = n; v.text = String(n); v.color = n === 0 ? '#d8f4e6' : (n <= 2 ? '#fff1b5' : (n <= 5 ? '#ffd23f' : '#e03b3b')); v.dark = n > 5; v.sub = n + ' найденных программ без заявки';
      } else if (m === 'cover') {
        var a = 0, t = 0; mos.forEach(function (x) { a += x.arms_agent; t += x.arms_total; });
        var p = Math.round(a / t * 100); v.n = p; v.text = p + '%'; v.color = p >= 72 ? '#0fb5c6' : (p >= 65 ? '#7fd6e0' : (p >= 60 ? '#bfeaf0' : '#ffd23f')); v.dark = false; v.sub = a + ' из ' + t + ' компьютеров под наблюдением';
      } else {
        var g = K.dupGroups().filter(function (x) { return ids.indexOf(x.mo) >= 0; }).length;
        v.n = g; v.text = String(g); v.color = g === 0 ? '#d8f4e6' : (g === 1 ? '#ffd23f' : '#e03b3b'); v.dark = g > 1; v.sub = g + ' случаев, когда стоят похожие программы';
      }
      vals[d.id] = v;
    });
    return vals;
  }

  function tileCard(c) {
    var vals = distVals(metric, c.st), tabs = [['noreq', 'Найдено без заявки'], ['cover', 'Охват компьютеров'], ['dups', 'Повторы']];
    var hint = { noreq: 'Чем темнее и краснее район, тем больше найденных программ ждут решения.', cover: 'Процент компьютеров, на которых работает помощник. Жёлтый — охват ещё низкий.', dups: 'Красный — в больницах района стоит несколько похожих программ.' }[metric];
    var h = '<div class="card"><h3>Где в области нужно внимание?<span class="sp"></span><span class="chip line">схема условная</span></h3>' +
      U.ex('область по районам, цвет плитки — выбранный показатель.', 'сразу видно, в какие районы стоит позвонить или поехать в первую очередь.', hint + ' Нажмите на плитку — справа появятся больницы района. Штриховка — районы, ещё не подключённые к пилоту.') +
      '<div class="tabs">' + tabs.map(function (t) { return '<button type="button" data-act="metric" data-m="' + t[0] + '" class="' + (metric === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
    h += '<div class="cols" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));align-items:start"><div>' + Ch.tiles(D.districts, vals, { sel: selDist }) + '</div><div>';
    if (selDist && vals[selDist]) {
      var d = K.district(selDist), v = vals[selDist];
      h += '<h4 style="margin-bottom:.3rem">' + esc(d.name) + '</h4><div class="small muted" style="margin-bottom:.6rem">' + esc(v.sub) + '</div><ul class="plain">';
      v.mos.forEach(function (m) {
        var as = K.agentState(m), nr = c.st.discoveries.filter(function (x) { return x.mo === m.id && x.status === 'no_request'; }).length;
        h += '<li><b>' + esc(m.name) + '</b><span class="sub">' + m.arms_agent + ' из ' + m.arms_total + ' компьютеров под наблюдением · ' + (as.state === 'ok' ? 'на связи' : (as.state === 'stale' ? 'связь давно' : 'нет связи')) + ' · найдено без заявки: ' + nr + '</span></li>';
      });
      h += '</ul>';
    } else if (selDist) { h += '<p class="small muted">В районе «' + esc(K.district(selDist).name) + '» больницы ещё не подключены.</p>'; }
    else { h += '<div class="callout"><b>Подсказка.</b> Нажмите на любой район, чтобы увидеть его больницы. Распределение больниц по районам в демо придумано.</div>'; }
    return h + '</div></div></div>';
  }

  function statusCard(k) {
    var parts = [
      { label: 'Рекомендована', value: k.counts.recommended || 0, color: COL.green },
      { label: 'Допустима', value: k.counts.allowed || 0, color: COL.teal },
      { label: 'На оценке', value: k.counts.evaluating || 0, color: COL.ochre },
      { label: 'Не рекомендована', value: k.counts.not_recommended || 0, color: COL.rust },
      { label: 'Выводится из работы', value: k.counts.phase_out || 0, color: COL.grey }
    ];
    return '<div class="card"><h3>Сколько программ можно рекомендовать?</h3>' +
      U.ex('все программы реестра по «светофору»: зелёный — рекомендуем, красный — нет.', 'видно, на что можно опираться, а что лучше не закупать и не ставить.', 'Статус присваивает куратор. Балл только подсказывает.') +
      '<div class="donutrow">' + Ch.donut(parts, { size: 160, big: k.programs, small: 'программ', label: 'Статусы реестра' }) + Ch.legend(parts) + '</div></div>';
  }

  function duoCard(c, k) {
    var st = c.st, week = st.discoveries.filter(function (d) { return d.first >= '2026-12-07'; }).length;
    var matched = st.discoveries.filter(function (d) { return d.match; }).length;
    var autoChecks = st.audit.filter(function (a) { return a.action === 'Проверка повторов'; }).length;
    var reqCnt = function (s) { return st.requests.filter(function (r) { return r.stage === s; }).length; };
    var h = '<div class="duo"><div class="a"><h3>' + ICON('monitor') + ' Компьютер уже сделал</h3><ul>' +
      '<li><b class="num">' + k.armsA + '</b><span>компьютеров опрошено за сутки</span></li>' +
      '<li><b class="num">' + week + '</b><span>новых находок за неделю</span></li>' +
      '<li><b class="num">' + matched + '</b><span>находок сверено с реестром</span></li>' +
      '<li><b class="num">' + autoChecks + '</b><span>проверок на повторы по заявкам</span></li>' +
      '<li><b class="num">' + k.programs + '</b><span>программ: автоматические критерии оценки обновлены</span></li>' +
      '<li><b class="num">' + k.outdated + '</b><span>старых версий программ найдено</span></li></ul></div>' +
      '<div class="h"><h3>' + ICON('users') + ' Ждёт решения людей</h3><ul>' +
      '<li><b class="num">' + k.noReq + '</b><a href="#/discoveries"><span>найденных программ ждут решения ответственного</span></a></li>' +
      '<li><b class="num">' + reqCnt('new') + '</b><a href="#/requests"><span>заявок врачей ждут подтверждения</span></a></li>' +
      '<li><b class="num">' + (reqCnt('dup') + reqCnt('expert')) + '</b><a href="#/requests"><span>заявок у экспертов</span></a></li>' +
      '<li><b class="num">' + reqCnt('ib') + '</b><a href="#/requests"><span>заявок ждут проверки безопасности</span></a></li>' +
      '<li><b class="num">' + reqCnt('curator') + '</b><a href="#/requests"><span>заявок ждут решения куратора</span></a></li>' +
      '<li><b class="num">' + st.wishes.filter(function (w) { return w.status === 'review'; }).length + '</b><a href="#/wishes"><span>пожеланий врачей на разборе</span></a></li></ul></div></div>';
    return '<div class="card"><h3>Что делает компьютер, а что — люди?</h3>' +
      U.ex('слева — то, что система делает сама, справа — то, что без человека не сдвинется.', 'видно, где именно нужна ваша подпись или решение. Строки справа — ссылки.') + h + '</div>';
  }

  function kpis(k, scoped) {
    var s = D.series, cnt = k.counts;
    var items = [
      { v: k.mos, small: scoped ? '' : ' / ' + D.mos.length, l: scoped ? 'Ваша больница под наблюдением' : 'Больниц подключено', s: scoped ? '' : 'участвуют в пилоте', href: '#/agents', cls: 'good' },
      { v: k.armsA, small: ' / ' + k.armsT, l: 'Компьютеров под наблюдением', s: 'охват ' + Math.round(k.armsA / k.armsT * 100) + '%', href: '#/agents', cls: 'good', spark: s.agentArms, color: COL.teal },
      { v: k.programs, l: 'Программ в реестре', s: 'рекомендована ' + (cnt.recommended || 0) + ' · допустима ' + (cnt.allowed || 0), href: '#/registry', cls: 'good' },
      { v: k.noReq, l: 'Найдено без заявки', s: 'нужно решение человека', href: '#/discoveries', cls: 'warn', spark: s.noRequest, color: COL.ochre },
      { v: k.reqs, l: 'Заявок в работе', s: 'на разных этапах', href: '#/requests', cls: 'good' },
      { v: k.dups, l: 'Случаев повтора', s: 'затронуто компьютеров: ' + k.dupArms, href: '#/dups', cls: 'alert', spark: s.dupes, color: COL.rust },
      { v: k.outdated, l: 'Старых версий программ', s: 'на ' + k.outdatedArms + ' компьютерах', href: '#/dups/outdated', cls: 'warn' }
    ];
    return '<div class="kpis">' + items.map(function (i) {
      return '<a class="kpi ' + i.cls + '" href="' + i.href + '">' + (i.spark ? Ch.spark(i.spark, i.color) : '') + '<div class="v num">' + i.v + (i.small ? '<small>' + i.small + '</small>' : '') + '</div><div class="l">' + i.l + '</div><div class="s">' + esc(i.s) + '</div></a>';
    }).join('') + '</div>';
  }

  function feedCard(c) {
    var list = c.st.audit.slice();
    if (c.role === 'observer') { list = list.filter(function (a) { return /Решени|Пересч|Проверка повторов|Установка весов|Изменены веса/.test(a.action); }); }
    if (c.scope) { var m = K.mo(c.scope); list = list.filter(function (a) { return (a.who + ' ' + a.obj + ' ' + a.text).indexOf(m.short) >= 0 || (a.who + a.text).indexOf(m.name) >= 0 || a.who === 'Система'; }); }
    list = list.slice(0, 9);
    return '<div class="card"><h3>Что произошло недавно?<span class="sp"></span><a class="xs" href="' + (K.access(c.role, 'audit') ? '#/audit' : '#/overview') + '">' + (K.access(c.role, 'audit') ? 'весь журнал' : '') + '</a></h3>' +
      U.ex('последние действия — и компьютера, и людей, с датой.', 'ничего не происходит «втихую»: любое решение остаётся в журнале.') + '<ul class="feed">' +
      (list.length ? list.map(function (a) { return '<li><div class="ts">' + U.fmtTs(a.ts) + '</div><div>' + U.kindChip(a.kind) + ' <b>' + esc(a.action) + '</b> ' + esc(a.obj) + '<div class="who">' + esc(a.who) + (a.text ? ' · ' + esc(a.text) : '') + '</div></div></li>'; }).join('') : '<li><div></div><div class="muted">Событий пока нет</div></li>') + '</ul></div>';
  }

  function covCard() {
    var rows = D.mos.map(function (m) { var as = K.agentState(m); return { label: m.short, value: m.arms_agent, max: m.arms_total, color: as.state === 'ok' ? COL.teal : (as.state === 'stale' ? COL.ochre : COL.rust), note: Math.round(m.arms_agent / m.arms_total * 100) + '%' }; });
    return '<div class="card"><h3>Все ли компьютеры под наблюдением?</h3>' +
      U.ex('в каждой больнице: какая часть компьютеров подключена.', 'неполный охват — слепая зона: программы там мы не увидим.', 'Длина полосы — доля подключённых компьютеров. Цвет: голубой — на связи, жёлтый — давно не выходил на связь, красный — нет связи.') +
      Ch.hbars(rows, { lw: 112, rh: 23, label: 'Охват компьютеров по больницам' }) +
      '<div class="xs muted"><span class="legend-dot" style="background:' + COL.teal + '"></span>на связи <span class="legend-dot" style="background:' + COL.ochre + ';margin-left:.7em"></span>связь давно <span class="legend-dot" style="background:' + COL.rust + ';margin-left:.7em"></span>нет связи</div></div>';
  }
  function funnelCard(c) {
    var st = c.st.requests;
    var rows = K.STAGES.map(function (s) { return { label: s.label, sub: s.who === 'auto' ? 'компьютер' : 'человек', value: st.filter(function (r) { return r.stage === s.id; }).length, color: s.who === 'auto' ? COL.teal : COL.ochre }; });
    rows[rows.length - 1].sub = 'в реестре / принято / отказ';
    rows[rows.length - 1].color = COL.grey;
    return '<div class="card"><h3>Где сейчас заявки?</h3>' +
      U.ex('сколько заявок на каждом этапе пути от подачи до решения.', 'если на одном этапе много — значит, там затор и нужно подтолкнуть ответственных.', 'Голубой этап выполняет компьютер, жёлтый — человек.') + Ch.funnel(rows) + '</div>';
  }
  function lineCard() {
    var s = D.series;
    return '<div class="card"><h3>Становится ли лучше?<span class="sp"></span><span class="chip line">демо-данные</span></h3>' +
      U.ex('как менялись три показателя за 12 недель.', 'если линии «без заявок» и «повторов» идут вниз, порядок наводится.', 'Каждая точка — неделя. Чем ниже жёлтая и красная линии и выше голубая, тем лучше.') +
      Ch.line([{ name: 'Найдено без заявки', data: s.noRequest, color: '#f0a500', area: true }, { name: 'Повторы', data: s.dupes, color: COL.rust }, { name: 'Подано заявок за неделю', data: s.requests, color: COL.teal }], s.weeks, { h: 200, step: 5, label: 'Динамика за 12 недель' }) +
      '<div class="xs muted"><span class="legend-dot" style="background:#f0a500"></span>найдено без заявки <span class="legend-dot" style="background:' + COL.rust + ';margin-left:.7em"></span>повторы <span class="legend-dot" style="background:' + COL.teal + ';margin-left:.7em"></span>заявки</div></div>';
  }

  function tasksCard(c) {
    var t = K.tasks(c.role, c.mo);
    if (!t.length) {
      return '<div class="callout teal" style="margin-bottom:1rem">' + (c.role === 'observer' ? 'Вы смотрите сводку. Никаких действий от вас не требуется.' : 'Для вашей роли сейчас нет задач.') + '</div>';
    }
    return '<div class="callout ochre" style="margin-bottom:1rem"><b>Что ждёт вас, ' + esc(K.ROLES[c.role].name.toLowerCase()) + ':</b><br>' + t.map(function (x) { return '<a class="chip t-human" href="' + x.href + '" style="text-decoration:none;margin:.3em .3em 0 0;white-space:normal"><b>' + x.n + '</b> ' + esc(x.label) + '</a>'; }).join('') + '</div>';
  }

  function myOrg(c) {
    var m = K.mo(c.scope), as = K.agentState(m), reqs = c.st.requests.filter(function (r) { return r.mo === c.scope && r.stage !== 'closed'; });
    return '<div class="card"><h3>Как дела в моей больнице?</h3><dl class="kv"><dt>Название</dt><dd>' + esc(m.name) + '</dd><dt>Район</dt><dd>' + esc(K.district(m.district).name) + '</dd><dt>Под наблюдением</dt><dd class="num">' + m.arms_agent + ' из ' + m.arms_total + ' компьютеров (' + Math.round(m.arms_agent / m.arms_total * 100) + '%)</dd><dt>Помощник</dt><dd>версия ' + m.agent_ver + ' · ' + (as.state === 'ok' ? '<span class="chip st-rec">на связи</span>' : '<span class="chip t-warn">связь давно</span>') + '</dd><dt>Заявок в работе</dt><dd class="num">' + reqs.length + '</dd></dl></div>';
  }

  K.views.overview = {
    title: 'Обзор',
    render: function (c) {
      var k = K.kpi(c.scope), scoped = !!c.scope;
      var h = U.head(scoped ? 'Что происходит в «' + K.mo(c.scope).short + '»?' : 'Что происходит в области?',
        scoped ? 'Сводка по вашей больнице и общий реестр программ.' : 'Главные цифры, затем — что ждёт решения людей. Все данные демонстрационные.',
        '<button class="btn ghost" data-act="see">Что система видит и не видит</button>');
      h += tasksCard(c) + kpis(k, scoped);
      h += '<div class="stack">' + duoCard(c, k);
      if (!scoped) {
        h += '<div class="cols c21">' + tileCard(c) + statusCard(K.kpi(null)) + '</div>';
        h += '<div class="cols c3">' + covCard() + '<div class="stack">' + funnelCard(c) + lineCard() + '</div>' + feedCard(c) + '</div>';
      } else {
        h += '<div class="cols c3">' + myOrg(c) + statusCard(K.kpi(null)) + funnelCard(c) + '</div>';
        h += '<div class="cols c2">' + lineCard() + feedCard(c) + '</div>';
      }
      return h + '</div>';
    }
  };
  K.actions.metric = function (el) { metric = el.getAttribute('data-m'); K.render(true); };
  K.actions.tile = function (el) { selDist = el.getAttribute('data-id'); K.render(true); };
})();
