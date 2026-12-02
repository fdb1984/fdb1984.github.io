const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'studio-copy.js'),'utf8'),context);
const copies=context.window.PRODUCT_TRANSLATIONS;

test('the studio offers four separate app destinations without combining their downloads',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.equal((html.match(/class="studio-app studio-app-/g)||[]).length,4);
  assert.doesNotMatch(html,/studio-v3-app-jump|apps\.apple\.com|play\.google\.com/);
  for(const copy of Object.values(copies)){
    const destinations=[copy.links.migraine,copy.links.home,copy.links.drone,copy.remote.href];
    assert.equal(new Set(destinations).size,4);
    for(const href of destinations){
      const url=new URL(href,'https://debruinstudio.nl');
      const relative=url.pathname.replace(/^\//,'');
      assert.ok(fs.existsSync(path.join(root,relative,relative.endsWith('/')?'index.html':'')),href);
    }
    assert.doesNotMatch(copy.hero.description,/geen advertenties|no ads|keine Werbung|sans publicité/i);
  }
});

test('the selected language survives the move from the overview to support, including Dutch',()=>{
  for(const lang of ['nl','en','de','fr']){
    const url=new URL(copies[lang].links.support,'https://debruinstudio.nl');
    assert.equal(url.pathname,'/support/');
    assert.equal(url.searchParams.get('lang'),lang);
  }
  assert.equal(new URL(copies.fr.links.home,'https://debruinstudio.nl').pathname,'/homescreen/en/');
  assert.ok(copies.fr.home.languageNote);
  assert.equal(copies.de.links.drone,'/droneatlas/en.html');
  assert.ok(copies.de.drone.languageNote);
});
