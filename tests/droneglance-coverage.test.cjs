const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '../droneatlas', file), 'utf8');
for (const lang of ['nl', 'en']) test('DroneGlance country choices ' + lang, () => {
  const html = read(lang === 'nl' ? 'index.html' : 'en.html');
  const links = [...html.matchAll(/<a ([^>]+)>([^<]*)<\/a>/g)].map(([,attrs,textContent]) => {
    const attr = name => attrs.match(new RegExp(name+'="([^"]*)"'))?.[1];
    return {textContent, href:attr('href'), id:attr('id'), dataset:{code:attr('data-code'),source:attr('data-source')}};
  });
  const countryList = html.match(/id="country-check" data-countries="([^"]+)"/)[1];
  const home = {value:'', options:[], add(o){this.options.push(o.value)}};
  const destination = {...home, options:[]};
  const status = {children:[], replaceChildren(){this.children=[]},append(...nodes){this.children.push(...nodes)}};
  let render;
  const panel = {dataset:{countries:countryList},querySelector:id=>({'#home-country':home,'#destination':destination,'[role=status]':status})[id],
    addEventListener(event,fn){if(event==='change')render=fn}};
  const byId = id => links.find(link=>link.id===id);
  const document = {documentElement:{lang},getElementById:byId,createElement:()=>({}),
    querySelector:id=>id==='#country-check'?panel:byId(id.slice(1)),
    querySelectorAll:sel=>sel.startsWith('#app-store-landen') ?
      links.filter(l=>l.href?.startsWith('https://apps.apple.com/')) : links.filter(link=>link.dataset[sel.includes('data-code')?'code':'source'])};
  vm.runInNewContext(read('coverage.js'), {document,URL,window:{addEventListener(){}}, Option:class{constructor(label,value){this.value=value}}});
  assert.equal(new Set(home.options).size,13);
  assert.equal(new Set(destination.options).size,28);
  assert.equal(destination.options.length,28);
  for (const from of ['',...home.options]) for (const code of destination.options) {
    home.value=from;
    destination.value=code;
    render();
    const [heading,text,...actions]=status.children;
    const external=!home.options.includes(code);
    const premium=!external && from && from!==code;
    assert.equal(actions[0].href,external?links.find(l=>l.dataset.code===code).href:premium?'#premium':'#beschikbaarheid');
    if(external) assert.equal(heading.textContent,lang==='nl'?'Geen kaart in de app':'No in-app map');
    else assert.equal(actions[1].href,links.find(l=>l.dataset.source===code).href);
    for(const action of actions.filter(a=>a.href.startsWith('http'))) assert.equal(action.referrerPolicy,'no-referrer');
    assert.equal(text.textContent.includes('App Store'), ['AT','SI'].includes(code));
    if(code==='BG'){
      assert.equal(actions.length,2);
      assert.equal(actions[1].href,'https://b-flip.bulatsa.com/');
      assert.match(actions[1].textContent,lang==='nl'?/registratie nodig/:/registration required/);
      assert.match(text.textContent,/B-FLIP/);
    } else assert.ok(!actions.some(a=>a.href.includes('bulatsa.com')));
    if(code==='LV'){
      assert.equal(actions[0].href,'https://www.airspace.lv/drones');
      assert.match(actions[0].textContent,lang==='nl'?/Dronekaart van Letland/:/Latvian drone map/);
      assert.equal(actions[1].href,'https://droni.caa.gov.lv/en/uasis/uas-geographical-zones/flight-application-in-uas-geographical-zones/');
      assert.match(text.textContent,/Premium.*LGS.*UASIS/);
      assert.match(actions[1].textContent,lang==='nl'?/toestemming/:/approval/);
    } else assert.ok(!actions.some(a=>a.href.includes('droni.caa.gov.lv')));
    if(code==='IE'||code==='SK') assert.equal(actions[1].href,byId(code==='IE'?'ie-notices':'sk-decisions').href);
  }
  destination.value='';
  render();
  assert.equal(status.children.length,0);
});
