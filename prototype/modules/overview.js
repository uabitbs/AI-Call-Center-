/* Stage 1. Only fictional records visible to the demo operator belong in this module. */
(() => {
  'use strict';

  const periods = [[1, 'Сегодня'], [7, '7 дней'], [14, '14 дней'], [28, '28 дней']];
  const topics = ['Самовывоз', 'Доставка', 'Оплата', 'Подбор', 'Претензия', 'Срок заказа'];
  const results = ['Решено AI', 'Ответил сотрудник', 'Ждёт ответа', 'Пропущен', 'Ошибка'];
  const shops = new Map([
    ['demo-1', {
      staff: ['Анна К.', 'Марк В.', 'Елена С.'], place: 'Север', alternate: 'Центр',
      historyCase: 1010, historyOrder: 8900, historyCustomer: 520, orderStart: 8808, messageStart: 1,
      reply: 'Спасибо, приеду после обеда.', sent: '10:28', replied: '10:34'
    }],
    ['demo-2', {
      staff: ['Инга П.', 'Олег Л.', 'Дана Р.'], place: 'Маяк', alternate: 'Пристань',
      historyCase: 2010, historyOrder: 6900, historyCustomer: 730, orderStart: 6808, messageStart: 11,
      reply: 'Заберу сегодня вечером.', sent: '11:28', replied: '11:34'
    }]
  ]);
  const sessions = new Map();
  const today = new Date();
  const languages = ['Русский', 'Литовский', 'Английский'];
  const scenarios = [
    ['Пункт выдачи подтверждён', 'Когда можно забрать заказ?', 'Сегодня до 18:00'],
    ['Перевозчик принял заказ', 'Возможна ли доставка вечером?', 'Завтра до 12:00'],
    ['Платёж принят', 'Когда появится чек?', 'Сегодня до 17:00'],
    ['Модель уточнена', 'Подходит ли выбранная деталь?', 'Завтра до 10:00'],
    ['Обращение зарегистрировано', 'Когда будет рассмотрена претензия?', 'Завтра до 16:00'],
    ['Заказ в работе', 'Когда будет готов заказ?', 'Сегодня до 19:00']
  ];
  const pad = n => String(n).padStart(2, '0');
  const duration = seconds => pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60);
  const money = cents => (cents / 100).toFixed(2).replace('.', ',') + ' €';
  const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
  const dateLabel = date => pad(date.getDate()) + '.' + pad(date.getMonth() + 1);
  const dateAt = (today, days) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
  const stamp = call => dateLabel(call.date) + ' · ' + call.time;
  const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const contact = customer => '+••• ••• •• ' + customer.slice(-2);
  const email = customer => '•••' + customer.slice(-2) + '@•••.example';

  // A case owns its order and customer. Both entry paths use this same collection.
  function demoData(storeId) {
    const shop = shops.get(storeId);
    if (!shop) return { cases: [], calls: [], messages: [] };
    const nova = storeId === 'demo-2';
    const { staff, historyCase, historyOrder, historyCustomer } = shop;
    const cases = [];
    const calls = [];
    function addCase(id, order, customer, topic, lang, owner, records) {
      const [fact, question, term] = scenarios[topic];
      const due = records[0][0] - Number(term.startsWith('Завтра'));
      const deadline = dateLabel(dateAt(today, due)) + ' до ' + term.slice(-5);
      const item = { id, order, customer, topic: topics[topic], language: languages[lang],
        owner: staff[owner], fact, question, deadline, calls: [] };
      cases.push(item);
      for (const [age, time, outcome, outgoing, seconds] of records) {
        const call = {
          item, age, time, date: dateAt(today, age), outgoing, seconds,
          result: results[outcome], cost: Math.ceil(seconds / 10) + (seconds ? 2 : 0),
          ai: outcome < 3, requested: outcome === 1 || outcome === 2, answered: outcome === 1,
          operator: outcome === 1 ? item.owner : 'Без сотрудника',
          error: outcome === 4 ? 'Тайм-аут распознавания' : ''
        };
        item.calls.push(call);
        calls.push(call);
      }
    }
    if (nova) {
      addCase('2001', '6808', '718', 0, 1, 1, [[0, '11:20', 0, false, 78]]);
      addCase('2002', '6809', '719', 0, 0, 0, [[0, '10:40', 1, true, 129], [0, '10:15', 2, false, 71]]);
      addCase('2003', '6810', '720', 0, 2, 2, [[0, '09:45', 1, false, 161]]);
      addCase('2004', '6811', '721', 1, 0, 0, [[0, '09:01', 3, false, 0]]);
      addCase('2005', '6812', '718', 4, 1, 2, [[1, '12:05', 4, false, 16]]);
    } else {
      addCase('1001', '8808', '508', 0, 0, 0, [[0, '10:24', 1, true, 146], [0, '09:12', 2, false, 84]]);
      addCase('1002', '8809', '509', 0, 1, 1, [[0, '10:01', 0, false, 65]]);
      addCase('1003', '8810', '510', 0, 0, 2, [[0, '08:45', 2, false, 93]]);
      addCase('1004', '8811', '511', 1, 2, 1, [[0, '08:26', 4, false, 12]]);
      addCase('1005', '8812', '512', 2, 0, 0, [[0, '08:10', 3, false, 0]]);
      addCase('1006', '8813', '508', 3, 0, 2, [[2, '16:20', 1, false, 174]]);
    }
    const conflict = cases.find(item => item.order === String(shop.orderStart + 2));
    conflict.fact = 'В заказе и шаблоне указаны разные пункты выдачи';
    conflict.question = 'Какой пункт выдачи верный?';
    for (let day = 1, n = 0; day < 28; day++) {
      const count = nova ? 2 + day * 5 % 7 : 3 + (day * 7 + Math.floor(day / 3)) % 10;
      for (let i = 0; i < count; i++, n++) {
        const outcome = [0, 1, 0, 2, 3, 0, 4, 1, 0][n % 9];
        addCase(String(historyCase + n), String(historyOrder + n), String(historyCustomer + n % 32),
          n % topics.length, (day + i) % 3, (day + n) % 3,
          [[day, pad(8 + i) + ':' + pad(n * 13 % 60), outcome, n % 4 === 1, outcome === 3 ? 0 : 25 + n * 17 % 273]]);
      }
    }
    calls.sort((a, b) => a.age - b.age || b.time.localeCompare(a.time));
    return { cases, calls, messages: demoMessages(shop) };
  }

  function sessionFor(storeId) {
    if (!sessions.has(storeId)) sessions.set(storeId, demoData(storeId));
    return sessions.get(storeId);
  }

  const templates = {
    pickup: 'Заказ №{order} готов. Ждём вас в пункте «{place}».',
    reminder: 'Напоминаем, что заказ №{order} ждёт вас в пункте «{place}». Пожалуйста, заберите его до конца дня.',
    delivery: 'Заказ №{order} передан в доставку. Время уточнит курьер.'
  };
  const templateNames = { pickup: 'Готовность', reminder: 'Напоминание', delivery: 'Доставка' };
  const states = {
    queued: 'В очереди', conflict: 'Конфликт пункта', unknown: 'Результат неизвестен',
    delivered: 'Доставлено', stopped: 'Остановлено'
  };
  function demoMessages({ orderStart, messageStart, place, alternate, reply, sent, replied }) {
    const order = offset => String(orderStart + offset);
    return [
      { id: messageStart, order: order(0), type: 'reminder', place, state: 'queued', time: '17:00' },
      { id: messageStart + 1, order: order(1), type: 'reminder', place, state: 'queued', time: '18:00' },
      { id: messageStart + 2, order: order(2), type: 'pickup', place: alternate, expected: place, state: 'conflict', time: '09:47' },
      { id: messageStart + 3, order: order(3), type: 'delivery', state: 'unknown', time: '09:30' },
      { id: messageStart + 4, order: order(0), type: 'pickup', place, state: 'delivered', time: sent,
        reply, replyTime: replied }
    ];
  }
  function messageText(message) {
    return templates[message.type].replace('{order}', message.order).replace('{place}', message.place);
  }
  function messageStatus(message) {
    if (message.state === 'unknown') return 'Подтверждения нет. Повторная отправка заблокирована.';
    if (message.state === 'conflict') return `В заказе «${message.expected}», в шаблоне «${message.place}». Отправка заблокирована до сверки.`;
    return message.reason || states[message.state];
  }

  const metrics = {
    all: ['Все звонки', () => true],
    in: ['Входящие', call => !call.outgoing],
    out: ['Исходящие', call => call.outgoing],
    ai: ['С участием AI', call => call.ai],
    missed: ['Пропущенные', call => call.result === results[3]],
    requests: ['Запросы перевода', call => call.requested],
    answers: ['Ответы сотрудников', call => call.answered],
    errors: ['Ошибки', call => !!call.error],
    duration: ['Средняя длительность', call => call.seconds > 0],
    cost: ['Расходы', call => call.cost > 0]
  };
  function metricValue(key, rows) {
    if (key === 'duration') return duration(Math.round(sum(rows, 'seconds') / (rows.length || 1)));
    if (key === 'cost') return money(sum(rows, 'cost'));
    return rows.length;
  }
  const inBucket = (call, days, index) => days === 1
    ? Math.floor(Number(call.time.slice(0, 2)) / 3) === index : call.age === index;
  function bucketLabel(today, days, index) {
    return days === 1 ? pad(index * 3) + ':00–' + pad(index * 3 + 2) + ':59' : dateLabel(dateAt(today, index));
  }
  function chart(today, days, rows) {
    const size = days === 1 ? 8 : days;
    const bars = Array.from({ length: size }, (_, i) => {
      const index = days === 1 ? i : size - i - 1;
      const count = rows.filter(call => inBucket(call, days, index)).length;
      return { index, count, label: bucketLabel(today, days, index) };
    });
    const maximum = Math.max(1, ...bars.map(bar => bar.count));
    return '<div class="ov-bars">' + bars.map(({ index, count, label }) =>
      `<button data-bucket="${index}" aria-label="${label}, звонков ${count}" title="${label} · ${count}">
        <strong>${count}</strong><i style="height:${count / maximum * 70}%"></i>
        <span>${days === 1 ? label.slice(0, 2) : days === 7 ? label : label.slice(0, 2)}</span>
      </button>`).join('') + '</div>';
  }

  function dashboard(today, days, rows) {
    function metric(key) {
      const [label, matches] = metrics[key];
      const selected = rows.filter(matches);
      const note = key === 'all' ? (days === 1 ? dateLabel(today) : dateLabel(dateAt(today, days - 1)) + ' – ' + dateLabel(today))
        : key === 'duration' ? 'Без пропущенных' : key === 'cost' ? 'По тарифицируемым звонкам'
        : key === 'requests' ? 'Включая принятые' : key === 'answers' ? 'Из запросов перевода'
        : Math.round(selected.length / rows.length * 100) + '% звонков';
      return `<button class="ov-metric" data-metric="${key}"><span>${label}</span>
        <strong>${metricValue(key, selected)}</strong><small>${note}</small></button>`;
    }
    return `<div class="ov-stats">${['all', 'ai', 'missed', 'errors'].map(metric).join('')}</div>
      <div class="ov-plots">
        <section class="ov-panel"><h3>Динамика звонков</h3>
          <small>${days === 1 ? 'По 3 часа' : 'По дням'} · выберите столбец для просмотра звонков</small>
          ${chart(today, days, rows)}
        </section>
        <section class="ov-panel"><h3>Результат звонка</h3>
          ${results.map((result, index) => {
            const count = rows.filter(call => call.result === result).length;
            return `<button class="ov-rank" data-result="${index}">${result}<b>${count}</b>
              <i style="width:${100 * count / rows.length}%"></i></button>`;
          }).join('')}
        </section>
      </div>
      <div class="ov-stats">${['in', 'out', 'requests', 'answers', 'duration', 'cost'].map(metric).join('')}</div>`;
  }

  const fields = { language: 'Язык', topic: 'Тема', order: 'Заказ', operator: 'Сотрудник', result: 'Результат' };
  function field(call, key) {
    return call.item[key] ?? call[key];
  }
  function matchesSearch(call, query) {
    const { id, order, customer, topic } = call.item;
    const term = query.trim().replace(/^№\s*/, '').toLowerCase();
    return [id, order, customer, topic, call.operator, call.result].some(value => value.toLowerCase().includes(term));
  }
  function callList(rows) {
    return rows.map(({ item, outgoing, time, date, operator, seconds, result, cost, error, requested, answered, ai }) =>
      `<button class="ov-row" data-case="${item.id}" data-time="${time}">
        <span><b>№${item.id}</b> · ${time}<small>${dateLabel(date)} · ${outgoing ? 'Исходящий' : 'Входящий'}</small></span>
        <span>${item.topic}<small>Заказ №${item.order} · Покупатель №${item.customer}</small></span>
        <span>${item.language}<small>${contact(item.customer)}</small></span>
        <span><b class="ov-tag ${error ? 'ov-alert' : ''}">${result}</b>
          <small>${ai ? 'AI · ' : ''}${requested && !answered ? 'Перевод запрошен' : error || operator}</small></span>
        <span>${duration(seconds)} <small>${money(cost)}</small></span>
      </button>`).join('');
  }

  function mount(container, { storeId = 'demo-1', navigation = true, onNavigate } = {}) {
    const root = document.createElement('div');
    root.className = 'ov';
    root.lang = 'ru';
    let { cases, calls, messages } = sessionFor(storeId);
    const routes = { dashboard: 'Панель звонков', history: 'История звонков', sms: 'SMS-центр' };
    let page = 'dashboard';
    let days = 7;
    let filters = {};
    let smsTab = 'queue';
    const stack = [];
    const periodCalls = () => calls.filter(call => call.age < days);
    const byOrder = order => cases.find(item => item.order === order);

    function periodPicker() {
      return `<div class="ov-switch" role="group" aria-label="Период">
        ${periods.map(([value, name]) =>
          `<button data-days="${value}" aria-pressed="${days === value}">${name}</button>`).join('')}
      </div>`;
    }
    function historyResults() {
      const key = filters.metric || 'all';
      const rows = periodCalls().filter(call => metrics[key][1](call)
        && (filters.bucket == null || inBucket(call, days, filters.bucket))
        && matchesSearch(call, filters.query || '')
        && Object.keys(fields).every(k => !filters[k] || filters[k] === field(call, k)));
      return `<div class="ov-line" role="status"><b>Звонков · ${rows.length}</b>
        <span>Средняя длительность ${metricValue('duration', rows.filter(metrics.duration[1]))} · Расходы ${money(sum(rows, 'cost'))}</span>
        </div>${rows.length ? callList(rows) : '<div class="ov-empty">Звонки не найдены. Измените период или сбросьте фильтры.</div>'}`;
    }
    function historyPage() {
      const rows = periodCalls();
      const first = cases[0];
      const options = Object.entries(fields).map(([key, title]) => {
        const values = new Set(rows.map(call => field(call, key)));
        if (filters[key]) values.add(filters[key]);
        const choices = [...values].sort();
        return `<label>${title}<select data-field="${key}"><option value="">Все</option>
          ${choices.map(value => `<option value="${value}" ${filters[key] === value ? 'selected' : ''}>${value}</option>`).join('')}
        </select></label>`;
      }).join('');
      return `<div class="ov-panel">
        <div class="ov-line"><button data-action="dashboard">← К показателям</button>
          <button data-order="${first.order}">Заказ №${first.order}</button><button data-customer="${first.customer}">Покупатель №${first.customer}</button></div>
        <div class="ov-filters">
          <label>Поиск<input type="search" autocomplete="off" placeholder="Обращение, заказ, покупатель" value="${esc(filters.query || '')}"></label>
          ${options}
        </div>
        <div class="ov-line">
          ${filters.metric ? `<b>${metrics[filters.metric][0]}</b>` : ''}
          ${filters.bucket != null ? `<b>${bucketLabel(today, days, filters.bucket)}</b>` : ''}
          <button data-action="reset">Сбросить фильтры</button>
        </div>
      </div><section class="ov-panel ov-list">${historyResults()}</section>`;
    }

    function casePage(item) {
      const timeline = item.calls.map(call => ({
        age: call.age, time: call.time, channel: call.outgoing ? 'Исходящий звонок' : 'Входящий звонок',
        text: [call.result, call.requested && 'Перевод запрошен', call.answered && call.operator,
          call.error, duration(call.seconds), money(call.cost), 'Запись недоступна'].filter(Boolean).join(' · ')
      }));
      timeline.push({ age: item.calls[0].age, time: '08:00', channel: 'Email',
        text: 'Вопрос покупателя · ' + item.question });
      for (const msg of messages.filter(msg => msg.order === item.order)) {
        timeline.push({ age: 0, time: msg.time, channel: 'SMS · ' + templateNames[msg.type],
          text: messageStatus(msg), id: msg.id });
        if (msg.reply) timeline.push({ age: 0, time: msg.replyTime, channel: 'SMS · Ответ клиента', text: msg.reply });
      }
      timeline.sort((a, b) => a.age - b.age || b.time.localeCompare(a.time));
      return `<section class="ov-panel"><h3>${item.topic} · ${item.language}</h3>
        <div class="ov-line"><button data-order="${item.order}">Заказ №${item.order}</button>
          <button data-customer="${item.customer}">Покупатель №${item.customer}</button>
          <span>${contact(item.customer)} · ${email(item.customer)}</span></div>
        <dl><div><dt>Последний факт</dt><dd>${item.fact}</dd></div>
          <div><dt>Вопрос клиента</dt><dd>${item.question}</dd></div>
          <div><dt>Ответственный</dt><dd>${item.owner}</dd></div>
          <div><dt>Обещанный срок</dt><dd>${item.deadline}</dd></div></dl>
      </section>
      <section class="ov-panel"><h3>История обращения</h3>
        ${timeline.map(event => `<div class="ov-event">
          <small>${dateLabel(dateAt(today, event.age))} · ${event.time}</small>
          <div><b>${event.channel}</b><div>${event.text}</div></div>
          ${event.id ? `<button data-message="${event.id}">Разобрать SMS</button>` : ''}
        </div>`).join('')}
      </section>`;
    }
    function entryPage(type, items) {
      const { customer } = items[0];
      return `<section class="ov-panel">
        <div class="ov-line">
          ${type === 'order' ? `<button data-customer="${customer}">Покупатель №${customer}</button>` : ''}
          <span>${contact(customer)} · ${email(customer)}</span>
        </div>
        <h3>Доступные обращения · ${items.length}</h3>
        ${items.map(item => `<div class="ov-line">
          <button data-case="${item.id}">Обращение №${item.id} · ${item.topic}</button>
          ${type === 'customer' ? `<button data-order="${item.order}">Заказ №${item.order}</button>` : ''}
          <small>${stamp(item.calls[0])} · Звонков ${item.calls.length}</small></div>`).join('')}
      </section>`;
    }

    // All demo templates use Cyrillic (UCS-2, 70 units or 67 per concatenated part).
    function parts(msg) {
      const size = messageText(msg).length;
      return size <= 70 ? 1 : Math.ceil(size / 67);
    }
    function smsPage() {
      const tabs = { queue: 'Очередь', templates: 'Шаблоны', replies: 'Ответы клиентов' };
      const switcher = Object.entries(tabs).map(([key, title]) =>
        `<button data-tab="${key}" aria-pressed="${smsTab === key}">${title}</button>`).join('');
      const content = smsTab === 'templates'
        ? Object.entries(templates).map(([key, value]) =>
          `<article><h3>${templateNames[key]}</h3><p>${value}</p></article>`).join('')
        : messages.filter(msg => smsTab === 'queue' || msg.reply).map(msg => `
          <button data-message="${msg.id}" class="ov-sms">
            <span><b>${templateNames[msg.type]} · №${msg.order}</b>
              <small>${msg.time} · ${contact(byOrder(msg.order).customer)} · Частей SMS ${parts(msg)}</small></span>
            <span>${smsTab === 'queue' ? messageText(msg) : msg.reply}</span>
            <span class="ov-tag ${['conflict', 'unknown'].includes(msg.state) ? 'ov-alert' : ''}">${states[msg.state]}</span>
          </button>`).join('');
      return `<section class="ov-panel"><div class="ov-switch">${switcher}</div>${content}</section>`;
    }
    function messagePage(msg) {
      const item = byOrder(msg.order);
      const text = messageText(msg);
      const count = parts(msg);
      return `<section class="ov-panel"><h3>${templateNames[msg.type]} · ${states[msg.state]}</h3>
        <div class="ov-line"><button data-case="${item.id}">Обращение №${item.id}</button>
          <button data-order="${item.order}">Заказ №${item.order}</button>
          <span>${contact(item.customer)} · ${msg.time}</span></div>
        <p>${text}</p><small>UCS-2 · Символов ${text.length} · Частей SMS ${count}</small>
        ${Array.from({ length: count }, (_, i) =>
          `<div class="ov-event"><b>Часть ${i + 1} из ${count}</b><span>${states[msg.state]}</span></div>`).join('')}
        ${msg.reply ? `<p><b>Ответ клиента · ${msg.replyTime}</b><br>${msg.reply}</p>` : ''}
        <p class="ov-note" role="status">${messageStatus(msg)}</p>
        ${msg.state === 'queued' ? `<h3>Смоделировать событие</h3><div class="ov-line">
          <button data-event="pickup">Заказ выдан</button>
          <button data-event="cancel">Заказ отменён</button>
          <button data-event="timeout">Нет подтверждения SMS</button></div>` : ''}
        <small>Демонстрация. Отправка SMS и изменение заказов отключены.</small>
      </section>`;
    }

    function detail({ type, id }) {
      if (type === 'message') {
        const msg = messages.find(message => message.id === id);
        if (msg) return ['SMS №' + id, messagePage(msg)];
      } else {
        const items = cases.filter(item => item[type === 'case' ? 'id' : type] === id);
        if (items.length) {
          if (type === 'case') return ['Обращение №' + id, casePage(items[0])];
          return [(type === 'order' ? 'Заказ №' : 'Покупатель №') + id, entryPage(type, items)];
        }
      }
      return ['Доступ ограничен', '<p class="ov-panel">Нет доступных обращений.</p>'];
    }
    function pageContent() {
      if (!cases.length) return '<p class="ov-empty">Нет данных для этого магазина.</p>';
      if (page === 'dashboard') return dashboard(today, days, periodCalls());
      return page === 'history' ? historyPage() : smsPage();
    }
    function render(focus = 'h2') {
      const current = stack.at(-1);
      const [title, body] = current ? detail(current) : [routes[page], pageContent()];
      const nav = navigation ? `<nav class="ov-switch" aria-label="Обзор">
        ${Object.entries(routes).map(([key, label]) =>
          `<button data-page="${key}" aria-pressed="${page === key}">${label}</button>`).join('')}
        </nav>` : '';
      root.innerHTML = `${nav}
        <header><div>${current ? '<button data-action="back">← Назад</button>' : '<small>Демо · вымышленные данные</small>'}
          <h2 tabindex="-1">${title}</h2></div>
          ${!current && cases.length && page !== 'sms' ? periodPicker() : ''}</header>${body}`;
      if (focus) (root.querySelector(focus) || root.querySelector('h2')).focus();
    }
    function setStore(id) {
      if (id === storeId) return;
      storeId = id;
      ({ cases, calls, messages } = sessionFor(storeId));
      days = 7;
      smsTab = 'queue';
      stack.length = 0;
      filters = {};
      render(root.contains(document.activeElement) ? 'h2' : null);
    }
    function open(route, selection) {
      const key = String(route).toLowerCase().replace(/[-_ ]/g, '');
      const next = { dashboard: 'dashboard', history: 'history', callhistory: 'history', sms: 'sms', smscenter: 'sms' }[key];
      if (!next) return;
      page = next;
      stack.length = 0;
      days = selection?.days ?? days;
      filters = { ...selection?.filters };
      render();
    }
    function navigate(route, filters = {}) {
      const selection = { days, filters };
      if (onNavigate) onNavigate(route, selection);
      else open(route, selection);
    }
    function show(type, id, origin) {
      if (!origin) stack.length = 0;
      stack.push({ type, id, origin });
      render();
    }
    function back() {
      if (stack.length) render(stack.pop().origin);
    }
    function onClick(event) {
      const button = event.target.closest('button');
      if (!button || !root.contains(button)) return;
      const data = button.dataset;
      const [key, value] = Object.entries(data)[0];
      const origin = `[data-${key}="${value}"]` + (data.time ? `[data-time="${data.time}"]` : '');
      if (data.page) return open(data.page);
      if (data.action === 'back') return back();
      if (data.action === 'dashboard') return navigate('dashboard');
      if (['order', 'customer', 'case', 'message'].includes(key)) {
        return show(key, key === 'message' ? Number(value) : value, origin);
      }
      if (data.days) {
        if (days !== Number(data.days)) delete filters.bucket;
        days = Number(data.days);
        return render(origin);
      }
      if (data.action === 'reset') filters = {};
      if (data.metric || data.result != null || data.bucket != null) {
        return navigate('history', data.metric ? { metric: data.metric } : data.result != null
          ? { result: results[data.result] } : { bucket: Number(data.bucket) });
      }
      if (data.tab) {
        smsTab = data.tab;
        return render(origin);
      }
      if (data.event) {
        const current = stack.at(-1);
        const msg = messages.find(message => message.id === current?.id);
        if (current?.type !== 'message' || msg?.state !== 'queued') return;
        if (data.event === 'timeout') msg.state = 'unknown';
        else {
          msg.state = 'stopped';
          msg.reason = data.event === 'pickup' ? 'Напоминание остановлено после выдачи.' : 'Напоминание остановлено после отмены.';
        }
      }
      render();
    }
    function onChange(event) {
      const key = event.target.dataset.field;
      if (key) filters[key] = event.target.value;
      else if (event.target.type === 'search') filters.query = event.target.value;
      else return;
      root.querySelector('.ov-list').innerHTML = historyResults();
    }
    function onKey(event) {
      if (event.key === 'Escape' && stack.length) {
        event.preventDefault();
        back();
      }
    }
    root.addEventListener('click', onClick);
    root.addEventListener('input', onChange);
    root.addEventListener('keydown', onKey);
    container.replaceChildren(root);
    render(null);
    return {
      open, setStore,
      getSelection: () => ({ days, filters: { ...filters } }),
      order: id => show('order', String(id)),
      customer: id => show('customer', String(id)),
      destroy() {
        root.removeEventListener('click', onClick);
        root.removeEventListener('input', onChange);
        root.removeEventListener('keydown', onKey);
        root.remove();
      }
    };
  }
  window.Overview = { mount };
})();
