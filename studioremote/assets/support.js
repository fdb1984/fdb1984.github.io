(() => {
  const search = document.querySelector('#support-search');
  if (!search) return;
  const cards = [...document.querySelectorAll('[data-article]')];
  const filters = [...document.querySelectorAll('[data-category]')];
  const count = document.querySelector('#result-count');
  const empty = document.querySelector('#empty-results');
  let category = '';
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('nl');
  function update() {
    const words = normalize(search.value).trim().split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const card of cards) {
      card.hidden = (category && card.dataset.categoryName !== category) || !words.every(word => normalize(card.dataset.search).includes(word));
      if (!card.hidden) visible++;
    }
    count.textContent = `${visible} ${visible === 1 ? 'artikel' : 'artikelen'}`;
    empty.hidden = visible !== 0;
  }
  search.addEventListener('input', update);
  search.addEventListener('keydown', event => { if (event.key === 'Escape') { search.value = ''; update(); } });
  filters.forEach(button => button.addEventListener('click', () => {
    category = button.dataset.category;
    filters.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    update();
  }));
  update();
})();
