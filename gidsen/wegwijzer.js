(() => {
  const search = document.querySelector('#zoek');
  if (search) {
    const groups = [...document.querySelectorAll('.group')];
    const filter = document.querySelector('#tools');
    const status = document.querySelector('#status');
    const clean = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[-/]/g,' ');
    const update = () => {
      const terms = clean(search.value.trim()).split(/\s+/);
      let count = 0;
      for (const section of groups) {
        let visible = 0;
        for (const card of section.querySelectorAll('.entry')) {
          const content = clean(section.querySelector('h2').textContent+' '+card.textContent+' '+card.dataset.words);
          card.hidden = !terms.every(term=>content.includes(term)) || (filter.checked && !card.dataset.tool);
          if (!card.hidden) visible++;
        }
        count += visible;
        section.hidden = !visible;
        section.querySelector('.amount').textContent = visible;
      }
      status.textContent = count ? count+(count===1?' resultaat':' resultaten') : 'Geen resultaten. Probeer een korter woord of wis de filters.';
    };
    search.addEventListener('input',update);
    filter.addEventListener('change',update);
    const clear = ()=>{search.value='';filter.checked=false;update()};
    document.querySelector('#reset').addEventListener('click',()=>{clear();search.focus()});
    document.querySelectorAll('a[href*="#"]').forEach(a=>a.addEventListener('click',clear));
    window.addEventListener('pageshow',update);
    document.querySelector('.finder').hidden = false;
    update();
  }
  for(const button of document.querySelectorAll('.print')) {
    button.hidden=false;
    button.addEventListener('click',()=>window.print());
  }
})();