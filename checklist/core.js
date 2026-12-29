'use strict';
/* Спільна логіка всіх варіантів: дані, стан, рядки, прогрес, текст, буфер обміну, тема. */
(function () {
  var SECTIONS = [
    { id: 'hw', title: 'Стан заліза', items: [
      ["Всі роз'єми (FC, RPi, Switch, BEC тощо)", 'Зафіксовані'],
      ['Дроти та кабелі зовнішні і внутрішні (PWR, Ethernet тощо)', 'Захищені'],
      ['RPi, Switch, BEC', 'Лаковані'],
      ['Деталі 3D-друку', 'Без дефектів'],
      ["Роз'єми живлення (QS8)", 'Цілі та чисті'],
      ['Застібки промінів', 'Тримають міцно'],
      ['Наявність (6 шт.) і стан велкро-фіксаторів', 'Відповідають нормі'],
      ['Стан, фіксація і перекіс пропелерів', 'В межах допуску'],
      ['Мотори (6 шт.)', 'Обертаються вільно без перешкод'],
      ['Стан скидів і комплект фіксаторів', 'Відповідають нормі'],
      ['Конструкція і кріплення шасі і кошика', 'Без видимих дефектів']
    ] },
    { id: 'el', title: 'Стан електроніки', items: [
      ["Борт виходить на зв'язок", 'Так'],
      ['Камера дає обидва відео і реагує на команди', 'Так'],
      ['Mavlink і телеметрія', 'Зелене'],
      ['Прошивка FC', 'Оновлена'],
      ['Прошивка RPi оновлена і актуалізована', 'Так'],
      ['Всі мотори пищать', 'Так'],
      ['Сервоприводи працюють без збоїв', 'Так'],
      ['Стан UNA', '"NO FIX" або "3D FIX"'],
      ['Реакція на нахил вперед, праворуч і поворот борта', 'Авіагоризонт і компас повторюють рух']
    ] }
  ];
  var FIELDS = [
    ['boardNumber', 'Борт'],
    ['baseNumber', 'База'],
    ['inspectorName', 'Перевірив']
  ];
  var THEME_KEY = 'checklist-theme';

  var total = 0;
  SECTIONS.forEach(function (section) {
    section.items = section.items.map(function (item) {
      total += 1;
      return { id: 'item-' + String(total).padStart(2, '0'), label: item[0], expected: item[1] };
    });
  });

  // Тему ставимо ще до відмальовування сторінки, щоб не блимало.
  try {
    if (localStorage.getItem(THEME_KEY) === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
  } catch (e) { /* сховище недоступне */ }

  var form, toast, toastTimer, dialog, dialogText;
  var commentTimer;
  var copyRun = 0;

  function all(selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); }
  function setText(selector, text) {
    all(selector).forEach(function (el) { if (el.textContent !== text) el.textContent = text; });
  }
  function fieldValue(id) {
    var input = document.getElementById(id);
    return input ? input.value.trim() : '';
  }
  function isChecked(id) {
    var box = document.getElementById(id);
    return !!box && box.checked;
  }
  function getState() {
    var done = 0;
    var bySection = {};
    SECTIONS.forEach(function (section) {
      bySection[section.id] = section.items.filter(function (item) { return isChecked(item.id); }).length;
      done += bySection[section.id];
    });
    var filled = FIELDS.every(function (field) { return fieldValue(field[0]) !== ''; });
    return { done: done, bySection: bySection, filled: filled, complete: done === total && filled };
  }

  function make(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function renderRows() {
    SECTIONS.forEach(function (section) {
      var host = document.querySelector('[data-section="' + section.id + '"]');
      if (!host) return;
      host.classList.add('rows');
      section.items.forEach(function (item) {
        var row = make('label', 'row');
        row.htmlFor = item.id;
        var box = make('input', 'visually-hidden');
        box.type = 'checkbox';
        box.id = item.id;
        box.autocomplete = 'off';
        var body = make('span', 'row-body');
        var value = make('span', 'row-value');
        var badge = make('span', 'badge');
        badge.setAttribute('aria-hidden', 'true');
        value.append(badge, make('span', 'row-expected', item.expected));
        body.append(make('span', 'row-label', item.label), value);
        row.append(box, body);
        host.append(row);
      });
    });
  }

  function formatDate(date) {
    function two(n) { return String(n).padStart(2, '0'); }
    return two(date.getDate()) + '.' + two(date.getMonth() + 1) + '.' + date.getFullYear() +
      ' ' + two(date.getHours()) + ':' + two(date.getMinutes());
  }

  function buildText() {
    var lines = ['Чек-лист: Вампір'];
    FIELDS.forEach(function (field) {
      lines.push(field[1] + ': ' + (fieldValue(field[0]) || '—'));
    });
    lines.push('Дата: ' + formatDate(new Date()));
    lines.push('Готовність: ' + getState().done + '/' + total);
    // Коментар необов'язковий: порожній у текст не потрапляє.
    var comment = fieldValue('comment');
    if (comment) lines.push('', comment);
    SECTIONS.forEach(function (section) {
      lines.push('', section.title);
      section.items.forEach(function (item) {
        var ok = isChecked(item.id);
        lines.push((ok ? '✅ ' : '⬜ ') + item.label + ' — ' + (ok ? item.expected : 'Не перевірено'));
      });
    });
    return lines.join('\n');
  }

  function update() {
    var state = getState();
    var status = 'Перевірка триває';
    if (state.done === 0) status = 'Очікування';
    else if (state.complete) status = 'Борт готовий';
    else if (state.done === total) status = 'Заповніть дані борта';

    setText('[data-status]', status);
    setText('[data-count]', state.done + '/' + total);
    SECTIONS.forEach(function (section) {
      setText('[data-count-section="' + section.id + '"]', state.bySection[section.id] + '/' + section.items.length);
    });
    all('[data-progress]').forEach(function (bar) { bar.style.width = (state.done / total * 100) + '%'; });
    document.body.classList.toggle('is-complete', state.complete);
    setText('[data-preview]', buildText());
  }

  function showToast(message, isError) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.toggle('error', !!isError);
    toast.classList.add('visible');
    toastTimer = setTimeout(hideToast, 3500);
  }
  function hideToast() {
    toast.classList.remove('visible');
    toast.textContent = '';
  }

  function legacyCopy(text) {
    var previous = document.activeElement;
    var area = make('textarea', 'visually-hidden');
    area.value = text;
    area.readOnly = true;
    document.body.append(area);
    area.focus({ preventScroll: true });
    area.select();
    area.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    area.remove();
    if (previous && previous !== document.body && previous.focus) previous.focus({ preventScroll: true });
    return ok;
  }

  function writeClipboard(text) {
    function fallback() { return legacyCopy(text) ? Promise.resolve() : Promise.reject(new Error('copy failed')); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(fallback);
    }
    return fallback();
  }

  function showManualCopy(text) {
    dialogText.value = text;
    if (!dialog.open) dialog.showModal();
    dialogText.focus();
    dialogText.select();
  }

  function copy() {
    var state = getState();
    var text = buildText();
    var run = ++copyRun;
    var message = 'Текст скопійовано';
    if (state.done < total) message = 'Скопійовано. Виконано ' + state.done + ' із ' + total;
    else if (!state.filled) message = 'Скопійовано. Не заповнено поля';

    writeClipboard(text).then(function () {
      if (run === copyRun) showToast(message);
    }, function () {
      if (run !== copyRun) return;
      showToast('Не вдалося скопіювати', true);
      showManualCopy(text);
    });
  }

  function reset() {
    var filled = getState().done > 0 || FIELDS.some(function (field) {
      return fieldValue(field[0]) !== '';
    }) || fieldValue('comment') !== '';
    if (filled && !window.confirm('Очистити чек-лист і дані борта?')) return;
    clearTimeout(commentTimer);
    form.reset();
    copyRun += 1;
    hideToast();
    update();
  }

  function toggleTheme() {
    var root = document.documentElement;
    var theme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* сховище недоступне */ }
  }

  function createOverlays() {
    toast = make('div', 'toast');
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');

    dialog = make('dialog', 'copy-dialog');
    dialog.setAttribute('aria-labelledby', 'copyDialogTitle');
    var title = make('h2', '', 'Не вдалося скопіювати');
    title.id = 'copyDialogTitle';
    dialogText = make('textarea');
    dialogText.readOnly = true;
    dialogText.setAttribute('aria-label', 'Текст чек-листа');
    var close = make('button', '', 'Закрити');
    close.type = 'button';
    close.addEventListener('click', function () { dialog.close(); });
    dialog.append(title, make('p', '', 'Текст виділено. Скопіюйте його вручну (Ctrl+C або через меню).'), dialogText, close);
    document.body.append(toast, dialog);
  }

  function on(id, type, handler) {
    var el = document.getElementById(id);
    if (el) el.addEventListener(type, handler);
  }

  function init() {
    form = document.getElementById('checklistForm');
    if (!form) return;
    renderRows();
    createOverlays();

    form.addEventListener('submit', function (event) { event.preventDefault(); });
    form.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && event.target.tagName === 'INPUT') {
        event.preventDefault();
        // Enter на прапорці теж перемикає рядок.
        if (event.target.type === 'checkbox') event.target.click();
        else event.target.blur();
      }
    });
    form.addEventListener('input', update);
    // Перехід в інше вікно не викликає change, тому коментар копіюємо після паузи в наборі.
    on('comment', 'input', function () {
      clearTimeout(commentTimer);
      commentTimer = setTimeout(function () { if (getState().complete) copy(); }, 500);
    });
    form.addEventListener('change', function () {
      clearTimeout(commentTimer);
      update();
      // Невелика затримка: фокус встигає перейти далі до запасного способу копіювання.
      if (getState().complete) setTimeout(function () { if (getState().complete) copy(); }, 0);
    });

    on('copyButton', 'click', copy);
    on('resetButton', 'click', reset);
    on('themeToggle', 'click', toggleTheme);

    update();
    if (document.querySelector('[data-preview]')) setInterval(update, 15000);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
