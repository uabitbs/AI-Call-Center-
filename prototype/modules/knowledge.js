// Stage 1. The session, including previously received case IDs, lives only in this page.
(() => {
  'use strict'

  const stores = new Map()
  const mounts = new WeakMap()
  const views = new Set()
  const languages = { ru: 'Русский', en: 'English', uk: 'Українська', de: 'Deutsch', pl: 'Polski' }
  const statuses = {
    live: 'Опубликовано', draft: 'Черновик', pending: 'На согласовании',
    received: 'На разборе', rejected: 'Отклонено', approved: 'Принято', reviewed: 'Разобрано'
  }
  const icons = {
    book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
    edit: 'M13 6l5 5M4 20l5-1L21 7l-4-4L5 15z',
    globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18',
    shop: 'M4 11v10h16V11M9 21v-6h6v6M2 9l2-6h16l2 6q-2 5-5 1-2 4-5 0-2 4-5 0-3 4-5-1',
    check: 'M4 12l5 5L20 6',
    history: 'M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l3 2',
    spark: 'M10 3q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9M19 2v6m-3-3h6',
    arrow: 'M4 12h16m-6-6 6 6-6 6'
  }

  const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[key]}"/></svg>`
  const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
  const badge = state => `<span class="k-badge k-${state}">${statuses[state]}</span>`
  const button = (action, label, style = '', symbol = '') =>
    `<button type="button" class="${style}" data-action="${action}">${symbol ? icon(symbol) : ''}${label}</button>`
  const text = s => `<p class="k-text">${escape(s)}</p>`
  const language = code => Object.hasOwn(languages, code) ? languages[code] : code
  const now = () => new Date().toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })
  const live = article => article.versions.at(-1)
  const versionLabel = v => `v${v.number} · ${escape(language(v.language))} · ${v.author} · ${v.date}`

  function article(key, title, body, common = false) {
    return { key, title, common, draft: null, versions: body ? [{
      number: 1, body, language: 'ru', author: 'Анна Орлова', date: '12 мая 2026 г.'
    }] : [] }
  }

  const common = [
    article('privacy', 'Проверка личности', 'Перед проверкой заказа запросите код подтверждения. Без проверки не сообщайте сведения о заказе.', true),
    article('operator', 'Передача сотруднику', 'Если вопрос требует ручной проверки, предложите соединить покупателя с сотрудником.', true)
  ]

  const pickupPoints = new Map([
    ['demo-1', { point: 'Север', until: '20:00' }],
    ['demo-2', { point: 'Маяк', until: '19:00' }]
  ])
  const pickupPoint = id => pickupPoints.get(id) || { point: 'Центр', until: '19:00' }

  function getStore(id) {
    if (!stores.has(id)) {
      const { point, until } = pickupPoint(id)
      stores.set(id, {
        cases: new Map(),
        articles: [
          article('pickup', 'Самовывоз заказа', `Заказ можно забрать в пункте «${point}» до ${until}.`),
          article('delivery', 'Условия доставки', 'Доступные интервалы доставки отображаются при оформлении заказа.'),
          article('payment', 'Способы оплаты', 'При оформлении заказа можно оплатить покупку банковской картой.'),
          article('order', 'Сроки заказа', 'После проверки личности уточните статус и ожидаемую дату готовности заказа.'),
          article('compatibility', 'Подбор и совместимость', 'Для проверки совместимости уточните модель устройства и тип разъёма.'),
          article('complaint', 'Работа с претензиями', 'Уточните причину обращения и предложите передать вопрос специалисту.')
        ]
      })
    }
    return stores.get(id)
  }

  const outcomes = new Map([
    ['privacy', 'Нет подтверждения личности'],
    ['offline', 'Агент недоступен'],
    ['route', 'Ошибка маршрута'],
    ['timeout', 'Время ожидания истекло'],
    ['action-disabled', 'Действие отключено'],
    ['language-disabled', 'Язык отключён']
  ])

  // The original stage 1 Playground kept the selected topic on failure.
  const legacyFacts = new Set([
    'Доступ к данным заказа запрещён.', 'Не удалось подключить агента.',
    'Неверная линия. Данные магазина не запрашивались.',
    'Ответ не получен. Нельзя подтверждать сведения.',
    'Действие отключено в профиле.', 'Доступен только русский язык.'
  ])

  function receive({ detail }) {
    const fields = ['id','storeId','scenario','version','language','question','answer','missed','feedback']
    if (!detail || !fields.every(k => typeof detail[k] === 'string' && detail[k].trim())) return
    if (!Array.isArray(detail.facts) || !detail.facts.every(f => typeof f === 'string')) return
    const store = getStore(detail.storeId)
    if (store.cases.has(detail.id)) return

    const data = Object.fromEntries(fields.map(k => [k, detail[k]]))
    data.facts = [...detail.facts]
    // Only the six predefined store topics can be used as article targets.
    const topic = store.articles.find(a => a.key === data.scenario)
    const item = { data, state: 'received' }
    if (!topic || data.facts.some(fact => legacyFacts.has(fact))) {
      item.reason = outcomes.get(data.scenario) || (topic ? 'Особый исход' : 'Неизвестная тема')
    } else {
      item.target = findTarget(store, data) || topic
      item.proposal = data.language === 'ru'
        ? [data.answer, ...data.facts.filter(f => !data.answer.includes(f))].join(' ')
        : data.answer
    }
    store.cases.set(data.id, item)
    for (const view of views) view.incoming(data.storeId)
  }

  function findTarget(store, data) {
    return store.articles.find(a => a.key === data.scenario &&
      (live(a)?.language === data.language || a.draft?.language === data.language))
  }

  function sample(storeId) {
    const { point, until } = pickupPoint(storeId)
    receive({ detail: {
      id: 'w3-sample-pickup', storeId, scenario: 'pickup', version: 'v1', language: 'ru',
      question: 'Где и до какого времени забрать заказ?', answer: `В пункте «${point}».`,
      facts: [`Пункт «${point}» работает до ${until}.`],
      missed: 'Время закрытия', feedback: 'Указать часы работы.'
    } })
  }

  // Replay routes only the corrected scenario and language to the proposed article.
  function replay(item, example) {
    const applies = item.data.scenario === example.scenario
      && item.data.language === example.language
    return applies ? item.proposal : example.answer
  }

  function compare(item) {
    const { data, control } = item
    const pair = (title, question, before, after) => `
      <section class="k-pair"><h4>${title}</h4>${text(question)}
        <div class="k-columns"><div><b>До</b>${text(before)}</div>
          <div><b>После</b>${text(after)}</div></div></section>`
    return `<h3>Сравнение ответов</h3>
      ${pair('Исходная ситуация', data.question, data.answer, replay(item, data))}
      ${pair('Контрольный пример', control.question, control.answer, replay(item, control))}`
  }

  function mount(container, options = {}) {
    mounts.get(container)?.destroy()
    const root = document.createElement('section')
    root.className = 'w3-knowledge'
    container.append(root)
    let storeId = options.storeId || 'demo-1'
    let role = options.role ?? 'editor'
    let page = 'knowledge'
    let selected, currentCase, edit, confirmation
    let filter = 'all'
    let query = ''
    let destroyed = false
    const store = () => getStore(storeId)
    const editor = () => role === 'editor'
    const approver = () => role === 'approver'
    const roleName = () => editor() ? 'Редактор' : approver() ? 'Согласующий' : 'Только чтение'
    const articles = () => [...store().articles, ...common]
    const cases = () => [...store().cases.values()].reverse()
    const find = selector => root.querySelector(selector)

    function articlesList() {
      const matches = articles().map((a, index) => {
        if ((filter === 'common' && !a.common) || (filter === 'shop' && a.common)) return ''
        const fields = [a.title, live(a)?.body, a.draft?.body, live(a)?.author, live(a)?.language]
        if (!fields.join(' ').toLowerCase().includes(query.trim().toLowerCase())) return ''
        const scope = a.common ? 'Общая' : 'Магазин'
        return `<button type="button" class="k-entry" data-action="article" data-index="${index}" aria-pressed="${selected === a}">
          <span class="k-icon ${a.common ? 'k-global' : ''}">${icon(a.common ? 'globe' : 'shop')}</span>
          <span>${escape(a.title)}<small>${scope} · ${live(a) ? 'v'+live(a).number : 'Без публикации'}${a.draft ? ' · '+statuses[a.draft.state] : ''}</small></span></button>`
      }).join('')
      return matches || '<p class="k-empty">Статьи не найдены</p>'
    }

    function library() {
      return `<div class="k-filters"><label>${icon('search')}<input type="search" aria-label="Поиск по статьям" value="${escape(query)}" placeholder="Поиск по статьям"></label>
        <div class="k-switch">${[['all','Все'],['common','Общие'],['shop','Магазин']].map(([value,label]) =>
          `<button type="button" data-action="filter" data-filter="${value}" aria-pressed="${filter === value}">${label}</button>`).join('')}</div></div>
        <div class="k-list">${articlesList()}</div>`
    }

    function queue() {
      const items = cases()
      if (!items.length) return '<p class="k-empty">Новых ситуаций пока нет</p>'
      const section = (title, entries) => entries.length ? `
        <div class="k-queue"><strong>${title}</strong><span>${entries.length}</span></div>
        ${entries.map(([index, item]) => `
          <button type="button" class="k-entry" data-action="case" data-index="${index}" aria-pressed="${item === currentCase}">
          <span>${escape(item.data.question)}<small>${escape(item.reason || item.data.scenario)} · ${escape(item.data.version)} · ${escape(item.data.language)}</small>
          ${badge(item.state)}</span></button>`).join('')}` : ''
      const entries = [...items.entries()]
      return `<div class="k-list">
        ${section('Только разбор', entries.filter(([, item]) => !item.target))}
        ${section('Правки статей', entries.filter(([, item]) => item.target))}
      </div>`
    }

    function decision(a) {
      if (!approver()) return '<small>Решение доступно согласующему.</small>'
      if (confirmation?.kind === 'publish' && confirmation.article === a) {
        return prompt('Опубликовать эту правку?', 'publish', 'Да, опубликовать')
      }
      return `<div class="k-actions">${button('ask-publish','Опубликовать','k-primary','check')}
        ${button('reject-draft','Отклонить','k-danger')}</div>`
    }

    function prompt(question, action, label) {
      return `<div class="k-prompt"><strong>${question}</strong><div class="k-actions">
        ${button(action,label,'k-primary')}${button('cancel','Отмена')}</div></div>`
    }

    function draftPanel(a) {
      if (edit) {
        const choices = new Set([edit.language, ...Object.keys(languages)])
        return `<div class="k-section">${badge('draft')}
          <label>Язык<select data-field="language">${[...choices].map(code =>
            `<option value="${escape(code)}" ${edit.language === code ? 'selected' : ''}>${escape(language(code))}</option>`).join('')}</select></label>
          <label>Текст статьи<textarea rows="5" data-field="body">${escape(edit.body)}</textarea></label>
          <div class="k-actions">${button('save','Сохранить черновик','k-primary')}${button('cancel','Отмена')}</div></div>`
      }
      const d = a.draft
      if (!d) return ''
      const pending = d.state === 'pending'
      return `<div class="k-section">${badge(d.state)}
        <small>${escape(language(d.language))} · ${d.author} · ${d.date}</small>${text(d.body)}
        ${d.item ? compare(d.item) : ''}
        ${pending ? decision(a) : editor() ? `<div class="k-actions">
          ${button('submit','На согласование','k-primary','arrow')}${button('edit','Изменить','', 'edit')}
          ${button('discard','Удалить черновик','k-danger')}</div>` : ''}</div>`
    }

    function history(a) {
      if (a.versions.length < 2) return ''
      return `<div class="k-section"><h3>${icon('history')} История версий</h3>
        ${a.versions.slice(0,-1).reverse().map(v => `
          <details ${confirmation?.version === v ? 'open' : ''}><summary>${versionLabel(v)}</summary>${text(v.body)}
          ${!a.draft && !edit && approver() ? (confirmation?.version === v ?
            prompt(`Восстановить v${v.number} как новую версию?`, 'restore', 'Да, восстановить') :
            `<button type="button" data-action="ask-restore" data-version="${v.number}">Восстановить v${v.number}</button>`) : ''}
          </details>`).join('')}</div>`
    }

    function articleView(a) {
      const v = live(a)
      return `<div class="k-top"><div><small>${a.common ? 'Общая для всех магазинов' : 'Магазин · '+escape(storeId)}</small>
        <h2 tabindex="-1">${escape(a.title)}</h2></div>
        ${editor() && !a.draft && !edit ? button('edit','Редактировать','','edit') : ''}</div>
        <div class="k-section">${v ? badge('live') + `<small>${versionLabel(v)}${v.origin ? ' · Восстановлено из v'+v.origin : ''}</small>` + text(v.body) :
          '<small>Статья ещё не опубликована.</small>'}</div>
        ${draftPanel(a)}${history(a)}`
    }

    function caseView(item) {
      if (!item) return `<div class="k-welcome"><span class="k-icon">${icon('spark')}</span><h2 tabindex="-1">Разбор ответа агента</h2>
        <p>Передайте замечание из Playground или откройте учебный пример.</p>
        ${button('sample','Разобрать пример','k-primary','arrow')}</div>`
      const { data, target, state } = item
      const open = state === 'received'
      const context = `<div class="k-top"><div><small>${escape(data.scenario)} · ${escape(data.version)} · ${escape(language(data.language))}</small>
          <h2 tabindex="-1">${escape(data.question)}</h2></div>${badge(state)}</div>
        <div class="k-section"><h4>Ответ агента</h4>${text(data.answer)}
          <h4>Факты</h4><ul>${data.facts.map(f => `<li>${escape(f)}</li>`).join('') || '<li>Нет данных</li>'}</ul>
          <div class="k-alert"><b>Упущено</b>${text(data.missed)}<b>Замечание тестировщика</b>${text(data.feedback)}</div></div>`
      if (!target) return context + `<div class="k-section">
        <h3>${escape(item.reason)}</h3><p>Только разбор ситуации. Изменение статей для этого примера недоступно.</p>
        ${open && editor() ? button('review','Завершить разбор','','check') : ''}</div>`
      return context + `<div class="k-section"><small>Статья магазина · ${escape(target.title)}</small>
          ${open && editor() ? `<label>Предложение<textarea rows="4" data-field="proposal">${escape(item.proposal)}</textarea></label>
            <div class="k-actions">${button('compare','Сравнить ответы','k-primary','spark')}${button('decline','Отклонить предложение','k-danger')}</div>` :
            '<h4>Предложение</h4>'+text(item.proposal)}
          <div class="k-comparison">${item.control ? compare(item) : ''}
          ${open && item.control && editor() ? button('send','Отправить на согласование','k-primary','arrow') : ''}</div>
          ${state === 'pending' ? decision(target) : ''}
          ${state === 'approved' ? `<p>Опубликовано в версии v${item.published}.</p>` : ''}
        </div>`
    }

    function render(focus) {
      if (destroyed) return
      const training = page === 'training'
      if (!currentCase) currentCase = cases()[0]
      if (!selected || !articles().includes(selected)) selected = articles()[0]
      root.innerHTML = `
        ${options.navigation === false ? '' : `<nav aria-label="Знания">
          <button type="button" data-action="knowledge" aria-pressed="${!training}">${icon('book')}База знаний</button>
          <button type="button" data-action="training" aria-pressed="${training}">${icon('spark')}Обучение ИИ</button></nav>`}
        <div class="k-heading"><h1 tabindex="-1">${training ? 'Обучение ИИ' : 'База знаний'}</h1>
          <div>${icon('shop')}${escape(storeId)} <span>·</span> ${roleName()}</div></div>
        <div class="k-layout"><aside>${training ? queue() : library()}</aside>
          <article>${training ? caseView(currentCase) : articleView(selected)}</article></div>
        <div class="k-notice" role="status"></div>`
      if (focus) find(focus)?.focus()
    }

    function notice(message) {
      find('.k-notice').textContent = message
    }

    function update(message, focus = 'h2') {
      confirmation = edit = null
      render(focus)
      if (message) notice(message)
      for (const other of views) {
        if (other !== view) other.changed(storeId, selected?.common && page === 'knowledge')
      }
    }

    function makeDraft(body, lang, item = null) {
      return { body, language: lang, state: item ? 'pending' : 'draft',
        author: 'Редактор', date: now(), item }
    }

    function publish(a, source, origin) {
      const number = a.versions.length + 1
      a.versions.push({ number, body: source.body, language: source.language,
        author: 'Согласующий', date: now(), origin })
      if (source.item) {
        source.item.state = 'approved'
        source.item.published = number
      }
      a.draft = null
      update(origin ? `Версия v${origin} восстановлена как v${number}.` : `Опубликована версия v${number}.`)
    }

    function decide(action, a, control) {
      if (!approver() || !articles().includes(a)) return
      const draft = a.draft
      if (draft?.state === 'pending') {
        if (page === 'training' && draft.item !== currentCase) return
        if (action === 'ask-publish') {
          confirmation = { kind: 'publish', article: a, draft }
          render('[data-action="publish"]')
        }
        if (action === 'publish' && confirmation?.draft === draft) publish(a, draft)
        if (action === 'reject-draft') {
          if (draft.item) draft.item.state = 'rejected'
          a.draft = null
          if (!live(a)) store().articles = store().articles.filter(entry => entry !== a)
          update('Правка отклонена. Публикация не изменилась.')
        }
      } else if (!draft && page === 'knowledge') {
        if (action === 'ask-restore') {
          const version = a.versions.find(v => v.number === Number(control.dataset.version))
          if (!version || version === live(a)) return
          confirmation = { kind: 'restore', article: a, version }
          render('[data-action="restore"]')
        }
        if (action === 'restore' && confirmation?.article === a && confirmation.kind === 'restore') {
          publish(a, confirmation.version, confirmation.version.number)
        }
      }
    }

    function editArticle(action) {
      if (!editor() || selected.draft?.state === 'pending') return
      const source = selected.draft || live(selected)
      if (action === 'edit') {
        edit = { body: source.body, language: source.language }
        render('textarea')
      }
      if (action === 'save' && edit) {
        if (!edit.body.trim()) return notice('Введите текст статьи.')
        if (edit.body.trim() === live(selected).body && edit.language === live(selected).language) {
          return notice('Текст и язык совпадают с опубликованной версией.')
        }
        selected.draft = makeDraft(edit.body.trim(), edit.language)
        update('Черновик сохранён.')
      }
      if (action === 'submit' && selected.draft) {
        selected.draft.state = 'pending'
        update('Черновик отправлен на согласование.')
      }
      if (action === 'discard' && selected.draft) {
        selected.draft = null
        update('Черновик удалён.')
      }
    }

    function train(action) {
      const item = currentCase
      if (!editor() || item?.state !== 'received') return
      if (!item.target) {
        if (action === 'review') {
          item.state = 'reviewed'
          update('Разбор завершён.')
        }
        return
      }
      if (action === 'decline') {
        item.state = 'rejected'
        update('Предложение отклонено.')
      }
      if (action === 'compare') {
        item.proposal = item.proposal.trim()
        if (!item.proposal || item.proposal === item.data.answer.trim()) {
          return notice('Уточните предложение. Оно должно отличаться от исходного ответа.')
        }
        const payment = item.target.key !== 'payment'
        const control = store().articles.find(a => a.key === (payment ? 'payment' : 'delivery'))
        item.control = {
          question: payment ? 'Как оплатить заказ?' : 'Где посмотреть интервалы доставки?',
          scenario: control.key, language: live(control).language, answer: live(control).body
        }
        render('[data-action="send"]')
      }
      if (action === 'send' && item.control) {
        const a = findTarget(store(), item.data) || article(item.target.key, item.target.title, null)
        if (a.draft) return notice('У этой статьи уже есть правка. Завершите её согласование в базе знаний.')
        if (live(a)?.body === item.proposal) return notice('Предложение уже опубликовано.')
        if (!store().articles.includes(a)) store().articles.push(a)
        item.target = a
        item.state = 'pending'
        a.draft = makeDraft(item.proposal, item.data.language, item)
        update('Предложение отправлено на согласование.')
      }
    }

    function onClick(event) {
      const control = event.target.closest('button[data-action]')
      if (!control || !root.contains(control)) return
      const { action, index } = control.dataset
      if (action === 'knowledge' || action === 'training') return open(action)
      if (action === 'sample') return sample(storeId)
      if (action === 'cancel') {
        confirmation = edit = null
        return render('h2')
      }
      if (action === 'filter') {
        filter = control.dataset.filter
        return render('.k-switch [aria-pressed="true"]')
      }
      if (action === 'article' || action === 'case') {
        if (action === 'article') selected = articles()[index]
        else currentCase = cases()[index]
        confirmation = edit = null
        return render('h2')
      }
      if (approver()) return decide(action, page === 'training' ? currentCase?.target : selected, control)
      if (page === 'training') train(action)
      else editArticle(action)
    }

    function onInput({ target }) {
      if (target.type === 'search') {
        query = target.value
        find('.k-list').innerHTML = articlesList()
        return
      }
      if (!editor()) return
      const field = target.dataset.field
      if (edit && (field === 'body' || field === 'language')) edit[field] = target.value
      if (field === 'proposal' && currentCase?.target && currentCase.state === 'received') {
        currentCase.proposal = target.value
        currentCase.control = null
        find('.k-comparison').replaceChildren()
      }
      notice('')
    }

    function open(name) {
      if (destroyed || !['knowledge','training'].includes(name)) return
      page = name
      edit = confirmation = null
      render()
    }

    function setStore(id) {
      if (destroyed || !id || id === storeId) return
      storeId = id
      currentCase = selected = null
      query = ''
      filter = 'all'
      open(page)
    }

    function setRole(nextRole) {
      if (destroyed || nextRole === role) return
      role = nextRole
      open(page)
    }

    function destroy() {
      if (destroyed) return
      destroyed = true
      root.removeEventListener('click', onClick)
      root.removeEventListener('input', onInput)
      views.delete(view)
      if (!views.size) window.removeEventListener('agents:training', receive)
      mounts.delete(container)
      root.remove()
    }

    const view = {
      incoming(id) {
        if (id !== storeId) return
        if (page !== 'training' || root.closest('[hidden]')) {
          currentCase = cases()[0]
          return
        }
        if (!currentCase) render()
        else find('aside').innerHTML = queue()
      },
      changed(id, shared) {
        if (!shared && id !== storeId) return
        confirmation = edit = null
        render()
      }
    }
    const api = { open, setStore, setRole, destroy }
    mounts.set(container, api)
    if (!views.size) window.addEventListener('agents:training', receive)
    views.add(view)
    root.addEventListener('click', onClick)
    root.addEventListener('input', onInput)
    render()
    return api
  }

  window.Knowledge = { mount }
})()
