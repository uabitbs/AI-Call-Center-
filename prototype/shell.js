(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const shop = byId('shop');
  const role = byId('role');
  const status = byId('status');
  const links = [...document.querySelectorAll('.rail a')];
  const options = { navigation: false, storeId: shop.value };
  const views = {
    overview: Overview.mount(byId('overview'), options),
    knowledge: Knowledge.mount(byId('knowledge'), { ...options, role: role.value }),
    agents: Agents.mount(byId('agents'), options)
  };
  const routes = new Map([
    ['dashboard', 'overview'], ['history', 'overview'], ['sms', 'overview'],
    ['agents', 'agents'], ['playground', 'agents'],
    ['knowledge', 'knowledge'], ['training', 'knowledge']
  ]);
  let current;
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
  function show(route, focus = true) {
    if (!routes.has(route)) route = 'dashboard';
    const group = routes.get(route);
    const unavailable = group === 'overview' && !views.overview.setStore && shop.value !== 'demo-1';
    if (current === 'playground' && group !== 'agents') views.agents.open('agents');
    status.hidden = true;
    for (const id of Object.keys(views)) byId(id).hidden = unavailable || id !== group;
    byId('unavailable').hidden = !unavailable;
    mark(route);
    if (!unavailable) views[group].open(route);
    if (focus) {
      const title = byId(unavailable ? 'unavailable' : group).querySelector('h1,h2');
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }
  function changeShop() {
    for (const view of Object.values(views)) view.setStore?.(shop.value);
    show(current, false);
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
  // Overview switches between the dashboard and history inside its own view.
  byId('overview').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const route = button.matches('[data-metric],[data-bucket],[data-result]') ? 'history'
      : button.matches('[data-action="dashboard"]') ? 'dashboard' : null;
    if (route) {
      mark(route);
      history.pushState(null, '', '#' + route);
    }
  });
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));
  for (const link of links) link.addEventListener('click', event => {
    if (link.hash === location.hash) {
      event.preventDefault();
      show(current);
    }
  });
  show(location.hash.slice(1), false);
})();
