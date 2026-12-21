(() => {
  const quick = document.querySelector('.quickmeasure');
  if (quick) {
    const buttons = [...quick.querySelectorAll('button')];
    const result = quick.querySelector('output');
    const compare = document.querySelector('.coverstory .cta');
    buttons.forEach(btn=>btn.addEventListener('click',()=>{
      const inches=Number(btn.dataset.inches), wide=inches===34;
      const ratio=wide?21:16;
      const w=inches*2.54*ratio/Math.hypot(ratio,9);
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
      result.querySelector('strong').textContent=w.toLocaleString('nl-NL',{minimumFractionDigits:1,maximumFractionDigits:1})+' cm breed';
      result.querySelector('span').textContent='bij '+ratio+':9, zonder schermrand';
      compare.href=compare.pathname+'#size,'+inches+','+(wide?'0':'1')+','+(wide?'27,1':'34,0');
    }));
    quick.hidden=false;
  }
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
        const details=section.querySelector("details");
        if(details){details.open=!!search.value.trim()||filter.checked;details.hidden=!details.querySelector(".entry:not([hidden])")}
        for(const extra of section.querySelectorAll(".more,.coverlink"))extra.hidden=!!search.value.trim()||filter.checked;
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