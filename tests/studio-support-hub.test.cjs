const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'support/index.html'), 'utf8');
const context = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(root, 'support/support-copy.js'), 'utf8'), context);
const copies = context.window.PRODUCT_TRANSLATIONS;

test('every language directs four app choices to existing support and fragment targets', () => {
  assert.deepEqual(Object.keys(copies).sort(), ['de', 'en', 'fr', 'nl']);
  for (const [language, copy] of Object.entries(copies)) {
    assert.deepEqual(Object.keys(copy.apps).sort(), ['drone', 'home', 'migraine', 'remote']);
    for (const app of Object.values(copy.apps)) {
      const url = new URL(app.href, 'https://debruinstudio.nl');
      assert.equal(url.origin, 'https://debruinstudio.nl');
      let file = path.join(root, url.pathname);
      if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      assert.ok(fs.existsSync(file), `${language}: ${app.href}`);
      if (url.hash) assert.ok(fs.readFileSync(file, 'utf8').includes(`id="${url.hash.slice(1)}"`), app.href);
      assert.ok(app.description.trim() && app.action.trim());
    }
    assert.equal(new URL(copy.apps.migraine.href, 'https://debruinstudio.nl').searchParams.get('lang'), language);
    assert.equal(new URL(copy.apps.home.href, 'https://debruinstudio.nl').searchParams.get('lang'), language === 'fr' ? 'en' : language);
  }
});

test('English fallback is explicit where a translated app support page is unavailable', () => {
  for (const language of ['de', 'fr']) {
    assert.equal(copies[language].apps.drone.href, '/droneatlas/en.html#support');
    assert.match(copies[language].apps.drone.action, language === 'de' ? /Englisch/ : /anglais/);
  }
  assert.match(copies.fr.apps.home.action, /anglais/);
  assert.equal(copies.nl.apps.drone.href, '/droneatlas/support.html');
});

test('the static fallback has four focused choices, existing absolute icons and no data-entry flow', () => {
  const cards = [...html.matchAll(/<article class="support-card">([\s\S]*?)<\/article>/g)];
  assert.equal(cards.length, 4);
  for (const [, card] of cards) assert.equal([...card.matchAll(/<a\b/g)].length, 1);
  for (const [, src] of html.matchAll(/<img[^>]+src="([^"]+)"/g)) {
    assert.ok(src.startsWith('/'));
    assert.ok(fs.existsSync(path.join(root, src)), src);
    assert.doesNotMatch(src, /screenshot|library|preview/i);
  }
  assert.doesNotMatch(html, /<form\b|<input\b|type="file"|apps\.apple\.com|play\.google\.com/);
  assert.ok(html.includes('mailto:info@debruinstudio.nl'));
  assert.ok(html.includes('<script src="/product-site.js"></script>'));
  assert.ok(html.includes('href="/support/" data-keep-language data-i18n="nav.support" aria-current="page"'));
});
