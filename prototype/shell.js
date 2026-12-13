(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const shop = byId('shop');
  const role = byId('role');
  const status = byId('status');
  const links = [...document.querySelectorAll('.rail a')];
  const options = { navigation: false, storeId: shop.value };
  const views = {
    overview: Overview.mount(byId('overview'), { ...options, onNavigate: navigate }),
    knowledge: Knowledge.mount(byId('knowledge'), { ...options, role: role.value }),
    agents: Agents.mount(byId('agents'), options)
  };
  const routes = new Map([
    ['dashboard', 'overview'], ['history', 'overview'], ['sms', 'overview'],
    ['agents', 'agents'], ['playground', 'agents'],
    ['knowledge', 'knowledge'], ['training', 'knowledge']
  ]);
  // Only an entry ID goes into browser history. Search and filters live in this store session.
  const selections = new Map();
  let nextEntry = 0;
  const newEntry = () => ({ overview: `${performance.timeOrigin}-${++nextEntry}` });
  let activeEntry;
  let current;

  function navigate(route, selection) {
    history.pushState(newEntry(), '', '#' + route);
    show(route, { selection });
  }
  function mark(route) {
    current = route;
    for (const link of links) {
      if (link.hash === '#' + route) {
        link.setAttribute('aria-current', 'page');
        link.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        document.title = link.textContent + ' · AI Call Center';
      } else link.removeAttribute('aria-current');
    }
  }
  function show(route, { focus = true, selection } = {}) {
    if (!routes.has(route)) route = 'dashboard';
    // At hashchange the URL already points to the destination, but the view still holds the old selection.
    if (activeEntry) selections.set(activeEntry, views.overview.getSelection());
    activeEntry = null;
    if (route === 'dashboard' || route === 'history') {
      if (!history.state?.overview) history.replaceState(newEntry(), '');
      activeEntry = history.state.overview;
    }
    const group = routes.get(route);
    const unavailable = group === 'overview' && !views.overview.setStore && shop.value !== 'demo-1';
    if (current === 'playground' && group !== 'agents') views.agents.open('agents');
    status.hidden = true;
    for (const id of Object.keys(views)) byId(id).hidden = unavailable || id !== group;
    byId('unavailable').hidden = !unavailable;
    mark(route);
    if (!unavailable) views[group].open(route, selection);
    if (focus) {
      const title = byId(unavailable ? 'unavailable' : group).querySelector('h1,h2');
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }
  function changeShop() {
    activeEntry = null;
    selections.clear();
    for (const view of Object.values(views)) view.setStore?.(shop.value);
    show(current, { focus: false });
    shop.focus({ preventScroll: true });
  }
  byId('first').addEventListener('click', () => {
    shop.value = 'demo-1';
    changeShop();
  });
  shop.addEventListener('change', changeShop);
  role.addEventListener('change', () => views.knowledge.setRole(role.value));
  window.addEventListener('agents:training', ({ detail }) => {
    if (detail?.storeId !== shop.value || current !== 'playground') return;
    status.innerHTML = 'Пример передан. <a href="#training">Открыть очередь AI Training</a>';
    status.hidden = false;
  });
  window.addEventListener('hashchange', () => {
    show(location.hash.slice(1), { selection: selections.get(history.state?.overview) });
  });
  for (const link of links) link.addEventListener('click', event => {
    if (link.hash === location.hash) {
      event.preventDefault();
      show(current);
    }
  });
  show(location.hash.slice(1), { focus: false });
})();
