const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const {test} = require('node:test');
const root = path.resolve(__dirname, '..');
const {routes,pricing} = require('../scripts/studioremote-locales.cjs');
function files(dir, suffix) {
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry => entry.isDirectory() ? files(path.join(dir,entry.name),suffix) : entry.name.endsWith(suffix) ? [path.join(dir,entry.name)] : []);
}
const pages = files(path.join(root,'studioremote'),'.html');
const read = route => fs.readFileSync(path.join(root,'studioremote',route,'index.html'),'utf8');
const annual = {nl:/volledige jaarbedrag van €49,99 in één keer/,en:/full €49\.99 annual price is charged upfront in a single payment/,fr:/montant annuel complet de 49,99 € est prélevé en une seule fois/,de:/volle Jahresbetrag von 49,99 € im Voraus in einer Zahlung/};
const family = {nl:/Gezinsdeling is uitgeschakeld/,en:/Family Sharing is disabled/,fr:/partage familial est désactivé/,de:/Familienfreigabe ist deaktiviert/};
const localEvaluation = {
  nl:[/30 dagen/,/eerste start op deze Mac/,/Geen aankoop of Apple-bevestiging nodig/,/geen automatische afschrijving/,/kies je zelf Pro/,/bekijken, exporteren en herstellen/],
  en:[/30 days/,/first launch on this Mac/,/No purchase or Apple confirmation is required/,/nothing is charged automatically/,/choose Pro/,/Viewing, exporting and recovery/],
  fr:[/30 jours/,/premier lancement sur ce Mac/,/Aucun achat ni confirmation auprès d’Apple n’est nécessaire/,/aucun montant n’est prélevé automatiquement/,/choisissez Pro/,/Consultation, exportation et restauration/],
  de:[/30 Tage/,/ersten Öffnen auf diesem Mac/,/weder ein Kauf noch eine Bestätigung bei Apple nötig/,/nichts automatisch abgebucht/,/wähle Pro/,/Anzeigen, Exportieren und Wiederherstellen/]
};
for(const lang of Object.keys(routes)) {
  test(`${lang}: pricing discloses automatic local 30 days, voluntary purchase and full upfront annual charge`,()=>{
    const html = read(routes[lang].beschikbaarheid);
    assert.match(html,annual[lang]);
    assert.match(html,family[lang]);
    for (const required of localEvaluation[lang]) assert.match(html,required);
    assert.ok(html.includes(pricing[lang].trialSub));
    assert.ok(html.includes(pricing[lang].monthlyPrice));
    assert.ok(html.includes(pricing[lang].status));
    assert.ok(html.includes(pricing[lang].regionNote));
    assert.ok(html.includes(pricing[lang].disclosure));
    assert.ok(html.includes('https://support.apple.com/en-us/118428'));
    assert.ok(!html.includes('apps.apple.com/'));
    assert.ok(!html.includes('<button'));
    assert.ok(!html.includes('checkout'));
  });
  test(`${lang}: localized product, privacy, terms, support and contact are static and mutually linked`,()=>{
    for(const key of ['', 'beschikbaarheid','support','privacy','voorwaarden','contact','samenwerken','beveiliging']) {
      const html = read(routes[lang][key]);
      assert.ok(html.includes(`<html lang="${lang}">`));
      assert.ok(html.includes('rel="canonical"'));
      assert.ok(html.includes('<h1>'));
      assert.ok(html.includes('name="description"'));
      const sitemap=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
      assert.ok(sitemap.includes(`https://debruinstudio.nl/studioremote/${routes[lang][key]}`));
      for(const footer of ['support','privacy','voorwaarden','contact']) assert.ok(html.includes(`/studioremote/${routes[lang][footer]}`));
      for(const other of Object.keys(routes)) assert.ok(html.includes(`hreflang="${other}"`));
    }
  });
}

test('Studio Remote pages never promise the replaced Apple-confirmed calendar-month introductory trial',()=>{
  for(const file of pages) {
    const html=fs.readFileSync(file,'utf8');
    assert.doesNotMatch(html,/één kalendermaand|one calendar month|un mois calendaire|ein Kalendermonat|geen vaste 30 dagen|not a fixed 30 days|pas une durée fixe de 30 jours|keine festen 30 Tage/,file);
    assert.doesNotMatch(html,/De proefperiode begint na je bevestiging in de App Store|The trial starts after you confirm in the App Store|L’essai commence après votre confirmation dans l’App Store|Der Test beginnt nach deiner Bestätigung im App Store/,file);
  }
});

test('all Studio Remote local links, images and fragment targets resolve',()=>{
  const errors=[];
  for(const file of pages) {
    const html=fs.readFileSync(file,'utf8');
    for(const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const value=match[1].replace(/&amp;/g,'&');
      if(/^(?:https?:|mailto:|data:)/.test(value)) continue;
      const url=new URL(value,`https://debruinstudio.nl/${path.relative(root,file)}`);
      let target=path.join(root,decodeURIComponent(url.pathname));
      if(fs.existsSync(target) && fs.statSync(target).isDirectory()) target=path.join(target,'index.html');
      if(!fs.existsSync(target)) {errors.push(`${path.relative(root,file)} → ${value}`);continue;}
      if(url.hash && target.endsWith('.html')) {
        const body=fs.readFileSync(target,'utf8');
        if(!body.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`)) errors.push(`${path.relative(root,file)} → missing ${value}`);
      }
    }
  }
  assert.deepEqual(errors,[]);
});

test('fictional screenshots match the reviewed provenance, without using installed app or company data',()=>{
  const p=JSON.parse(fs.readFileSync(path.join(root,'studioremote/assets/screen-provenance.json'),'utf8'));
  assert.equal(p.passed,true);
  assert.equal(p.installedTestFlightAppOpened,false);
  assert.equal(p.companyLibraryAccessed,false);
  assert.equal(p.productNativeCalls,0);
  for(const image of p.captures) {
    const bytes=fs.readFileSync(path.join(root,'studioremote/assets',image.file));
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),image.sha256,image.file);
    assert.equal(bytes.readUInt32BE(16),image.width,image.file);
    assert.equal(bytes.readUInt32BE(20),image.height,image.file);
  }
});

test('recovery help explains fresh local authentication, timeout and no automatic copying',()=>{
  const html=read(routes.nl.support+'bibliotheekcode-terugvinden/');
  for(const text of ['Bibliotheek → Bibliotheekcode tonen…','Touch ID','45 seconden','niet automatisch','niet op deze Mac onthouden','De Bruin Studio kan een vergeten code niet']) assert.ok(html.includes(text),text);
});

test('the four-language studio family links to the matching Studio Remote pages',()=>{
  const context={window:{}};
  vm.runInNewContext(fs.readFileSync(path.join(root,'studio-copy.js'),'utf8'),context);
  for(const lang of Object.keys(routes)) {
    const remote=context.window.PRODUCT_TRANSLATIONS[lang].remote;
    assert.equal(remote.href,`/studioremote/${routes[lang]['']}`);
    assert.equal(remote.supportHref,`/studioremote/${routes[lang].support}`);
    assert.ok(!/in Dutch|Niederländisch|en néerlandais/.test(remote.action));
  }
});

test('public pages contain no internal server addresses, private customer identifiers or embedded secrets',()=>{
  for(const file of pages) {
    const html=fs.readFileSync(file,'utf8');
    assert.doesNotMatch(html,/\b[A-Za-z0-9._-]+\.(?:intern|local)\b/,file);
    assert.doesNotMatch(html,/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|eyJhbGciOi|client_secret\s*[:=]/,file);
    for(const match of html.matchAll(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g)) assert.equal(match[0],'info@debruinstudio.nl',file);
  }
});
