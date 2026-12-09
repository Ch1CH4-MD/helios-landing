// Helios Shop interactions beyond the shared landing script.
(() => {
  const tabs = [...document.querySelectorAll('.ec-tabs [role="tab"]')];
  function selectTab(nextTab) {
    for (const tab of tabs) {
      const selected = tab === nextTab;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', event => {
      const destinations = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      if (!Object.hasOwn(destinations, event.key)) return;
      event.preventDefault();
      const nextTab = tabs[destinations[event.key]];
      selectTab(nextTab);
      nextTab.focus();
    });
  });

  const menu = document.querySelector('#shop-menu');
  const closeButton = menu.querySelector('.mnav-close');
  const triggers = document.querySelectorAll('[aria-controls="shop-menu"]');
  let openedBy;

  for (const trigger of triggers) {
    trigger.addEventListener('click', () => {
      openedBy = trigger;
      trigger.setAttribute('aria-expanded', 'true');
      closeButton.focus();
    });
  }
  closeButton.addEventListener('click', () => openedBy?.focus());
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeButton.click();
  });
  new MutationObserver(() => {
    if (menu.hidden) {
      for (const trigger of triggers) trigger.setAttribute('aria-expanded', 'false');
    }
  }).observe(menu, { attributeFilter: ['hidden'] });
})();
