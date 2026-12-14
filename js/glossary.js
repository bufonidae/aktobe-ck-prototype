/* Словарик: подсказки по терминам простым языком. Работает на всех страницах.
   GL.term('agent', 'текст') -> кнопка-подсказка; элемент с data-term="..." тоже кликабелен; [data-gl-open] открывает полный словарик */
(function () {
  var T = {
    pk: ['ПК', 'Компьютер на рабочем месте врача, медсестры или регистратуры. В системе считаем компьютеры, а не людей.'],
    agent: ['Помощник на компьютере', 'Небольшая программа на компьютере. Она только записывает список установленных программ (название, версия, дата) и раз в сутки отправляет его в центр. Карты пациентов, базы данных и документы она не открывает.'],
    watch: ['Перечень наблюдения', 'Список типов медицинских программ, за которыми следит система: электронная карта, лаборатория, снимки, регистры. Офис, браузеры и игры не записываются.'],
    find: ['Находка', 'Программа, которую помощник увидел на компьютере, но человек ещё не подтвердил, что она нужна и допустима.'],
    registry: ['Реестр', 'Единый список программ, которые больницам можно использовать. У каждой есть оценка и решение куратора.'],
    score: ['Балл', 'Оценка программы от 0 до 100 по десяти понятным критериям. Балл подсказывает решение, но решает человек.'],
    repeat: ['Повтор функций', 'Две программы в одной больнице делают одно и то же, например две лабораторные системы. Это лишние расходы и путаница.'],
    ib: ['ИБ', 'Информационная безопасность: защита данных пациентов и компьютеров. Специалист проверяет, безопасна ли программа.'],
    npa: ['Нормативные требования', 'Соответствие программы законам и приказам Республики Казахстан.'],
    pilot: ['Пилот', 'Пробный запуск на 5–7 больницах в течение 90 дней. Показывает, работает ли подход, до масштабирования на область.'],
    mis: ['МИС', 'Медицинская информационная система: электронная карта, назначения, выписка.'],
    version: ['Актуальная версия', 'Последняя версия программы от разработчика. Старые версии могут не получать исправлений и быть уязвимыми.'],
    support: ['Поддержка разработчика', 'Срок, пока разработчик выпускает исправления и отвечает на вопросы. Если срок закончился, программа становится риском.'],
    tco: ['Стоимость владения', 'Сколько программа стоит за всё время использования: лицензия, обслуживание, обучение.']
  };
  var pop = null;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function hide() { if (pop) { pop.remove(); pop = null; } }
  function show(el, key) {
    hide(); var t = T[key]; if (!t) return;
    pop = document.createElement('div'); pop.className = 'gl-pop'; pop.setAttribute('role', 'tooltip');
    pop.innerHTML = '<b>' + esc(t[0]) + '</b>' + esc(t[1]);
    document.body.appendChild(pop);
    var r = el.getBoundingClientRect(), pw = pop.offsetWidth, x = r.left + window.scrollX, y = r.bottom + window.scrollY + 8;
    x = Math.max(8, Math.min(x, window.scrollX + document.documentElement.clientWidth - pw - 8));
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
  }
  function openAll() {
    var s = document.getElementById('glsheet');
    if (!s) { s = document.createElement('div'); s.id = 'glsheet'; s.className = 'gl-sheet'; document.body.appendChild(s); s.addEventListener('click', function (e) { if (e.target === s || e.target.closest('[data-gl-close]')) { s.classList.remove('on'); } }); }
    var h = '<div class="gl-box"><div class="gl-head"><h3>Словарик простыми словами</h3><button class="btn ghost sm" type="button" data-gl-close>Закрыть</button></div><dl>';
    Object.keys(T).forEach(function (k) { h += '<dt>' + esc(T[k][0]) + '</dt><dd>' + esc(T[k][1]) + '</dd>'; });
    s.innerHTML = h + '</dl></div>'; s.classList.add('on');
  }
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-gl-open]'); if (o) { e.preventDefault(); hide(); openAll(); return; }
    var t = e.target.closest('[data-term]');
    if (t) { e.preventDefault(); if (pop && pop.getAttribute('data-k') === t.getAttribute('data-term')) { hide(); return; } show(t, t.getAttribute('data-term')); if (pop) { pop.setAttribute('data-k', t.getAttribute('data-term')); } return; }
    if (!e.target.closest('.gl-pop')) { hide(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { hide(); var s = document.getElementById('glsheet'); if (s) s.classList.remove('on'); } });
  window.addEventListener('scroll', function () { if (pop) hide(); }, { passive: true });
  window.GL = {
    terms: T,
    term: function (key, text) { return '<button type="button" class="term" data-term="' + key + '">' + esc(text || T[key][0]) + '</button>'; }
  };
})();
