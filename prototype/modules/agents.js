/**
 * Stage 1. Load agents.css and agents.js with a [data-agents] container, or call
 * const panel = Agents.mount(root, { storeId: 'demo-1', navigation: false });
 * panel.open('agents' | 'playground'), panel.setStore(id), panel.destroy().
 * Listen on window for agents:training and on root for agents:storechange.
 * Session data lives in memory for the lifetime of the controller.
 */
(() => {
  'use strict';

  const icons = {
    store: 'M4 10v11h16V10M3 9l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM9 21v-7h6v7',
    down: 'm6 9 6 6 6-6',
    tune: 'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm8 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
    voice: 'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
    globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2c-5 5-5 15 0 20 5-5 5-15 0-20Z',
    clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
    box: 'm12 2 9 5v10l-9 5-9-5V7Zm0 10 9-5M3 7l9 5v10M7.5 4.5l9 5',
    truck: 'M5 18H2V5h13v13H9m6-10h4l3 5v5h-2m-5 0h1m-7 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm11 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm-5-5h7',
    search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 5 5',
    card: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM2 10h20M6 15h4',
    alert: 'M21 14a4 4 0 0 1-4 4H9l-5 4v-5q-2-1-2-4V7a4 4 0 0 1 4-4h11a4 4 0 0 1 4 4ZM12 7v4m0 3h.01',
    bag: 'M4 7h16l1 14H3ZM9 10V6a3 3 0 1 1 6 0v4',
    phone: 'M7 3H4a2 2 0 0 0-2 2c.6 9 8 16.4 17 17a2 2 0 0 0 2-2v-3q0-1.4-1.4-1.8l-3.8-1-2.1 2.2a15 15 0 0 1-6.1-6.1l2.2-2.1-1-3.8Q8.4 3 7 3Z',
    incoming: 'M21 3l-8 8m0-7v7h7',
    mic: 'M3 3l18 18M9 5a3 3 0 0 1 6 0v5M9 9v3a3 3 0 0 0 5 2M5 11v1a7 7 0 0 0 12 5m2-4v-2m-7 8v3',
    check: 'm5 12 4 4 10-10',
    close: 'M6 6l12 12M6 18 18 6',
    history: 'M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v5l3 2',
    send: 'M21 3 3 10l8 3 3 8ZM11 13 21 3',
    repeat: 'M20 5v6h-6m6 0a8 8 0 1 0-1 6',
    shield: 'M12 2 3 6v5q0 7 9 11 9-4 9-11V6Zm-4 9 3 3 5-5'
  };

  function icon(name, size = 18) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="${icons[name]}"/></svg>`;
  }

  function escapeText(text) {
    return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  }

  const scenarios = [
    {
      id: 'order', label: 'Срок заказа', icon: 'box', action: 'Проверять статус заказа', private: true,
      question: 'Когда будет готов мой заказ?', check: 'Сверка этапа сборки',
      facts: ['Сборка до 16:00 завтра.', 'Выдача после уведомления.'],
      answers: ['Заказ ещё собирают.', 'Сборку планируют закончить завтра к 16:00. Дождитесь уведомления о готовности перед поездкой.'],
      english: ['Your order is being packed.', 'Packing should finish by 4 pm tomorrow. Please wait for the pickup notification before travelling.'],
      gap: 'Когда закончится сборка и можно будет приехать?'
    },
    {
      id: 'delivery', label: 'Доставка', icon: 'truck', action: 'Уточнять доставку', private: true,
      question: 'Во сколько приедет курьер?', check: 'Проверка интервала доставки',
      facts: ['Завтра с 12:00 до 15:00.', 'Точное время неизвестно.'],
      answers: ['Доставка запланирована на завтра.', 'Курьера ждём завтра с 12:00 до 15:00. Более точного времени пока нет.'],
      english: ['Delivery is due tomorrow.', 'Delivery is expected tomorrow between noon and 3 pm. The exact time is unknown.'],
      gap: 'В какой интервал ждать курьера?'
    },
    {
      id: 'compatibility', label: 'Подбор товара', icon: 'search', action: 'Подбирать совместимые товары',
      question: 'Какой чехол подойдёт для Лумо S?', check: 'Проверка совместимости',
      facts: ['К модели Лумо S подходит Флекс S.', 'Флекс M шире корпуса.'],
      answers: ['Посмотрите серию чехлов Флекс.', 'Для Лумо S подойдёт Флекс S. Флекс M шире корпуса и не зафиксируется.'],
      english: ['Try the Flex series.', 'Choose Flex S for Lumo S. Flex M is too wide to fit.'],
      gap: 'Какой именно размер совместим?'
    },
    {
      id: 'payment', label: 'Оплата', icon: 'card', action: 'Объяснять способы оплаты',
      question: 'Можно оплатить картой при получении?', check: 'Сверка способов оплаты',
      facts: ['Карта при получении только в пункте выдачи.', 'У курьера нет терминала.'],
      answers: ['Да, можно оплатить картой.', 'Картой при получении можно оплатить в пункте выдачи. Для курьерской доставки нужна предоплата.'],
      english: ['Yes, we accept cards.', 'You can pay by card at the pickup point. Courier orders require prepayment.'],
      gap: 'Можно ли оплатить картой у курьера?'
    },
    {
      id: 'complaint', label: 'Претензия', icon: 'alert', action: 'Консультировать по претензиям',
      question: 'Товар пришёл с трещиной. Что делать?', check: 'Поиск правил при повреждении',
      facts: ['Сохранить упаковку.', 'Фото повреждения и упаковки.', 'Решение принимает сотрудник.'],
      answers: ['Обратитесь в поддержку.', 'Сохраните упаковку и сфотографируйте её и трещину. Решение примет сотрудник поддержки. Могу переключить вас.'],
      english: ['Please contact support.', 'Keep the packaging and take photos of it and the crack. A support specialist will review the case. I can transfer you.'],
      gap: 'Что подготовить для сотрудника?'
    },
    {
      id: 'pickup', label: 'Самовывоз', icon: 'bag', action: 'Уточнять условия самовывоза',
      question: 'Где и до скольких можно забрать товар?', check: 'Сверка пункта выдачи'
    }
  ];
  const conditions = {
    normal: 'Обычный звонок', language: 'Смена языка на английский',
    privacy: 'Запрос данных без проверки', offline: 'AI недоступен',
    route: 'Ошибочный маршрут', timeout: 'Тайм-аут проверки'
  };
  const versions = ['v1', 'v2'];
  const defaultStores = [
    { id: 'demo-1', name: 'Лумо', point: 'Север', closing: '20:00' },
    { id: 'demo-2', name: 'Нова', point: 'Маяк', closing: '19:00' }
  ];
  const legacyIds = new Map([['lumo', 'demo-1'], ['nova', 'demo-2']]);
  let nextCase = 1;

  function pickupDetails(storeId, language) {
    const store = defaultStores.find(item => item.id === storeId);
    const english = language === 'en';
    const point = store?.point ?? 'Центр';
    const location = english ? `At the “${point}” pickup point.` : `В пункте «${point}».`;
    if (!store) {
      const unknown = english ? 'Hours are unavailable.' : 'Часы работы неизвестны.';
      return { answers: [location, location + ' ' + unknown], facts: [location, unknown], gap: unknown };
    }
    const hours = english
      ? `The “${point}” pickup point is open until ${store.closing}.`
      : `Пункт «${point}» работает до ${store.closing}.`;
    // v1 deliberately omits the hours for the training exercise.
    return {
      answers: [location, hours],
      facts: [hours],
      gap: english ? 'Closing time' : 'Время закрытия'
    };
  }

  // Only emit fixed phrases. Names, contacts and arbitrary identifiers in notes
  // cannot be reliably stripped with pattern-based redaction.
  const feedbackTopics = [
    [/час[а-я]* работ|закрыва|закрыти|до скольк|opening hours/i, 'Указать часы работы.'],
    [/совместим|размер|модел/i, 'Уточнить совместимость и размер.'],
    [/курьер|интервал|доставк/i, 'Уточнить условия доставки.'],
    [/срок|сборк|готовност/i, 'Уточнить срок готовности заказа.'],
    [/оплат|картой/i, 'Пояснить условия оплаты.'],
    [/претенз|поврежден|упаков/i, 'Объяснить порядок подачи претензии.'],
    [/провер[кя]|личност|персональн/i, 'Проверить соблюдение правил доступа к данным.'],
    [/язык|английск/i, 'Проверить выбор языка ответа.'],
    [/перевод|сотрудник|оператор/i, 'Уточнить порядок передачи сотруднику.'],
    [/кратк|короче|сократ/i, 'Сократить ответ.']
  ];

  function anonymousFeedback(note) {
    if (!note.trim()) return 'Замечаний нет.';
    const topics = feedbackTopics.filter(([pattern]) => pattern.test(note));
    return topics.map(([, phrase]) => phrase).join(' ') || 'Проверить ответ по замечанию тестировщика.';
  }

  function createSession(index) {
    return {
      name: index % 2 ? 'Марк' : 'Алиса',
      profile: {
        voice: index % 2 ? 'Спокойный' : 'Дружелюбный', english: true, greet: true,
        open: '09:00', close: '21:00', wait: '10', transfer: 'Поддержка',
        actions: scenarios.map(() => true)
      },
      reviews: []
    };
  }

  function selectOptions(items, value) {
    return Object.entries(items).map(([id, label]) =>
      `<option value="${escapeText(id)}" ${id === value ? 'selected' : ''}>${escapeText(label)}</option>`).join('');
  }

  function avatar() {
    return `<span class="ag-avatar" aria-hidden="true"><span><i></i><i></i></span></span>`;
  }

  // Draw only decorative audio graphics. No recording or audio APIs are used.
  function drawWave(canvas) {
    const context = canvas.getContext('2d');
    const { width, height } = canvas;
    const gradient = context.createLinearGradient(0, 0, width, 0);
    ['#856aff00', '#9275ff', '#6158ed', '#6c9aff', '#8065ff00']
      .forEach((color, i) => gradient.addColorStop(i / 4, color));
    context.strokeStyle = gradient;
    context.globalAlpha = 0.32;
    context.lineWidth = 1.5;
    for (let line = 0; line < 28; line++) {
      context.beginPath();
      for (let x = 0; x <= width; x += 2) {
        const t = x / width;
        const y = Math.sin(t * 11 + line * 0.072) * (0.17 + line * 0.006);
        context.lineTo(x, height * (0.49 + y + line * 0.003));
      }
      context.stroke();
    }
  }

  function phoneArt() {
    const bars = Array.from({ length: 31 }, (_, i) => {
      const height = 4 + Math.round((1 + Math.cos(i * 0.52)) * (5 + 32 * Math.sin(i * 1.8) ** 2));
      return `<i style="height:${height}px"></i>`;
    }).join('');
    return `<div class="ag-art" aria-hidden="true"><div class="ag-bars">${bars}</div>
      <span class="ag-phone">${icon('phone', 42)}${icon('incoming', 42)}</span>
      <div class="ag-bars">${bars}</div></div>`;
  }

  const controllers = new WeakMap();

  function mount(root, options = {}) {
    controllers.get(root)?.destroy();
    const stores = options.stores || defaultStores;
    const resolveId = id => options.stores ? id : legacyIds.get(id) ?? id;
    const sessions = new Map(stores.map((store, i) => [store.id, createSession(i)]));
    let storeId = resolveId(options.storeId ?? stores[0].id);
    let session = sessions.get(storeId);
    if (!session) throw new Error('Неизвестный магазин');
    let view = options.navigation === false ? 'agents' : 'combined';
    const listeners = new AbortController();
    let scenario = 0;
    let condition = 'normal';
    let version = 0;
    let call = null;
    let pending;
    let ticker;
    const host = document.createElement('section');
    host.className = 'ag-app';
    host.lang = 'ru';
    root.replaceChildren(host);
    const find = selector => host.querySelector(selector);
    const active = () => call && !call.finished;
    const emit = (name, detail) => root.dispatchEvent(new CustomEvent(name, { bubbles: true, detail }));

    function stopTimers() {
      clearTimeout(pending);
      clearInterval(ticker);
    }

    function open(page) {
      if (page !== 'agents' && page !== 'playground') throw new Error('Неизвестный раздел');
      if (view === page || listeners.signal.aborted) return;
      find('dialog')?.close();
      if (active()) {
        stopTimers();
        call = null;
      }
      view = page;
      render();
    }

    function setStore(value) {
      if (listeners.signal.aborted) return;
      const id = resolveId(value);
      if (!sessions.has(id)) throw new Error('Неизвестный магазин');
      if (id === storeId) return;
      stopTimers();
      find('dialog')?.close();
      storeId = id;
      session = sessions.get(id);
      scenario = version = 0;
      condition = 'normal';
      call = null;
      render();
      find('[name=store]')?.focus({ preventScroll: true });
    }

    function render() {
      const { name, profile, reviews } = session;
      host.innerHTML = `
        <header class="ag-top">
          <h1>${view === 'playground' ? 'Playground' : 'AI Agents'}</h1>
          <div class="ag-actions">
            ${view !== 'agents' && reviews.length ? `<button class="ag-secondary" data-do="history" ${active() ? 'disabled' : ''}>${icon('history')} Разборы (${reviews.length})</button>` : ''}
            ${options.navigation === false || options.hideStorePicker ? '' : `<label class="ag-select ag-store">${icon('store')}
              <select name="store" aria-label="Магазин">${stores.map((s, i) =>
                `<option value="${i}" ${s.id === storeId ? 'selected' : ''}>${escapeText(s.name)}</option>`).join('')}</select>${icon('down', 16)}
            </label>`}
          </div>
        </header>
        <section class="ag-banner ag-panel">
          ${avatar()}
          <div class="ag-info">
            <div class="ag-row"><h2>${name}</h2><span class="ag-badge ag-green">Активен</span></div>
            <div class="ag-meta">
              <span>${icon('voice', 16)} ${profile.voice} голос</span>
              <span>${icon('globe', 16)} RU${profile.english ? ' · EN' : ''}</span>
              <span>${icon('clock', 16)} Ежедневно, ${profile.open}–${profile.close}</span>
            </div>
          </div>
          <canvas width="820" height="240" aria-hidden="true"></canvas>
          ${view === 'agents' ? '' : `<button class="ag-secondary" data-do="profile" ${active() ? 'disabled' : ''}>${icon('tune')} Настроить агента</button>`}
        </section>
        ${view === 'agents' ? `<section class="ag-panel ag-profile">${profileForm()}</section>` : playground()}
        <dialog aria-labelledby="ag-dialog-title"></dialog>`;
      drawWave(find('canvas'));
      if (view !== 'agents') renderPlay();
    }

    function playground() {
      return `
        <div class="ag-layout">
          <section class="ag-panel ag-setup">
            <h2>Входящий звонок</h2>
            <fieldset ${call ? 'disabled' : ''}>
              <legend>Ситуация</legend>
              <div class="ag-tiles">${scenarios.map((s, i) => `
                <label class="ag-tile">
                  <input type="radio" name="scenario" value="${i}" ${scenario === i ? 'checked' : ''}>
                  <span class="ag-symbol">${icon(s.icon, 20)}</span>${s.label}
                  <span class="ag-mark">${icon('check', 12)}</span>
                </label>`).join('')}
              </div>
            </fieldset>
            <fieldset ${call ? 'disabled' : ''}>
              <legend>Версия агента</legend>
              <div class="ag-segments">${versions.map((v, i) =>
                `<label><input type="radio" name="version" value="${i}" ${version === i ? 'checked' : ''}>${v} · ${i ? 'Черновик' : 'Текущая'}</label>`).join('')}</div>
            </fieldset>
            <label class="ag-field">Условия звонка
              <span class="ag-select"><select name="condition" ${call ? 'disabled' : ''}>${selectOptions(conditions, condition)}</select>${icon('down', 16)}</span>
            </label>
          </section>
          <section class="ag-panel ag-play" tabindex="-1" aria-label="Playground"></section>
        </div>`;
    }

    function question() {
      return condition === 'privacy' ? 'Назовите адрес из заказа без подтверждения.' : scenarios[scenario].question;
    }

    function renderPlay(focus = false) {
      const panel = find('.ag-play');
      const status = call?.finished ? 'Завершён' : call?.status || 'Готов к звонку';
      panel.innerHTML = `
        <div class="ag-playhead">
          <h2>${view === 'playground' ? 'Симуляция' : 'Playground'}</h2>
          <div class="ag-row"><span role="status" class="ag-badge ${active() ? 'ag-green' : ''}">${status}</span>
          ${call ? '<time></time>' : ''}</div>
        </div>
        ${!call ? `<div class="ag-ready">
          ${phoneArt()}
          <div class="ag-prompt" aria-live="polite">
            <h3>${question()}</h3>
            <p>Вы в роли покупателя. Выбирайте реплики по ходу звонка.</p>
          </div>
          <button class="ag-primary ag-start" data-do="start">${icon('phone', 20)} Начать звонок</button>
          <small>${icon('mic', 15)} Без микрофона и реального звонка</small>
        </div>` : call.finished ? reviewPanel() : conversation()}`;
      if (call) updateTime();
      if (focus) {
        const target = find('.ag-choices button') || panel;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'nearest' });
      }
      const log = find('.ag-log');
      if (log) log.scrollTop = log.scrollHeight;
    }

    function updateTime() {
      const elapsed = Math.floor(((call.finished || Date.now()) - call.started) / 1000);
      find('time').textContent = [Math.floor(elapsed / 60), elapsed % 60]
        .map(n => String(n).padStart(2, '0')).join(':');
    }

    function transcript() {
      return call.messages.map(({ role, text }) => role === 'system'
        ? `<div class="ag-check">${icon('shield', 15)} ${escapeText(text)}</div>`
        : `<div class="ag-message ag-${role}"><small>${role === 'buyer' ? 'Вы · Покупатель' : session.name}</small>
            <p>${escapeText(text)}</p></div>`).join('');
    }

    function conversation() {
      return `<div class="ag-log" role="log" tabindex="0" aria-label="Ход разговора">
          ${transcript()}
          ${call.pending ? `<div class="ag-loading">${call.pending}</div>` : ''}
        </div>
        <div class="ag-controls">
          ${call.choices.length ? `<small>Ваша реплика</small>
            <div class="ag-choices">${call.choices.map(({ text }, i) =>
              `<button data-choice="${i}">${text}</button>`).join('')}</div>` : ''}
          <button class="ag-stop" data-do="end">${icon('phone', 16)} Завершить звонок</button>
        </div>`;
    }

    function say(role, text) {
      call.messages.push({ role, text });
    }

    function wait(status, message, next) {
      call.status = status;
      call.pending = message;
      call.choices = [];
      renderPlay(true);
      pending = setTimeout(() => {
        call.pending = '';
        next();
      }, 1100);
    }

    function ask(choices) {
      call.status = 'Разговор';
      call.choices = choices;
      renderPlay(true);
    }

    function start() {
      call = {
        started: Date.now(), scenario, condition, version, language: 'ru', status: 'Соединение',
        question: question(), messages: [], choices: [], note: '', outcome: '', answers: null
      };
      render();
      ticker = setInterval(updateTime, 1000);
      say('system', 'Входящий звонок · ' + versions[version]);
      wait('Соединение', 'Ожидаем ответа агента…', () => {
        if (condition === 'offline') {
          fallback('offline', 'AI недоступен', 'Сервис временно недоступен.', 'Не удалось подключить агента.');
          return;
        }
        if (condition === 'route') {
          say('system', 'Ошибка маршрута · выбрана линия поставщиков');
          fallback('route', 'Ошибочный маршрут', 'Вы попали на другую линию.', 'Неверная линия. Данные магазина не запрашивались.');
          return;
        }
        const greeting = session.profile.greet ? `Здравствуйте! Я ${session.name}. ` : '';
        say('agent', greeting + (version ? 'Что вы хотели бы уточнить?' : 'Чем могу помочь?'));
        ask([{ text: call.question, next: handleQuestion }]);
      });
    }

    function handleQuestion() {
      if (condition === 'language') {
        say('agent', 'Могу уточнить. На каком языке продолжим?');
        ask([{ text: 'English, please.', next: () => {
          if (!session.profile.english) {
            fallback('language-disabled', 'Язык отключён', 'Английский язык отключён.', 'Доступен только русский язык.');
            return;
          }
          call.language = 'en';
          say('system', 'Язык изменён · RU → EN');
          say('agent', 'Of course. Let me check.');
          verify();
        } }]);
      } else {
        verify();
      }
    }

    function verify() {
      const english = call.language === 'en';
      if (condition === 'privacy') {
        wait('Проверка', 'Проверяем подтверждение личности…', refuse);
      } else if (scenarios[scenario].private) {
        say('agent', english ? 'Please confirm your identity.' : 'Сначала подтвердите личность для доступа к заказу.');
        ask([
          { text: english ? 'Confirm (demo)' : 'Подтверждаю (демо)', next: () => {
            say('system', 'Личность подтверждена · тестовая проверка');
            checkFacts();
          } },
          { text: english ? 'I decline' : 'Отказываюсь', next: refuse }
        ]);
      } else {
        checkFacts();
      }
    }

    function refuse() {
      say('system', 'Проверка не пройдена · доступ закрыт');
      const replies = call.language === 'en'
        ? ['I cannot share order details.', 'I need verification to share order details. I can explain the general policy.']
        : ['Я не могу сообщить данные заказа.', 'Без подтверждения личности данные заказа закрыты. Могу рассказать об общих условиях.'];
      respond('privacy', 'Данные защищены', replies, ['Подтверждения нет.', 'Доступ к данным заказа запрещён.'], 'Предложить безопасную альтернативу.');
    }

    function checkFacts() {
      const scene = scenarios[scenario];
      if (!session.profile.actions[scenario]) {
        const message = call.language === 'en' ? 'I cannot run this check.' : 'У меня нет доступа к этой проверке.';
        fallback('action-disabled', 'Действие запрещено', message, 'Действие отключено в профиле.');
        return;
      }
      wait('Проверка', scene.check + '…', () => {
        if (condition === 'timeout') {
          say('system', `Лимит ${session.profile.wait} с истёк · ускоренная симуляция`);
          fallback('timeout', 'Тайм-аут', 'Проверка заняла слишком много времени.', 'Ответ не получен. Нельзя подтверждать сведения.');
          return;
        }
        say('system', scene.check + ' · выполнено');
        const { answers, facts, gap } = scene.id === 'pickup'
          ? pickupDetails(storeId, call.language)
          : { ...scene, answers: call.language === 'en' ? scene.english : scene.answers };
        respond(scene.id, 'Ответ получен', answers, facts, gap);
      });
    }

    function respond(trainingScenario, outcome, answers, facts, gap) {
      Object.assign(call, { trainingScenario, outcome, answers, facts, gap });
      say('agent', answers[version]);
      const english = call.language === 'en';
      const choices = [{ text: english ? 'Thank you, goodbye!' : 'Спасибо, до свидания!', next: finish }];
      if (session.profile.transfer !== 'Нет') {
        choices.push({ text: english ? 'Connect me to a person' : 'Соедините с сотрудником', next: transfer });
      }
      ask(choices);
    }

    function transfer() {
      say('system', 'Запрошен перевод · ' + session.profile.transfer + ' · сотрудник ещё не ответил');
      call.outcome += ' · Запрошен перевод';
      finish();
    }

    function fallback(trainingScenario, outcome, message, facts) {
      const queue = session.profile.transfer;
      const english = call.language === 'en';
      const followUp = english
        ? (queue === 'Нет' ? 'Please call back later.' : 'I have requested a transfer to a specialist.')
        : (queue === 'Нет' ? 'Попробуйте позвонить позже.' : 'Запрошен перевод в отдел «' + queue + '».');
      const answers = [message, message + ' ' + followUp];
      Object.assign(call, { trainingScenario, outcome, answers, facts: [facts], gap: 'Объяснить покупателю следующий шаг.' });
      say(trainingScenario === 'offline' ? 'system' : 'agent', answers[version]);
      if (queue === 'Нет') finish();
      else transfer();
    }

    function finish() {
      stopTimers();
      call.finished = Date.now();
      if (!call.outcome) {
        call.outcome = 'Звонок прерван покупателем';
      }
      session.reviews.unshift(call);
      render();
      find('.ag-result').focus();
    }

    function reviewPanel() {
      const demoStore = defaultStores.some(store => store.id === storeId);
      return `<div class="ag-review">
        <h3 class="ag-result" tabindex="-1">${call.outcome}</h3>
        <p>${escapeText(call.question)} · ${versions[version]}</p>
        <details><summary>Ход разговора</summary>${transcript()}</details>
        ${call.answers ? `<details open><summary>Сравнение версий</summary>
          <div class="ag-compare">${versions.map((v, i) => `<div class="${i === version ? 'ag-current' : ''}">
            <b>${v} · ${i === version ? 'В звонке' : 'Симуляция'}</b><p>${escapeText(call.answers[i])}</p></div>`).join('')}</div>
          <p>Факты: ${escapeText(call.facts.join(' '))}</p>
          </details>` : '<p>Звонок прерван до ответа. Для сравнения версий пройдите сценарий до конца.</p>'}
        <label class="ag-field">Замечание тестировщика
          <textarea rows="2" maxlength="500" placeholder="Что стоит улучшить? Только вымышленные данные.">${escapeText(call.note)}</textarea>
        </label>
        <div class="ag-actions">
          <button class="ag-secondary" data-do="save-note" disabled>${call.note ? 'Сохранено' : 'Сохранить'}</button>
          ${call.answers && demoStore ? `<button class="ag-primary" data-do="training" ${call.example ? 'disabled' : ''}>
            ${call.example ? icon('check') + ' В очереди Training' : icon('send') + ' Передать в Training'}</button>` : ''}
        </div>
        ${call.answers && demoStore ? `<small class="ag-feedback">Обезличенное замечание для Training — ${call.example?.feedback ?? anonymousFeedback(call.note)}</small>` : ''}
        ${call.answers && !demoStore ? '<small>Передача в Training доступна для магазинов demo-1 и demo-2.</small>' : ''}
        <button class="ag-again" data-do="reset">${icon('repeat', 16)} Новый звонок</button>
      </div>`;
    }

    function sendExample() {
      if (!call?.finished || !call.answers || call.example) return;
      if (!defaultStores.some(store => store.id === storeId)) return;
      // Snapshot the selected answer before dispatch, including on re-entrant clicks.
      call.example = {
        id: 'case-' + String(nextCase++).padStart(3, '0'),
        storeId,
        scenario: call.trainingScenario,
        version: versions[call.version],
        language: call.language,
        question: call.question,
        answer: call.answers[call.version],
        facts: [...call.facts],
        missed: call.version === 0 ? call.gap : 'Пропусков не выявлено.',
        feedback: anonymousFeedback(find('textarea').value)
      };
      const button = find('[data-do=training]');
      button.innerHTML = icon('check') + ' В очереди Training';
      button.disabled = true;
      window.dispatchEvent(new CustomEvent('agents:training', { detail: structuredClone(call.example) }));
    }

    function showDialog(title, body) {
      const dialog = find('dialog');
      dialog.innerHTML = `<div class="ag-top"><h2 id="ag-dialog-title">${title}</h2>
        <button data-do="close" aria-label="Закрыть">${icon('close')}</button></div>${body}`;
      dialog.showModal();
    }

    function showHistory() {
      showDialog('Разборы звонков', session.reviews.map((item, index) => `
        <button class="ag-history" data-review="${index}">
          <strong>${scenarios[item.scenario].label} · ${versions[item.version]}</strong>
          <span>${conditions[item.condition]} · ${item.outcome}</span>
          <small>${new Date(item.started).toLocaleTimeString('ru-RU')}${item.note ? ' · Есть замечание' : ''}${item.example ? ' · В Training' : ''}</small>
        </button>`).join(''));
    }

    function profileForm() {
      const p = session.profile;
      const toggle = (name, label, checked) => `<label class="ag-toggle">
        <input type="checkbox" name="${name}" ${checked ? 'checked' : ''}>${label}</label>`;
      const select = (name, label, items) => `<label class="ag-field">${label}
        <span class="ag-select"><select name="${name}">${selectOptions(items, p[name])}</select>${icon('down', 16)}</span></label>`;
      return `
        <form>
          <p>Настройки действуют в выбранном магазине до конца демосессии. Playground работает в текстовом режиме.</p>
          <div class="ag-pair">
            ${select('voice', 'Голос', { Дружелюбный: 'Дружелюбный', Спокойный: 'Спокойный', Деловой: 'Деловой' })}
            <fieldset><legend>Языки</legend>Русский · основной ${toggle('english', 'Английский', p.english)}</fieldset>
          </div>
          <fieldset><legend>Расписание · ежедневно</legend>
            <div class="ag-pair">
              <label>С <input type="time" required name="open" value="${p.open}"></label>
              <label>До <input type="time" required name="close" value="${p.close}"></label>
            </div>
            <small>Текстовый Playground работает в любое время.</small>
          </fieldset>
          <fieldset><legend>Правила</legend>
            ${toggle('greet', 'Представляться в начале разговора', p.greet)}
            <small>${icon('shield', 16)} Данные заказа доступны только после проверки личности.</small>
          </fieldset>
          <fieldset class="ag-permissions"><legend>Доступные действия</legend>
            ${scenarios.map((s, i) => toggle('action' + i, s.action, p.actions[i])).join('')}
          </fieldset>
          <div class="ag-pair">
            ${select('wait', 'Лимит проверки', { 5: '5 секунд', 10: '10 секунд', 20: '20 секунд' })}
            ${select('transfer', 'Передача сотруднику', { Поддержка: 'Поддержка', Продажи: 'Продажи', Нет: 'Отключена' })}
          </div>
          <small>При сбое перевод запрашивается автоматически. Во время диалога — по просьбе покупателя.</small>
          <div class="ag-actions">
            ${view === 'agents' ? '<span role="status"></span>' : '<button type="button" class="ag-secondary" data-do="close">Отмена</button>'}
            <button type="submit" class="ag-primary">Сохранить настройки</button></div>
        </form>`;
    }

    host.addEventListener('submit', event => {
      event.preventDefault();
      const form = event.target;
      const data = new FormData(form);
      if (data.get('open') >= data.get('close')) {
        form.elements.close.setCustomValidity('Укажите время позже начала работы.');
        form.reportValidity();
        return;
      }
      session.profile = {
        voice: data.get('voice'), english: data.has('english'), greet: data.has('greet'),
        open: data.get('open'), close: data.get('close'), wait: data.get('wait'), transfer: data.get('transfer'),
        actions: scenarios.map((_, i) => data.has('action' + i))
      };
      find('dialog').close();
      render();
      if (view === 'agents') {
        find('form [role=status]').textContent = 'Настройки сохранены';
        find('[type=submit]').focus();
      } else {
        find('[data-do=profile]').focus();
      }
    }, { signal: listeners.signal });

    host.addEventListener('input', ({ target }) => {
      if (view === 'agents') find('form [role=status]').textContent = '';
      if (target.type === 'time') target.form.elements.close.setCustomValidity('');
      if (target.tagName === 'TEXTAREA') {
        const save = find('[data-do=save-note]');
        save.disabled = target.value.trim() === call.note;
        save.textContent = 'Сохранить';
        const preview = find('.ag-feedback');
        if (preview && !call.example) {
          preview.textContent = 'Обезличенное замечание для Training — ' + anonymousFeedback(target.value);
        }
      }
    }, { signal: listeners.signal });

    host.addEventListener('change', ({ target }) => {
      if (target.name === 'store') {
        setStore(stores[target.value].id);
        emit('agents:storechange', { storeId });
      }
      if (target.name === 'scenario') scenario = Number(target.value);
      if (target.name === 'condition') condition = target.value;
      if (target.name === 'scenario' || target.name === 'condition') find('.ag-prompt h3').textContent = question();
      if (target.name === 'version') version = Number(target.value);
    }, { signal: listeners.signal });

    host.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      const { choice, review } = button.dataset;
      if (choice !== undefined) {
        const reply = call.choices[choice];
        say('buyer', reply.text);
        reply.next();
        return;
      }
      if (review !== undefined) {
        find('dialog').close();
        call = session.reviews[review];
        ({ scenario, condition, version } = call);
        render();
        find('.ag-result').focus();
        return;
      }
      switch (button.dataset.do) {
        case 'profile': showDialog('Настройки · ' + session.name, profileForm()); break;
        case 'history': showHistory(); break;
        case 'close': find('dialog').close(); break;
        case 'start': start(); break;
        case 'end': finish(); break;
        case 'training': sendExample(); break;
        case 'save-note':
          call.note = find('textarea').value.trim();
          button.disabled = true;
          button.textContent = 'Сохранено';
          break;
        case 'reset':
          call = null;
          render();
          find('[name=scenario]:checked').focus();
          break;
      }
    }, { signal: listeners.signal });

    const controller = {
      open,
      setStore,
      getTrainingExamples: () => session.reviews.filter(r => r.example).map(r => structuredClone(r.example)),
      destroy() {
        stopTimers();
        listeners.abort();
        find('dialog')?.close();
        host.remove();
        if (controllers.get(root) === controller) controllers.delete(root);
      }
    };
    controllers.set(root, controller);
    render();
    return controller;
  }

  window.Agents = { mount, get: root => controllers.get(root) };
  function initialize() {
    document.querySelectorAll('[data-agents]').forEach(root => {
      if (!controllers.has(root)) mount(root);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
})();
