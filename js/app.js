/* Оболочка приложения: роутинг по hash, навигация по ролям, модальные окна, делегирование событий */
(function () {
  var K = window.AKCK, D = K.D, esc = K.esc;
  K.views = {};
  K.actions = {};
  var U = (K.ui = K.ui || {});
  var cur = { name: null, args: [] };

  /* ---------- вспомогательное UI ---------- */
  U.fmtDate = function (s) { if (!s) return '—'; var p = String(s).slice(0, 10).split('-'); return p[2] + '.' + p[1] + '.' + p[0]; };
  U.fmtTs = function (s) { if (!s) return '—'; var d = String(s).slice(0, 10).split('-'), t = String(s).slice(11, 16); return d[2] + '.' + d[1] + (t ? ' ' + t : ''); };
  U.moName = function (id, short) { var m = K.mo(id); return m ? (short === false ? m.name : m.short) : '—'; };
  U.kindChip = function (k) { return k === 'auto' ? '<span class="chip t-auto">компьютер</span>' : '<span class="chip t-human">человек</span>'; };
  // заголовок страницы: title — вопрос врача, desc — короткая подсказка
  U.head = function (title, desc, acts) {
    return '<div class="pagehead"><div><h1>' + esc(title) + '</h1>' + (desc ? '<p>' + desc + '</p>' : '') + '</div>' + (acts ? '<div class="acts">' + acts + '</div>' : '') + '</div>';
  };
  // пояснение для читателя без IT-подготовки: что показывает / зачем / как читать
  U.ex = function (show, why, how) {
    return '<div class="ex">' + (show ? '<p><span class="k">Что показывает</span>' + show + '</p>' : '') + (why ? '<p><span class="k w">Зачем вам</span>' + why + '</p>' : '') +
      (how ? '<details><summary>Как читать</summary><p>' + how + '</p></details>' : '') + '</div>';
  };
  // карточка с вопросом-заголовком и пояснением
  U.cardq = function (q, ex, body, right, cls) {
    return '<div class="card' + (cls ? ' ' + cls : '') + '"><h3>' + q + (right ? '<span class="sp"></span>' + right : '') + '</h3>' + (ex || '') + body + '</div>';
  };
  U.empty = function (t) { return '<div class="empty">' + esc(t) + '</div>'; };
  U.prio = function (p) { return p === 'high' ? '<span class="chip t-warn">высокий</span>' : (p === 'low' ? '<span class="chip t-neutral">низкий</span>' : '<span class="chip t-neutral">обычный</span>'); };
  U.lockNote = function (text) { return '<div class="callout ochre" style="margin-bottom:1rem">' + text + '</div>'; };
  U.needs = function (act) { return K.ACTIONS[act].map(function (r) { return K.ROLES[r].name; }).join(', '); };
  U.dis = function (ok, why) { return ok ? '' : ' disabled title="' + esc(why) + '"'; };

  K.ctx = function () {
    var s = K.session.get() || { role: 'observer', mo: 8 };
    return { role: s.role, mo: s.mo, st: K.state(), scope: (K.ROLES[s.role].scoped ? s.mo : null) };
  };

  /* ---------- уведомления и модалки ---------- */
  var toastT = null;
  K.toast = function (t) { var el = document.getElementById('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { el.classList.remove('on'); }, 3200); };
  K.modal = function (title, body, foot, wide) {
    var m = document.getElementById('modal');
    m.className = 'modal' + (wide ? ' wide' : '');
    m.innerHTML = '<div class="mh"><h3>' + esc(title) + '</h3><button class="x" data-act="close" aria-label="Закрыть">×</button></div><div class="mb">' + body + '</div>' + (foot ? '<div class="mf">' + foot + '</div>' : '');
    document.getElementById('ovl').classList.add('on');
  };
  K.closeModal = function () { document.getElementById('ovl').classList.remove('on'); };

  /* ---------- валидация форм ---------- */
  K.validate = function (root) {
    var ok = true;
    root.querySelectorAll('[data-req]').forEach(function (el) {
      var f = el.closest('.fld'), v = (el.value || '').trim(), min = +el.getAttribute('data-min') || 1, bad = v.length < min;
      if (el.tagName === 'SELECT') { bad = !v; }
      if (f) { f.classList.toggle('bad', bad); }
      if (bad) { ok = false; }
    });
    return ok;
  };

  /* ---------- навигация ---------- */
  var ICN = { overview: 'pulse', discoveries: 'search', requests: 'doc', wishes: 'star', registry: 'book', scoring: 'scale', dups: 'layers', agents: 'pc', roles: 'users', audit: 'list', reports: 'chart' };
  var SHORT = { overview: 'Обзор', discoveries: 'Найденные', requests: 'Заявки', wishes: 'Пожелания', registry: 'Реестр' };
  var GROUPS = ['Что происходит', 'Что у нас есть', 'Как всё устроено'];
  function isOn(s) { return cur.name === s.id || (cur.name === 'request' && s.id === 'requests') || (cur.name === 'program' && s.id === 'registry'); }

  function renderNav() {
    var c = K.ctx(), R = K.ROLES[c.role], tasks = K.tasks(c.role, c.mo), groups = {};
    K.SCREENS.forEach(function (s) { (groups[s.group] = groups[s.group] || []).push(s); });
    function count(s) { return tasks.filter(function (t) { return t.href === '#/' + s.id; }).reduce(function (x, t) { return x + t.n; }, 0); }
    function link(s) {
      var a = s.access[c.role], n = count(s);
      return '<a class="nv' + (isOn(s) ? ' on' : '') + (a ? '' : ' lock') + '" href="#/' + s.id + '" title="' + (a ? '' : 'Недоступно для роли «' + esc(R.name) + '»') + '">' +
        (a ? ICON(ICN[s.id]) : ICON('lock')) + '<span>' + esc(s.title) + '</span>' + (n && a ? '<span class="bd">' + n + '</span>' : (s.auto && a ? '<span class="au" title="Раздел наполняет компьютер"></span>' : '')) + '</a>';
    }
    var strip = '', sheet = '';
    GROUPS.forEach(function (g) {
      var items = groups[g].map(link).join('');
      strip += '<div class="grp"><div class="gq">' + g + '?</div><div class="gt">' + items + '</div></div>';
      sheet += '<div class="gq">' + g + '?</div>' + items;
    });
    document.getElementById('nav').innerHTML = strip;

    // нижняя панель: до четырёх доступных основных разделов + «Ещё»
    var pref = ['overview', 'discoveries', 'requests', 'wishes', 'registry'], pick = [];
    pref.forEach(function (id) { if (pick.length < 4 && K.access(c.role, id)) { pick.push(K.screen(id)); } });
    var b = pick.map(function (s) {
      var n = count(s);
      return '<a href="#/' + s.id + '" class="' + (isOn(s) ? 'on' : '') + '">' + ICON(ICN[s.id]) + '<span class="l">' + SHORT[s.id] + '</span>' + (n ? '<span class="bd">' + n + '</span>' : '') + '</a>';
    }).join('');
    b += '<button type="button" data-act="menu" aria-label="Все разделы">' + ICON('more') + '<span class="l">Ещё</span></button>';
    document.getElementById('bnav').innerHTML = b;

    var ro = '';
    K.ROLE_ORDER.forEach(function (r) { ro += '<option value="' + r + '"' + (r === c.role ? ' selected' : '') + '>' + esc(K.ROLES[r].name) + '</option>'; });
    document.getElementById('sbox').innerHTML = '<div class="sh"><h3>Все разделы</h3><button class="x" type="button" data-act="menu" aria-label="Закрыть">×</button></div>' +
      '<label class="f" for="roleSel2">Смотреть как</label><select id="roleSel2" data-rolesel>' + ro + '</select>' + sheet +
      '<div class="acts"><button class="btn ghost" type="button" data-act="see">Что система видит и не видит</button><button class="btn ghost" type="button" data-gl-open>Словарик терминов</button><button class="btn ghost" type="button" data-act="reset">Сбросить демо-данные</button><a class="btn" href="login.html">Выйти</a></div>';

    document.getElementById('rolecard').innerHTML = '<span class="rl">Вы вошли как</span><b>' + esc(R.name) + '</b><span class="mo">' + (R.scoped ? esc(K.mo(c.mo).short) : 'вся область') + '</span>';
    document.getElementById('roleSel').innerHTML = ro;
    var total = tasks.reduce(function (x, t) { return x + t.n; }, 0), bl = document.getElementById('belln');
    bl.style.display = total ? 'grid' : 'none'; bl.textContent = total;
    if (window.ICON) { ICON.fill(document); }
  }

  /* ---------- таблицы: на телефоне карточки; широкие — со скроллом и подсказкой ---------- */
  function adaptTables(root) {
    root.querySelectorAll('table.tbl').forEach(function (t) {
      if (t.classList.contains('bd')) {
        [].forEach.call(t.querySelectorAll('tbody td'), function (td) { if (!td.querySelector(':scope > .v')) { td.innerHTML = '<div class="v">' + td.innerHTML + '</div>'; } });
        return;
      }
      var ths = [].map.call(t.querySelectorAll('thead th'), function (th) { return th.textContent.trim(); });
      if (t.classList.contains('matrix') || t.classList.contains('nr') || !ths.length) {
        var w = t.closest('.tw');
        if (!w) { w = document.createElement('div'); w.className = 'tw'; t.parentNode.insertBefore(w, t); w.appendChild(t); }
        var p = w.previousElementSibling;
        if (!p || !p.classList.contains('schint')) { w.insertAdjacentHTML('beforebegin', '<div class="schint">Таблица шире экрана: листайте вбок →</div>'); }
        return;
      }
      t.classList.add('rsp');
      t.querySelectorAll('tbody tr').forEach(function (tr) {
        [].forEach.call(tr.children, function (td, i) {
          if (td.tagName !== 'TD' || td.colSpan > 1) { return; }
          if (!td.hasAttribute('data-label')) { td.setAttribute('data-label', ths[i] || ''); }
          if (!td.querySelector(':scope > .v')) { td.innerHTML = '<div class="v">' + td.innerHTML + '</div>'; }
        });
      });
    });
  }

  K.adaptTables = adaptTables;

  /* ---------- роутер ---------- */
  function parse() {
    var h = (location.hash || '#/overview').replace(/^#\/?/, ''), parts = h.split('/').filter(Boolean).map(decodeURIComponent);
    var name = parts[0] || 'overview', args = parts.slice(1);
    if (name === 'requests' && args[0]) { return { name: 'request', args: args }; }
    if (name === 'registry' && args[0]) { return { name: 'program', args: args }; }
    if (name === 'requests' && !args.length) { return { name: 'requests', args: [] }; }
    return { name: name, args: args };
  }
  var screenOf = { request: 'requests', program: 'registry' };
  K.render = function (keepScroll) {
    var y = window.scrollY;
    var r = parse(); var prev = cur.name; cur = r;
    var c = K.ctx(), view = K.views[r.name];
    var sid = screenOf[r.name] || r.name;
    var scr = K.screen(sid);
    var el = document.getElementById('view');
    if (!view || !scr) { el.innerHTML = U.head('Такого раздела нет', '') + '<p><a class="btn" href="#/overview">На обзор</a></p>'; renderNav(); return; }
    if (!K.access(c.role, sid)) {
      var who = K.ROLE_ORDER.filter(function (x) { return scr.access[x]; }).map(function (x) { return K.ROLES[x].name; });
      el.innerHTML = U.head(scr.title, '') + '<div class="card" style="max-width:720px"><h3>Этот раздел закрыт для вашей роли</h3><p>Раздел «' + esc(scr.title) + '» недоступен роли «<b>' + esc(K.ROLES[c.role].name) + '</b>».</p><p class="small muted">Доступен ролям: ' + who.map(esc).join(', ') + '.</p><p>Роль можно сменить вверху. Кто что может — в разделе «Кто что может».</p><p><a class="btn ghost" href="#/overview">На обзор</a></p></div>';
      renderNav(); return;
    }
    el.innerHTML = view.render(c, r.args);
    adaptTables(el);
    renderNav();
    if (view.mount) { view.mount(el, c, r.args); }
    if (window.ICON) { ICON.fill(document); }
    document.title = (view.title || scr.title) + ' · Центр компетенций (демо)';
    if (keepScroll && prev === r.name) { window.scrollTo(0, y); } else { window.scrollTo(0, 0); }
  };
  K.go = function (hash) { if (location.hash === hash) { K.render(); } else { location.hash = hash; } };

  /* ---------- «что видит система» ---------- */
  K.openSees = function () {
    var yes = D.agentCollects.map(function (x) { return '<li><b>' + esc(x[0]) + '</b><span class="sub">' + esc(x[1]) + '</span></li>'; }).join('');
    var no = D.agentNot.map(function (x) { return '<li><b>' + esc(x[0]) + '</b><span class="sub">' + esc(x[1]) + '</span></li>'; }).join('');
    K.modal('Что система видит, а что нет',
      '<div class="cols c2"><div><h4 style="color:var(--cy-d)">' + ICON('eye') + ' Видим: только список программ</h4><ul class="plain">' + yes + '</ul></div><div><h4 style="color:var(--coral-d)">' + ICON('eyeoff') + ' Не видим</h4><ul class="plain">' + no + '</ul></div></div>' +
      '<div class="callout teal" style="margin-top:1rem">Помощник не подключается к базам данных программ и не читает данные пациентов. Офисные программы и браузеры отсеиваются прямо на компьютере и никуда не передаются.</div>',
      '<button class="btn" data-act="close">Понятно</button>', true);
  };

  /* ---------- делегирование событий ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t) { if (!e.target.closest('#pop') && !e.target.closest('#bell')) { document.getElementById('pop').classList.remove('on'); } return; }
    var a = t.getAttribute('data-act'), fn = K.actions[a];
    if (a === 'close') { K.closeModal(); return; }
    if (fn) { e.preventDefault(); fn(t, e, K.ctx()); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { K.closeModal(); document.getElementById('pop').classList.remove('on'); document.getElementById('sheet').classList.remove('on'); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute && e.target.getAttribute('data-act') === 'tile') { K.actions.tile(e.target, e, K.ctx()); }
  });
  document.getElementById('ovl').addEventListener('mousedown', function (e) { if (e.target.id === 'ovl') { K.closeModal(); } });
  document.getElementById('sheet').addEventListener('mousedown', function (e) { if (e.target.id === 'sheet') { document.getElementById('sheet').classList.remove('on'); } });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute && t.hasAttribute('data-rolesel')) {
      var s = K.session.get(); K.session.set(t.value, s ? s.mo : 8); document.getElementById('sheet').classList.remove('on'); K.render(); K.toast('Роль: ' + K.ROLES[t.value].name); return;
    }
    var h = t.getAttribute && t.getAttribute('data-change'); if (h && K.actions[h]) { K.actions[h](t, e, K.ctx()); }
  });
  document.addEventListener('input', function (e) { var h = e.target.getAttribute && e.target.getAttribute('data-input'); if (h && K.actions[h]) { K.actions[h](e.target, e, K.ctx()); } });
  document.addEventListener('submit', function (e) { var f = e.target.closest('[data-form]'); if (f) { e.preventDefault(); var h = K.actions[f.getAttribute('data-form')]; if (h) { h(f, e, K.ctx()); } } });

  K.actions.menu = function () { document.getElementById('sheet').classList.toggle('on'); };
  K.actions.see = function () { document.getElementById('sheet').classList.remove('on'); K.openSees(); };
  K.actions.reset = function () {
    document.getElementById('sheet').classList.remove('on');
    K.modal('Сбросить демо-данные?', '<p>Заявки, решения, голоса, изменённые веса и записи журнала вернутся к исходным. Выбранная роль сохранится.</p>', '<button class="btn ghost" data-act="close">Отмена</button><button class="btn danger" data-act="reset-ok">Сбросить</button>');
  };
  K.actions['reset-ok'] = function () { K.reset(); K.closeModal(); K.render(); K.toast('Демо-данные сброшены'); };
  K.actions.bell = function () {
    var c = K.ctx(), p = document.getElementById('pop'), t = K.tasks(c.role, c.mo);
    var h = '<h4>Что ждёт вас</h4>';
    if (!t.length) { h += '<p class="small muted">Для роли «' + esc(K.ROLES[c.role].name) + '» задач нет.</p>'; }
    else { h += '<ul class="plain">' + t.map(function (x) { return '<li><a href="' + x.href + '" data-act="popgo"><b class="num">' + x.n + '</b> ' + esc(x.label) + '</a></li>'; }).join('') + '</ul>'; }
    p.innerHTML = h; p.classList.toggle('on');
  };
  K.actions.popgo = function (el) { document.getElementById('pop').classList.remove('on'); location.hash = el.getAttribute('href'); };

  window.addEventListener('hashchange', function () { document.getElementById('sheet').classList.remove('on'); K.render(); });

  K.start = function () {
    K.load();
    // прямая ссылка для показа: app.html?role=curator&mo=8#/scoring (только демо-роли, без авторизации)
    var qm = /[?&]role=(\w+)/.exec(location.search), qo = /[?&]mo=(\d+)/.exec(location.search);
    if (qm && K.ROLES[qm[1]]) { K.session.set(qm[1], qo ? +qo[1] : 8); }
    if (!K.session.get()) { location.replace('login.html'); return; }
    K.render();
  };
})();
