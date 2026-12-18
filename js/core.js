/* ============================================================
   Ядро системы: состояние (localStorage), роли и права, прозрачный алгоритм оценки.
   Реальной авторизации нет. Всё считается на стороне браузера по данным из data.js.
   ============================================================ */
(function () {
  var D = window.AKCK_DATA;
  var K = (window.AKCK = window.AKCK || {});
  K.D = D;

  /* ---------------- вспомогательное ---------------- */
  K.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  K.clone = clone;
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  K.round1 = function (x) { return Math.round(x * 10) / 10; };
  K.pct = function (x) { return Math.round(x * 100) + '%'; };
  K.cmpVer = function (a, b) {
    var x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
    for (var i = 0; i < Math.max(x.length, y.length); i++) { var d = (x[i] || 0) - (y[i] || 0); if (d) return d < 0 ? -1 : 1; }
    return 0;
  };
  K.nowStamp = function () {
    var d = new Date();
    var hh = ('0' + d.getHours()).slice(-2), mm = ('0' + d.getMinutes()).slice(-2);
    return D.meta.today + ' ' + hh + ':' + mm;
  };
  K.mo = function (id) { for (var i = 0; i < D.mos.length; i++) { if (D.mos[i].id === id) return D.mos[i]; } return null; };
  K.district = function (id) { for (var i = 0; i < D.districts.length; i++) { if (D.districts[i].id === id) return D.districts[i]; } return null; };

  /* ---------------- роли и права ---------------- */
  K.ROLES = {
    doctor:   { name: 'Врач МО',                    scoped: true,  who: 'Практикующий врач медицинской организации',
                does: 'Подаёт пожелания и заявки на нужные программы, голосует за пожелания коллег, видит реестр.' },
    mo_resp:  { name: 'Ответственный МО',           scoped: true,  who: 'Ответственный за цифровизацию в своей МО',
                does: 'Решает по найденным программам (подать заявку, отклонить, объединить), подтверждает заявки врачей своей больницы.' },
    expert:   { name: 'Эксперт центра компетенций', scoped: false, who: 'Специалист центра',
                does: 'Ставит оценки (польза, связь с другими системами, стоимость, поддержка, соответствие закону), решает вопросы о повторах, разбирает пожелания.' },
    ib:       { name: 'Специалист по безопасности',              scoped: false, who: 'Специалист по информационной безопасности',
                does: 'Даёт заключение по безопасности, следит за программами с риском (например, удалённый доступ).' },
    curator:  { name: 'Куратор центра',             scoped: false, who: 'Руководитель центра',
                does: 'Принимает решения по заявкам и статусам программ, утверждает веса критериев, приоритизирует.' },
    admin:    { name: 'Администратор системы',      scoped: false, who: 'Технический специалист центра',
                does: 'Следит за помощниками на компьютерах и списком наблюдения, запускает внеплановый опрос. Решений по программам не принимает.' },
    observer: { name: 'Наблюдатель управления здравоохранения', scoped: false, who: 'Представитель управления здравоохранения',
                does: 'Только просмотр: сводка, реестр, отчёты. Подробностей по компьютерам и заявкам не видит.' }
  };
  K.ROLE_ORDER = ['doctor', 'mo_resp', 'expert', 'ib', 'curator', 'admin', 'observer'];

  // уровень доступа: full — полный, own — в рамках своей МО, read — только просмотр, null — нет
  K.SCREENS = [
    { id: 'overview',    title: 'Обзор',                   group: 'Что происходит',  access: { doctor: 'own', mo_resp: 'own', expert: 'full', ib: 'full', curator: 'full', admin: 'full', observer: 'read' } },
    { id: 'discoveries', title: 'Найденные программы',       group: 'Что происходит',  auto: true, access: { mo_resp: 'own', expert: 'read', ib: 'read', curator: 'read', admin: 'read' } },
    { id: 'requests',    title: 'Заявки',                  group: 'Что происходит',  access: { doctor: 'own', mo_resp: 'own', expert: 'full', ib: 'full', curator: 'full', observer: 'read' } },
    { id: 'wishes',      title: 'Пожелания врачей',        group: 'Что происходит',  access: { doctor: 'full', mo_resp: 'full', expert: 'full', ib: 'read', curator: 'full', admin: 'read', observer: 'read' } },
    { id: 'registry',    title: 'Реестр программ',         group: 'Что у нас есть', access: { doctor: 'own', mo_resp: 'read', expert: 'full', ib: 'full', curator: 'full', admin: 'read', observer: 'read' } },
    { id: 'scoring',     title: 'Как считается балл',      group: 'Что у нас есть', access: { doctor: 'read', mo_resp: 'read', expert: 'read', ib: 'read', curator: 'full', admin: 'read', observer: 'read' } },
    { id: 'dups',        title: 'Повторы и старые версии',     group: 'Что у нас есть', auto: true, access: { mo_resp: 'own', expert: 'full', curator: 'full', observer: 'read' } },
    { id: 'agents',      title: 'Компьютеры в больницах',       group: 'Как всё устроено', auto: true, access: { mo_resp: 'own', ib: 'read', curator: 'read', admin: 'full' } },
    { id: 'roles',       title: 'Кто что может',            group: 'Как всё устроено', access: { doctor: 'read', mo_resp: 'read', expert: 'read', ib: 'read', curator: 'read', admin: 'full', observer: 'read' } },
    { id: 'audit',       title: 'Журнал действий',           group: 'Как всё устроено', access: { ib: 'read', curator: 'read', admin: 'read' } },
    { id: 'reports',     title: 'Отчёты',                  group: 'Как всё устроено', access: { mo_resp: 'own', expert: 'full', curator: 'full', observer: 'read' } }
  ];
  K.screen = function (id) { for (var i = 0; i < K.SCREENS.length; i++) { if (K.SCREENS[i].id === id) return K.SCREENS[i]; } return null; };
  K.access = function (role, screenId) { var s = K.screen(screenId); return s && s.access[role] ? s.access[role] : null; };

  K.ACTIONS = {
    'discovery.act':     ['mo_resp'],
    'request.create':    ['doctor', 'mo_resp'],
    'request.confirm':   ['mo_resp'],
    'request.dup':       ['expert', 'curator'],
    'request.expert':    ['expert'],
    'request.ib':        ['ib'],
    'request.decide':    ['curator'],
    'weights.edit':      ['curator'],
    'wish.add':          ['doctor', 'mo_resp'],
    'wish.vote':         ['doctor', 'mo_resp'],
    'wish.triage':       ['expert', 'curator'],
    'dups.decide':       ['expert', 'curator'],
    'agents.query':      ['admin'],
    'registry.expert':   ['expert'],
    'registry.ib':       ['ib']
  };
  K.can = function (role, action) { return (K.ACTIONS[action] || []).indexOf(role) >= 0; };

  /* ---------------- хранилище состояния ---------------- */
  var KEY = 'akck_proto_state_v1';
  var mem = {};
  function ls() { try { return window.localStorage; } catch (e) { return null; } }
  function readKey(k) { var s = ls(); try { return s ? s.getItem(k) : (mem[k] || null); } catch (e) { return mem[k] || null; } }
  function writeKey(k, v) { var s = ls(); try { if (s) { s.setItem(k, v); } else { mem[k] = v; } } catch (e) { mem[k] = v; } }
  function delKey(k) { var s = ls(); try { if (s) { s.removeItem(k); } } catch (e) {} delete mem[k]; }

  K.session = {
    get: function () { var r = readKey('akck_role'); var m = parseInt(readKey('akck_mo') || '8', 10); return r && K.ROLES[r] ? { role: r, mo: m } : null; },
    set: function (role, mo) { writeKey('akck_role', role); writeKey('akck_mo', String(mo || 8)); },
    clear: function () { delKey('akck_role'); }
  };

  function freshState() {
    var st = {
      v: 1,
      requests: clone(D.requests),
      discoveries: clone(D.discoveries),
      wishes: clone(D.wishes),
      weights: {},
      weightsVersion: 'v1.0',
      weightsLog: [{ ts: '2026-09-18 11:00', who: 'Куратор центра', text: 'Утверждена базовая версия весов v1.0 (сумма 100)' }],
      audit: D.audit.map(function (a) { return { ts: a[0], kind: a[1], who: a[2], action: a[3], obj: a[4], text: a[5] }; }),
      programsAdded: [],
      overrides: {},
      dupDecisions: {},
      votes: {},
      agentQueries: [],
      seq: 34
    };
    D.criteria.forEach(function (c) { st.weights[c.key] = c.w; });
    st.requests.forEach(seedHistory);
    return st;
  }
  function seedHistory(r) {
    if (r.hist) return;
    var h = [];
    h.push({ ts: r.created + ' 09:00', kind: 'human', text: (r.author || 'Автор') + ' подал(а) заявку' + (r.type === 'discovered' ? ' по обнаружению' : '') });
    if (r.stage !== 'new') {
      h.push({ ts: r.created + ' 09:01', kind: 'auto', text: 'Автопроверка повторов: ' + (r.dups && r.dups.length ? 'найдено совпадений: ' + r.dups.join(', ') : 'совпадений в реестре не найдено') });
    }
    if (['expert', 'ib', 'curator', 'closed'].indexOf(r.stage) >= 0 && r.dups && r.dups.length) { h.push({ ts: r.created + ' 15:00', kind: 'human', text: 'Эксперт: «не повтор», заявка продолжает движение' }); }
    if (['ib', 'curator', 'closed'].indexOf(r.stage) >= 0) { h.push({ ts: r.created + ' 16:00', kind: 'human', text: 'Эксперт центра завершил оценку функционала и интеграции' }); }
    if (['curator', 'closed'].indexOf(r.stage) >= 0) { h.push({ ts: r.created + ' 17:00', kind: 'human', text: 'Специалист по безопасности выдал заключение' }); }
    if (r.stage === 'closed') { h.push({ ts: (r.closed || r.created) + ' 12:00', kind: 'human', text: 'Решение куратора: ' + (r.reason || '') }); }
    r.hist = h;
  }
  var state = null;
  K.load = function () {
    var raw = readKey(KEY);
    if (raw) { try { state = JSON.parse(raw); if (!state || state.v !== 1) { state = null; } } catch (e) { state = null; } }
    if (!state) { state = freshState(); K.save(); }
    return state;
  };
  K.save = function () { writeKey(KEY, JSON.stringify(state)); };
  K.reset = function () { delKey(KEY); state = freshState(); K.save(); invalidate(); return state; };
  K.state = function () { if (!state) { K.load(); } return state; };

  /* ---------------- программы и установки ---------------- */
  var cache = null;
  function invalidate() { cache = null; }
  K.invalidate = invalidate;

  function buildInstalls(p) {
    var arr = [];
    (p.inst || []).forEach(function (t) {
      var mo = K.mo(t[0]); if (!mo) return;
      var r = rng(hash(p.id + ':' + t[0]));
      var arms = Math.max(1, Math.round(mo.arms_agent * t[1]));
      var cov = Math.max(0.35, Math.min(1, p.cov * (0.88 + r() * 0.24)));
      var target = Math.max(arms, Math.round(arms / cov));
      var active = p.use == null ? null : Math.min(arms, Math.round(arms * Math.max(0.05, Math.min(1, p.use * (0.86 + r() * 0.28)))));
      arr.push({ mo: t[0], ver: t[2], arms: arms, target: target, active: active });
    });
    return arr;
  }
  function allPrograms() {
    if (cache) return cache;
    var st = K.state();
    var list = D.programs.map(function (p) { var q = clone(p); q.installs = buildInstalls(p); return q; });
    st.programsAdded.forEach(function (p) { list.push(clone(p)); });
    list.forEach(function (p) {
      var ov = st.overrides[p.id];
      if (ov) {
        if (ov.ex) { for (var k in ov.ex) { p.ex[k] = ov.ex[k]; } }
        if (ov.status) { p.status = ov.status; }
        if (ov.decided) { p.decided = ov.decided; }
        if (ov.hist) { p.history = (p.history || []).concat(ov.hist); }
      }
    });
    cache = list;
    return list;
  }
  K.programs = allPrograms;
  K.program = function (id) { var l = allPrograms(); for (var i = 0; i < l.length; i++) { if (l[i].id === id) return l[i]; } return null; };
  K.className = function (cls) { return D.classes[cls] || cls; };

  K.STATUS = {
    recommended:     { label: 'Рекомендована', cls: 'st-rec' },
    allowed:         { label: 'Допустима', cls: 'st-ok' },
    evaluating:      { label: 'На оценке', cls: 'st-eval' },
    not_recommended: { label: 'Не рекомендована', cls: 'st-no' },
    phase_out:       { label: 'Выводится', cls: 'st-out' }
  };

  /* ---------------- автоматические критерии ---------------- */
  K.autoScores = function (p) {
    var inst = p.installs || [];
    var arms = 0, active = 0, hasActive = p.use != null, target = 0, cur = 0;
    inst.forEach(function (i) { arms += i.arms; target += i.target; if (i.active != null) { active += i.active; } if (i.ver === p.latest) { cur += i.arms; } });
    var out = {};
    // U — использование
    if (!hasActive || !arms) { out.U = { s: null, text: 'Помощник не измеряет использование этой программы. Критерий исключён из расчёта, вес перераспределён между остальными.' }; }
    else { var u = active / arms; out.U = { s: 5 * u, text: active + ' из ' + arms + ' ПК запускали программу ≥ 5 дней из последних 30 (' + K.pct(u) + '). Балл = 5 × ' + (Math.round(u * 1000) / 1000) + '.' }; }
    // D — повтор
    var peers = allPrograms().filter(function (q) { return q.id !== p.id && q.cls === p.cls && p.cls !== 'OTHER'; });
    var over = [], moIds = {};
    inst.forEach(function (i) { moIds[i.mo] = true; });
    var mos = Object.keys(moIds);
    mos.forEach(function (m) {
      var hit = peers.filter(function (q) { return (q.installs || []).some(function (j) { return String(j.mo) === m; }); });
      if (hit.length) { over.push({ mo: +m, peers: hit.map(function (x) { return x.id; }) }); }
    });
    if (!mos.length) { out.D = { s: null, text: 'Нет установок.' }; }
    else {
      var share = over.length / mos.length;
      out.D = { s: 5 * (1 - share), text: over.length ? ('В ' + over.length + ' из ' + mos.length + ' МО установлена ещё хотя бы одна программа того же класса (' + K.className(p.cls) + '). Балл = 5 × (1 − ' + (Math.round(share * 1000) / 1000) + ').') : ('Пересечений по классу «' + K.className(p.cls) + '» в МО установки нет. Балл 5 из 5.'), over: over };
    }
    // V — версии и поддержка
    if (!arms) { out.V = { s: null, text: 'Нет установок.' }; }
    else {
      var cs = cur / arms, v = 5 * cs, note = '';
      if (p.support_until != null && p.support_until < D.meta.year) { v = Math.min(v, 1); note = ' Поддержка вендора закончилась в ' + p.support_until + ' году: балл ограничен значением 1.'; }
      else if (p.support_until === D.meta.year) { note = ' Поддержка заканчивается в ' + p.support_until + ' году (предупреждение, балл не снижается).'; }
      out.V = { s: v, text: cur + ' из ' + arms + ' ПК на актуальной версии ' + p.latest + ' (' + K.pct(cs) + '). Балл = 5 × ' + (Math.round(cs * 1000) / 1000) + '.' + note };
    }
    // S — охват
    if (!target) { out.S = { s: null, text: 'Нет данных.' }; }
    else { var cv = Math.min(1, arms / target); out.S = { s: 5 * cv, text: 'Установлена на ' + arms + ' из ' + target + ' ПК целевых отделений (' + K.pct(cv) + '). Балл = 5 × ' + (Math.round(cv * 1000) / 1000) + '.' }; }
    return out;
  };

  var EXPERT_NOTES = {
    F: ['Не покрывает основную клиническую задачу.', 'Покрывает основную задачу частично, есть существенные пробелы.', 'Покрывает основные функции, есть замечания врачей.', 'Покрывает задачу, замечания несущественные.', 'Покрывает все ключевые функции, расхождений с клиническим процессом нет.'],
    I: ['Интеграции нет, данные вводятся вручную дважды.', 'Интеграция ограничена файловым обменом без контроля.', 'Обмен с основными системами есть, часть ручная.', 'Обмен по стандартным интерфейсам с основными системами.', 'Стандартные интерфейсы (HL7/DICOM и др.), обмен автоматический.'],
    B: ['Критические замечания по безопасности: использование недопустимо.', 'Существенные замечания, устранение обязательно до продолжения.', 'Замечания есть, приемлемо при компенсирующих мерах.', 'Замечаний нет или они несущественные.', 'Заключение положительное, дополнительные меры не требуются.'],
    T: ['Затраты несоразмерны эффекту.', 'Затраты высокие, возможны более дешёвые аналоги.', 'Затраты приемлемые.', 'Затраты умеренные, прогнозируемые.', 'Низкая стоимость владения, прозрачная модель.'],
    P: ['Поддержки нет.', 'Поддержка нерегулярная, срок реакции не определён.', 'Поддержка есть, срок реакции в рабочие часы.', 'Поддержка с оговорённым сроком реакции.', 'Поддержка 24/7, срок реакции зафиксирован в договоре.'],
    N: ['Не соответствует требованиям законодательства РК.', 'Есть существенные несоответствия.', 'Соответствует основным требованиям, есть замечания.', 'Соответствует, замечания несущественные.', 'Соответствует требованиям законодательства РК.']
  };
  function noteFor(key, s) { var i = s <= 1 ? 0 : Math.min(4, Math.round(s)); if (s === 2) i = 1; if (s === 3) i = 2; if (s === 4) i = 3; if (s === 5) i = 4; return EXPERT_NOTES[key][i]; }

  K.weights = function () { return K.clone(K.state().weights); };

  /* ---------------- общий балл ---------------- */
  // opts.weights — заменяющие веса; opts.ex — заменяющие экспертные оценки
  K.score = function (p, opts) {
    opts = opts || {};
    var W = opts.weights || K.state().weights;
    var auto = K.autoScores(p);
    var items = [], sumW = 0, sumFilled = 0, acc = 0, accAuto = 0, accExpert = 0, missing = [];
    D.criteria.forEach(function (c) {
      var w = W[c.key] == null ? c.w : W[c.key];
      var s, text, filled;
      if (c.type === 'auto') { s = auto[c.key].s; text = auto[c.key].text; }
      else {
        var raw = opts.ex && opts.ex[c.key] !== undefined ? opts.ex[c.key] : p.ex[c.key];
        s = raw == null ? null : raw;
        text = s == null ? 'Оценка ещё не внесена (' + c.src + ').' : noteFor(c.key, s);
        if (p.notes && p.notes[c.key] && s != null) { text = p.notes[c.key]; }
        if (s == null) { missing.push(c.key); }
      }
      filled = s != null;
      sumW += w;
      if (filled) { sumFilled += w; acc += w * s / 5; if (c.type === 'auto') { accAuto += w * s / 5; } else { accExpert += w * s / 5; } }
      items.push({ key: c.key, name: c.name, short: c.short, type: c.type, w: w, s: s, filled: filled, text: text, src: c.src });
    });
    var total = sumFilled ? (acc / sumFilled) * 100 : 0;
    items.forEach(function (it) { it.contrib = it.filled && sumFilled ? (it.w * it.s / 5) / sumFilled * 100 : 0; it.share = sumW ? it.w / sumW * 100 : 0; });
    var res = {
      items: items, total: total, sumW: sumW,
      completeness: sumW ? sumFilled / sumW : 0,
      autoPart: sumFilled ? accAuto / sumFilled * 100 : 0,
      expertPart: sumFilled ? accExpert / sumFilled * 100 : 0,
      missing: missing, partial: missing.length > 0, stop: []
    };
    var B = items.filter(function (x) { return x.key === 'B'; })[0], N = items.filter(function (x) { return x.key === 'N'; })[0];
    if (B.filled && B.s <= 1) { res.stop.push('Заключение по безопасности ≤ 1: программа не может быть рекомендована независимо от общего балла.'); }
    if (N.filled && N.s <= 1) { res.stop.push('Соответствие законодательству ≤ 1: программа не может быть рекомендована независимо от общего балла.'); }
    if (res.stop.length) { res.suggested = 'not_recommended'; res.suggestedWhy = 'сработало стоп-правило'; }
    else if (res.partial) { res.suggested = 'evaluating'; res.suggestedWhy = 'не все экспертные оценки внесены'; }
    else if (total >= 80) { res.suggested = 'recommended'; res.suggestedWhy = 'балл ≥ 80'; }
    else if (total >= 60) { res.suggested = 'allowed'; res.suggestedWhy = 'балл 60–79'; }
    else { res.suggested = 'not_recommended'; res.suggestedWhy = 'балл < 60'; }
    return res;
  };
  K.ranking = function (opts) {
    return allPrograms().map(function (p) { return { p: p, sc: K.score(p, opts) }; }).sort(function (a, b) { return b.sc.total - a.sc.total; });
  };

  /* ---------------- повторы и устаревание ---------------- */
  K.dupGroups = function () {
    var progs = allPrograms(), map = {}, st = K.state();
    progs.forEach(function (p) {
      if (p.cls === 'OTHER') return;
      (p.installs || []).forEach(function (i) {
        var k = p.cls + '|' + i.mo; map[k] = map[k] || { key: k, cls: p.cls, mo: i.mo, programs: [], arms: 0 };
        map[k].programs.push(p.id); map[k].arms += i.arms;
      });
    });
    var arr = [];
    for (var k in map) { if (map[k].programs.length > 1) { map[k].decision = st.dupDecisions[k] || null; arr.push(map[k]); } }
    return arr.sort(function (a, b) { return b.arms - a.arms; });
  };
  K.outdated = function () {
    var out = [];
    allPrograms().forEach(function (p) {
      (p.installs || []).forEach(function (i) {
        if (K.cmpVer(i.ver, p.latest) < 0) { out.push({ p: p, mo: i.mo, ver: i.ver, latest: p.latest, arms: i.arms, ended: p.support_until != null && p.support_until < D.meta.year }); }
      });
    });
    return out.sort(function (a, b) { return b.arms - a.arms; });
  };
  K.unsupported = function () {
    return allPrograms().filter(function (p) { return p.support_until != null && p.support_until <= D.meta.year; }).map(function (p) {
      var arms = (p.installs || []).reduce(function (s, i) { return s + i.arms; }, 0);
      return { p: p, arms: arms, ended: p.support_until < D.meta.year };
    }).sort(function (a, b) { return a.p.support_until - b.p.support_until; });
  };
  K.licenseRows = function () {
    return allPrograms().map(function (p) {
      var act, r = rng(hash('lic' + p.id))();
      if (p.license === 'коммерческая') { act = r < 0.84 ? 'подтверждена' : 'не определена'; if (p.id === 'P20' || p.id === 'P26') act = 'не определена'; }
      else if (p.license === 'бесплатная') { act = 'не требуется'; }
      else { act = 'не требуется'; }
      var arms = (p.installs || []).reduce(function (s, i) { return s + i.arms; }, 0);
      return { p: p, license: p.license, act: act, arms: arms };
    });
  };

  /* ---------------- МО: состояние помощника ---------------- */
  K.agentState = function (mo) {
    var now = new Date(D.meta.today + 'T' + D.meta.nowTime + ':00');
    var last = new Date(mo.last.replace(' ', 'T') + ':00');
    var h = (now - last) / 3600000;
    var st = h <= 24 ? 'ok' : (h <= 72 ? 'stale' : 'offline');
    return { hours: Math.max(0, Math.round(h)), state: st, outdated: K.cmpVer(mo.agent_ver, D.meta.latestAgent) < 0 };
  };

  /* ---------------- KPI и очереди ---------------- */
  K.kpi = function (moScope) {
    var st = K.state(), progs = allPrograms();
    var mos = moScope ? D.mos.filter(function (m) { return m.id === moScope; }) : D.mos;
    var armsT = 0, armsA = 0; mos.forEach(function (m) { armsT += m.arms_total; armsA += m.arms_agent; });
    var counts = {}; progs.forEach(function (p) { counts[p.status] = (counts[p.status] || 0) + 1; });
    var disc = st.discoveries.filter(function (d) { return d.status === 'no_request' && (!moScope || d.mo === moScope); });
    var reqs = st.requests.filter(function (r) { return r.stage !== 'closed' && (!moScope || r.mo === moScope); });
    var dg = K.dupGroups().filter(function (g) { return !moScope || g.mo === moScope; });
    var od = K.outdated().filter(function (o) { return !moScope || o.mo === moScope; });
    var odArms = od.reduce(function (s, o) { return s + o.arms; }, 0);
    return { mos: mos.length, armsT: armsT, armsA: armsA, programs: progs.length, counts: counts, noReq: disc.length, reqs: reqs.length, dups: dg.length, dupArms: dg.reduce(function (s, g) { return s + g.arms; }, 0), outdated: od.length, outdatedArms: odArms };
  };
  K.tasks = function (role, mo) {
    var st = K.state(), t = [];
    function push(label, n, href, who) { if (n > 0) { t.push({ label: label, n: n, href: href, who: who || 'human' }); } }
    if (role === 'mo_resp') {
      push('Обнаружения ждут вашего решения', st.discoveries.filter(function (d) { return d.mo === mo && d.status === 'no_request'; }).length, '#/discoveries');
      push('Заявки врачей ждут подтверждения', st.requests.filter(function (r) { return r.mo === mo && r.stage === 'new'; }).length, '#/requests');
    } else if (role === 'doctor') {
      push('Ваши заявки в работе', st.requests.filter(function (r) { return r.mo === mo && r.stage !== 'closed' && r.role === 'doctor'; }).length, '#/requests');
    } else if (role === 'expert') {
      push('Повторы: нужно ваше решение по заявкам', st.requests.filter(function (r) { return r.stage === 'dup'; }).length, '#/requests');
      push('Заявки ждут экспертной оценки', st.requests.filter(function (r) { return r.stage === 'expert'; }).length, '#/requests');
      push('Пересечения функционала без решения', K.dupGroups().filter(function (g) { return !g.decision; }).length, '#/dups');
      push('Пожелания на разборе', st.wishes.filter(function (w) { return w.status === 'review'; }).length, '#/wishes');
    } else if (role === 'ib') {
      push('Заявки ждут заключения по безопасности', st.requests.filter(function (r) { return r.stage === 'ib'; }).length, '#/requests');
      push('ПО с признаками риска (удалённый доступ)', st.discoveries.filter(function (d) { return d.ib && d.status === 'no_request'; }).length, '#/discoveries');
      push('Программы без оценки по безопасности', allPrograms().filter(function (p) { return p.ex.B == null; }).length, '#/registry');
    } else if (role === 'curator') {
      push('Заявки ждут вашего решения', st.requests.filter(function (r) { return r.stage === 'curator'; }).length, '#/requests');
      push('Пересечения функционала без решения', K.dupGroups().filter(function (g) { return !g.decision; }).length, '#/dups');
      push('Пожелания с наибольшей поддержкой', st.wishes.filter(function (w) { return w.status === 'review' && wishVotes(w) >= 15; }).length, '#/wishes');
    } else if (role === 'admin') {
      push('Помощники без связи более 24 часов', D.mos.filter(function (m) { return K.agentState(m).state !== 'ok'; }).length, '#/agents');
      push('Помощники на устаревшей версии', D.mos.filter(function (m) { return K.agentState(m).outdated; }).length, '#/agents');
    }
    return t;
  };
  function wishVotes(w) { var st = K.state(); var v = st.votes[w.id] || []; return w.votes + v.length; }
  K.wishVotes = wishVotes;

  /* ---------------- журнал ---------------- */
  K.log = function (kind, who, action, obj, text) {
    var st = K.state();
    st.audit.unshift({ ts: K.nowStamp(), kind: kind, who: who, action: action, obj: obj || '', text: text || '' });
    K.save();
  };
  K.actorLabel = function (role, mo) {
    var r = K.ROLES[role].name;
    if (K.ROLES[role].scoped && mo) { var m = K.mo(mo); return r + ' · ' + (m ? m.short : ''); }
    return r;
  };

  /* ---------------- заявки: автоматика ---------------- */
  function tokens(s) {
    return String(s || '').toLowerCase().replace(/[^a-zа-яё0-9 ]/gi, ' ').split(/\s+/).filter(function (w) { return w.length >= 5; }).map(function (w) { return w.slice(0, 5); });
  }
  K.autoDupCheck = function (r) {
    var progs = allPrograms(), found = [], why = {};
    var tk = tokens(r.title + ' ' + (r.desc || '') + ' ' + (r.expected || ''));
    progs.forEach(function (p) {
      if (r.program && p.id === r.program) return;
      var byCls = r.cls && r.cls !== 'OTHER' && p.cls === r.cls;
      var pt = tokens(p.name + ' ' + p.desc), common = 0;
      tk.forEach(function (w) { if (pt.indexOf(w) >= 0) { common++; } });
      if (byCls) { found.push(p.id); why[p.id] = 'тот же класс «' + K.className(p.cls) + '»'; }
      else if (common >= 3) { found.push(p.id); why[p.id] = 'совпадение по ключевым словам (' + common + ')'; }
    });
    // не подсказывать программы «выводится» как решение, но показывать для информации
    return { dups: found, why: why };
  };

  K.createRequest = function (data, role, mo, actor) {
    var st = K.state();
    st.seq += 1;
    var id = 'ЗАЯ-2026-' + ('0000' + st.seq).slice(-4);
    var chk = K.autoDupCheck(data);
    var author = data.author || (role === 'doctor' ? 'Врач' : 'Ответственный МО');
    var r = {
      id: id, type: data.type, title: data.title, mo: mo, role: role, author: author, dept: data.dept, cls: data.cls || 'OTHER',
      created: D.meta.today, prio: data.prio, freq: data.freq, expected: data.expected, desc: data.desc,
      stage: 'new', dups: chk.dups, dupWhy: chk.why, scores: {}, hist: []
    };
    if (data.disc) { r.disc = data.disc; }
    if (data.ver) { r.ver = data.ver; }
    r.hist.push({ ts: K.nowStamp(), kind: 'human', text: (actor || K.actorLabel(role, mo)) + ' подал(а) заявку' });
    if (role === 'doctor') {
      r.hist.push({ ts: K.nowStamp(), kind: 'auto', text: 'Заявка принята и направлена ответственному МО на подтверждение' });
    } else { enterPipeline(r); }
    st.requests.unshift(r);
    K.log('human', actor || K.actorLabel(role, mo), 'Подана заявка', id, data.title);
    if (role !== 'doctor') { K.log('auto', 'Система', 'Проверка повторов', id, r.dups.length ? 'Найдено: ' + r.dups.join(', ') : 'Совпадений не найдено'); }
    K.save();
    return r;
  };
  function enterPipeline(r) {
    var chk = K.autoDupCheck(r); r.dups = chk.dups; r.dupWhy = chk.why;
    r.hist.push({ ts: K.nowStamp(), kind: 'auto', text: 'Автопроверка повторов: ' + (r.dups.length ? 'найдено совпадений: ' + r.dups.join(', ') : 'совпадений в реестре не найдено') });
    if (r.dups.length) { r.stage = 'dup'; }
    else { r.stage = 'expert'; r.hist.push({ ts: K.nowStamp(), kind: 'auto', text: 'Повторов нет: заявка автоматически направлена эксперту' }); }
  }
  K.requestAction = function (id, action, payload, role, mo) {
    var st = K.state(), r = null;
    st.requests.forEach(function (x) { if (x.id === id) r = x; });
    if (!r) return false;
    var who = K.actorLabel(role, mo);
    payload = payload || {};
    function h(kind, text) { r.hist.push({ ts: K.nowStamp(), kind: kind, text: text }); K.log(kind, who, 'Заявка: ' + action, id, text); }
    switch (action) {
      case 'confirm':
        if (r.stage !== 'new') return false;
        h('human', 'Ответственный МО подтвердил заявку врача и направил в центр');
        enterPipeline(r); h('auto', r.stage === 'dup' ? 'Проверка повторов: найдены совпадения, нужно решение эксперта' : 'Проверка повторов: совпадений нет, заявка у эксперта');
        break;
      case 'return':
        if (r.stage !== 'new') return false;
        r.stage = 'closed'; r.outcome = 'rejected'; r.closed = D.meta.today; r.reason = 'Возвращена ответственным МО: ' + (payload.reason || 'нужны уточнения');
        h('human', r.reason);
        break;
      case 'not_dup':
        if (r.stage !== 'dup') return false;
        r.stage = 'expert'; r.dupDecision = 'not_dup'; h('human', 'Эксперт: «не повтор», заявка продолжает движение' + (payload.note ? ' (' + payload.note + ')' : ''));
        break;
      case 'is_dup':
        if (r.stage !== 'dup') return false;
        r.stage = 'closed'; r.outcome = 'covered'; r.closed = D.meta.today; r.program = payload.program || (r.dups[0] || null);
        r.reason = 'Потребность закрывается существующей программой ' + (r.program || '') + (payload.note ? ': ' + payload.note : '');
        h('human', r.reason);
        break;
      case 'expert_done':
        if (r.stage !== 'expert') return false;
        r.scores = r.scores || {};
        ['F', 'I', 'T', 'P', 'N'].forEach(function (k) { if (payload.scores && payload.scores[k] != null) { r.scores[k] = payload.scores[k]; } });
        r.expertNote = payload.note || '';
        r.stage = 'ib';
        h('human', 'Эксперт завершил оценку (F=' + r.scores.F + ', I=' + r.scores.I + ', стоимость=' + r.scores.T + ', поддержка=' + r.scores.P + ', закон=' + r.scores.N + ')');
        break;
      case 'ib_done':
        if (r.stage !== 'ib') return false;
        r.ib = { B: payload.B, note: payload.note || '' };
        r.stage = 'curator';
        h('human', 'Специалист по безопасности выдал заключение: балл по безопасности ' + payload.B + ' из 5' + (payload.note ? ' (' + payload.note + ')' : ''));
        break;
      case 'decide':
        if (r.stage !== 'curator') return false;
        r.stage = 'closed'; r.closed = D.meta.today; r.outcome = payload.outcome; r.reason = payload.reason || '';
        if (payload.outcome === 'registry') { r.program = createProgramFromRequest(r, payload.status || 'allowed'); r.reason = (r.reason || 'Включена в реестр') + ' (' + K.STATUS[payload.status || 'allowed'].label.toLowerCase() + ')'; }
        h('human', 'Решение куратора: ' + K.OUTCOME[payload.outcome] + (r.reason ? '. ' + r.reason : ''));
        break;
      case 'back':
        if (r.stage !== 'curator') return false;
        r.stage = 'expert'; h('human', 'Куратор вернул заявку эксперту: ' + (payload.reason || 'нужно уточнение'));
        break;
      default: return false;
    }
    K.save(); invalidate();
    return true;
  };
  K.OUTCOME = { registry: 'включена в реестр', covered: 'закрывается существующей программой', accepted: 'потребность принята в проработку', rejected: 'отказ / возврат' };
  K.STAGES = [
    { id: 'new',     label: 'Новая',                   who: 'human', hint: 'Ждёт подтверждения ответственного МО' },
    { id: 'dup',     label: 'Проверка повторов',         who: 'auto',  hint: 'Автоматика сравнила с реестром' },
    { id: 'expert',  label: 'Оценка эксперта',         who: 'human', hint: 'Функционал, интеграция, стоимость, поддержка, закон' },
    { id: 'ib',      label: 'Заключение по безопасности',           who: 'human', hint: 'Критерий безопасности' },
    { id: 'curator', label: 'Решение куратора',        who: 'human', hint: 'Итоговое решение' },
    { id: 'closed',  label: 'Закрыта',                 who: 'human', hint: 'В реестре / принята / отказ' }
  ];
  function createProgramFromRequest(r, status) {
    var st = K.state();
    var n = D.programs.length + st.programsAdded.length + 1;
    var id = 'P' + ('00' + n).slice(-2);
    var disc = null; st.discoveries.forEach(function (d) { if (d.id === r.disc) disc = d; });
    var inst = disc ? [[disc.mo, Math.min(1, disc.arms / (K.mo(disc.mo).arms_agent || 1)), disc.ver]] : [[r.mo, 0.1, '1.0']];
    var ex = { F: r.scores.F == null ? null : r.scores.F, I: r.scores.I == null ? null : r.scores.I, B: r.ib ? r.ib.B : null, T: r.scores.T == null ? null : r.scores.T, P: r.scores.P == null ? null : r.scores.P, N: r.scores.N == null ? null : r.scores.N };
    var p = {
      id: id, name: r.title, cls: r.cls || 'OTHER', vendor: disc ? disc.publisher : 'не указан', latest: disc ? disc.ver : '1.0', support_until: null,
      license: 'не определена', status: status, use: null, cov: 0.8, ex: ex, desc: r.desc || '', integ: ['Не определены'], owner: 'Назначается МО',
      decided: D.meta.today, history: [[D.meta.today, 'Включена в реестр по заявке ' + r.id]], added: true,
      installs: disc ? [{ mo: disc.mo, ver: disc.ver, arms: disc.arms, target: Math.max(disc.arms, Math.round(disc.arms / 0.8)), active: null }] : []
    };
    st.programsAdded.push(p);
    if (disc) { st.discoveries.forEach(function (d) { if (d.id === disc.id) { d.status = 'merged'; d.match = id; d.decision = 'Включена в реестр как ' + id; } }); }
    K.log('human', 'Куратор центра', 'Программа внесена в реестр', id, r.title);
    return id;
  }

  /* ---------------- обнаружения: действия человека ---------------- */
  K.discoveryAction = function (id, action, payload, role, mo) {
    var st = K.state(), d = null;
    st.discoveries.forEach(function (x) { if (x.id === id) d = x; });
    if (!d || d.status !== 'no_request') return null;
    var who = K.actorLabel(role, mo);
    if (action === 'file') {
      var req = K.createRequest({
        type: 'discovered', title: d.name + (d.ver ? ' ' + d.ver : ''), dept: payload.dept, cls: payload.cls || (d.match ? K.program(d.match).cls : 'OTHER'),
        prio: 'normal', freq: payload.freq || 'ежедневно', expected: payload.note || 'Легализация программы, обнаруженной на ПК', desc: 'Обнаружено помощником: ' + d.arms + ' ПК, ' + d.publisher + '. ' + (payload.note || ''), disc: d.id, ver: d.ver, author: 'Ответственный МО'
      }, role, mo);
      d.status = 'request_filed'; d.req = req.id; K.save();
      return req;
    }
    if (action === 'reject') {
      d.status = 'out_of_scope'; d.decision = 'Не относится к реестру: ' + payload.reason;
      K.log('human', who, 'Обнаружение отклонено', d.id, d.name + ' — ' + payload.reason); K.save(); return d;
    }
    if (action === 'merge') {
      d.status = 'merged'; d.decision = 'Объединено с ' + payload.program; d.match = payload.program;
      K.log('human', who, 'Обнаружение объединено с программой', d.id, d.name + ' → ' + payload.program); K.save(); invalidate(); return d;
    }
    return null;
  };

  /* ---------------- пожелания ---------------- */
  K.toggleVote = function (wid, role, mo) {
    var st = K.state(), key = role + ':' + mo, v = st.votes[wid] = st.votes[wid] || [];
    var i = v.indexOf(key); if (i >= 0) { v.splice(i, 1); } else { v.push(key); }
    K.save(); return i < 0;
  };
  K.hasVoted = function (wid, role, mo) { var v = K.state().votes[wid] || []; return v.indexOf(role + ':' + mo) >= 0; };
  K.addWish = function (data, role, mo) {
    var st = K.state(), n = st.wishes.length + 1;
    var w = { id: 'W-' + ('0' + (n + 100)).slice(-3), text: data.text, dept: data.dept, mo: mo, votes: 0, status: 'review', created: D.meta.today };
    st.wishes.unshift(w);
    K.log('human', K.actorLabel(role, mo), 'Добавлено пожелание', w.id, data.text);
    K.save(); return w;
  };

  /* ---------------- разное ---------------- */
  K.setWeights = function (nw, who) {
    var st = K.state(), changes = [];
    D.criteria.forEach(function (c) { if (st.weights[c.key] !== nw[c.key]) { changes.push(c.key + ': ' + st.weights[c.key] + ' → ' + nw[c.key]); } });
    if (!changes.length) return false;
    var ver = 'v1.' + (st.weightsLog.length);
    st.weights = clone(nw); st.weightsVersion = ver;
    st.weightsLog.unshift({ ts: K.nowStamp(), who: who, text: 'Изменены веса (' + ver + '): ' + changes.join('; ') });
    K.log('human', who, 'Изменены веса критериев', 'Алгоритм ' + ver, changes.join('; '));
    K.save(); return true;
  };
  K.resetWeights = function (who) {
    var base = {}; D.criteria.forEach(function (c) { base[c.key] = c.w; });
    var st = K.state(); st.weights = base; st.weightsVersion = 'v1.0';
    st.weightsLog.unshift({ ts: K.nowStamp(), who: who, text: 'Возврат к базовым весам v1.0' });
    K.log('human', who, 'Веса возвращены к базовым', 'Алгоритм v1.0', ''); K.save();
  };
  K.baseWeights = function () { var b = {}; D.criteria.forEach(function (c) { b[c.key] = c.w; }); return b; };

  K.setExpert = function (pid, ex, role) {
    var st = K.state(); st.overrides[pid] = st.overrides[pid] || { ex: {} };
    for (var k in ex) { st.overrides[pid].ex[k] = ex[k]; }
    st.overrides[pid].hist = (st.overrides[pid].hist || []).concat([[D.meta.today, K.ROLES[role].name + ': внесены оценки ' + Object.keys(ex).join(', ')]]);
    K.log('human', K.ROLES[role].name, 'Внесены оценки', pid, Object.keys(ex).map(function (k) { return k + '=' + ex[k]; }).join(', '));
    K.save(); invalidate();
  };
  K.setStatus = function (pid, status) {
    var st = K.state(); st.overrides[pid] = st.overrides[pid] || { ex: {} };
    st.overrides[pid].status = status; st.overrides[pid].decided = D.meta.today;
    st.overrides[pid].hist = (st.overrides[pid].hist || []).concat([[D.meta.today, 'Решение куратора: статус «' + K.STATUS[status].label + '»']]);
    K.log('human', 'Куратор центра', 'Изменён статус программы', pid, K.STATUS[status].label);
    K.save(); invalidate();
  };
})();
