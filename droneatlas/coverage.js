(() => {
  const panel = document.querySelector('#country-check');
  if (!panel) return;
  const en = document.documentElement.lang.startsWith('en');
  const locale = en ? 'en' : 'nl';
  if (typeof Intl.DisplayNames !== 'function') return;
  const labels = new Intl.DisplayNames([locale], {type:'region'});
  const byName = (a,b) => labels.of(a).localeCompare(labels.of(b), locale);
  const supported = panel.dataset.countries.split(' ').sort(byName);
  const directory = document.querySelector('#authority-directory');
  const guides = new Map(Array.from(document.querySelectorAll('#country-guides a[data-code]'), a => [a.dataset.code, a]));
  const sources = new Map(Array.from(document.querySelectorAll('#map-sources a[data-source]'), a => [a.dataset.source, a]));
  // A mapped destination and the visitor's App Store region are separate choices.
  const storeRegions = new Set(Array.from(document.querySelectorAll('#app-store-landen a[href]'),
    a => new URL(a.href).pathname.split('/')[1].toUpperCase()));
  const home = panel.querySelector('#home-country');
  const destination = panel.querySelector('#destination');
  for (const code of supported) home.add(new Option(labels.of(code), code));
  for (const code of [...supported, ...guides.keys()].sort(byName)) destination.add(new Option(labels.of(code), code));
  const result = panel.querySelector('[role=status]');
  const render = () => {
    const code = destination.value;
    result.replaceChildren();
    if (!code) return;
    const guide = guides.get(code);
    const premium = home.value && home.value !== code;
    const heading = document.createElement('strong');
    const text = document.createElement('span');
    const link = document.createElement('a');
    if (guide) {
      heading.textContent = en ? 'No in-app map' : 'Geen kaart in de app';
      text.textContent = en ? 'Premium does not add coverage here. Check the external source.' : 'Ook met Premium is hier geen plekcheck. Bekijk de externe bron.';
      link.href = guide.href;
      link.referrerPolicy = 'no-referrer';
      link.textContent = guide.textContent + ' ↗';
    } else if (premium) {
      heading.textContent = en ? 'Included in Premium' : 'Inbegrepen bij Premium';
      text.textContent = en ? 'Check this country in the app with Premium. You can open the source without Premium.' : 'Check dit land met Premium. De bron kun je ook zonder Premium openen.';
      link.href = '#premium';
      link.textContent = en ? 'Compare prices' : 'Bekijk de prijzen';
    } else {
      heading.textContent = home.value ? (en ? 'Free with ads' : 'Gratis met advertenties') : (en ? 'Free as your home country' : 'Gratis als thuisland');
      text.textContent = home.value
        ? (en ? 'Your free plan includes the map, conditions and weather for this country.' : 'De kaart, voorwaarden en het weer voor dit land zitten in de gratis versie.')
        : (en ? 'Already chose a home country? Select it above to compare.' : 'Al een thuisland gekozen? Vul het hierboven in.');
      link.href = '#beschikbaarheid';
      link.textContent = en ? 'See download options' : 'Bekijk de downloadopties';
    }
    if (!guide && storeRegions.size && !storeRegions.has(code)) {
      const region = labels.of(code);
      text.textContent = en
        ? `Map available. No verified App Store link for ${region} yet. Check your account’s store.`
        : `Kaart beschikbaar. Nog geen bevestigde App Store-link voor ${region}. Kijk in de winkel van je account.`;
    }
    result.append(heading,text,link);
    const source = sources.get(code);
    if (!guide && source) {
      const official = document.createElement('a');
      official.href = source.href;
      official.referrerPolicy = 'no-referrer';
      official.textContent = (en ? 'Official source · ' : 'Officiële bron · ') + source.textContent + ' ↗';
      result.append(official);
    }
    const extraId = {BG: 'bg-activations', IE: 'ie-notices', LV: 'lv-uasis', SK: 'sk-decisions'}[code];
    if (extraId) {
      if (code === 'BG') {
        text.textContent = en
          ? 'No coverage with Premium either. Check EASA and B-FLIP for low-flying traffic.'
          : 'Ook niet met Premium. Bekijk de regels via EASA en laagvlieggebieden bij B-FLIP.';
      }
      if (code === 'LV') {
        text.textContent = en
          ? 'No coverage with Premium either. Check LGS before each flight. Use UASIS if required.'
          : 'Ook niet met Premium. Check LGS voor elke vlucht. Gebruik UASIS als dat nodig is.';
      }
      if (code === 'IE') {
        text.textContent = en
          ? 'No coverage with Premium either. Check IAA zones and temporary notices for your flight time.'
          : 'Ook niet met Premium. Check IAA-zones en tijdelijke vluchtberichten voor je vliegtijd.';
      }
      const decisions = document.getElementById(extraId);
      if (!decisions) return;
      const more = document.createElement('a');
      more.href = decisions.href;
      more.referrerPolicy = 'no-referrer';
      more.textContent = decisions.textContent + ' ↗';
      result.append(more);
    }
    if (guide && code !== 'BG') {
      const fallback = document.createElement('a');
      fallback.href = directory.href;
      fallback.referrerPolicy = 'no-referrer';
      fallback.textContent = en ? 'Link unavailable? Find the authority via EASA' : 'Link werkt niet? Zoek de instantie via EASA';
      result.append(fallback);
    }
  };
  panel.addEventListener('change',render);
  window.addEventListener('pageshow',render);
  render();
  panel.hidden = false;
})();
