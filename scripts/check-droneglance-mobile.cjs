// Run from the repository root with playwright-core and WebKit installed.
const { webkit } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const sizes = [[320, 640], [375, 667], [390, 844], [1024, 768]];

function measureDestinations() {
  const box = document.querySelector('#country-check');
  const home = document.querySelector('#home-country');
  const dest = document.querySelector('#destination');
  const result = box.querySelector('[role=status]');
  home.value = 'NL';
  const errors = [];
  let max = 0;
  let count = 0;
  for (const option of dest.options) {
    if (!option.value) continue;
    count++;
    dest.value = option.value;
    dest.dispatchEvent(new Event('change', {bubbles: true}));
    const bottom = Math.ceil(result.getBoundingClientRect().bottom);
    max = Math.max(max, bottom);
    const links = [...result.querySelectorAll('a')];
    if (!links.length || links.some(a => a.offsetHeight < 44)) errors.push(option.value + ' tap target');
    if (bottom > innerHeight || box.scrollWidth > box.clientWidth || document.body.scrollWidth > innerWidth)
      errors.push(option.value + ' overflow');
    if (result.textContent.includes('App Store') !== ['SI', 'AT'].includes(option.value))
      errors.push(option.value + ' store region');
  }
  return {count, max, errors, top: box.getBoundingClientRect().top};
}

async function checkPage(browser, file) {
  const page = await browser.newPage({isMobile: true, hasTouch: true, deviceScaleFactor: 1});
  await page.route(/^https?:/, route => route.abort());
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.goto(pathToFileURL(process.cwd() + '/droneatlas/' + file + '.html').href);
  await page.addStyleTag({content: 'html,body{scroll-behavior:auto!important} *{animation:none!important;transition:none!important}'});
  for (const [width, height] of sizes) {
    await page.setViewportSize({width, height});
    await page.evaluate(() => scrollTo(0, 0));
    const jump = page.locator('.drone-trial-promise .country-jump');
    const target = await jump.boundingBox();
    assert.ok(target && target.y + target.height <= height, 'Coverage shortcut below first screen');
    await jump.click();
    await page.waitForFunction(() => location.hash === '#landen');
    const result = await page.evaluate(measureDestinations);
    console.log(file, width, result);
    assert.equal(result.count, 28);
    assert.ok(result.top >= 63);
    assert.deepEqual(result.errors, []);
    await page.selectOption('#destination', 'DE');
    await page.locator('#country-check [role=status] a').first().click();
    await page.waitForFunction(() => location.hash === '#premium');
    const card = page.locator('#premium');
    const monthly = await card.locator('h3').innerText();
    const yearly = await card.locator('.drone-year-price').innerText();
    const cents = str => Number(str.match(/€(\d+[.,]\d{2})/)[1].replace(/[.,]/, ''));
    assert.ok(cents(monthly) * 5 < cents(yearly) && cents(yearly) < cents(monthly) * 6);
    assert.match(await card.locator('.plan-choice').innerText(), /6 /);
    assert.match(await card.innerText(), /automatisch tot je opzegt|automatically until cancelled/);
    const top = await card.locator('.eyebrow').boundingBox();
    const download = card.locator('a[href="#beschikbaarheid"]');
    const bottom = await download.boundingBox();
    console.log('Premium', file, width, top.y, bottom.y + bottom.height);
    assert.ok(top.y >= 63 && bottom.y + bottom.height <= height && bottom.height >= 44);
    await download.click();
    await page.waitForFunction(() => location.hash === '#beschikbaarheid');
    const actions = page.locator('#beschikbaarheid .final-actions a');
    assert.equal(await actions.count(), 2);
    const apple = await actions.first().getAttribute('href');
    assert.equal(apple, file === 'en' ? '#app-store-landen' : 'https://apps.apple.com/nl/app/droneglance/id6820891449');
    const play = new URL(await actions.last().getAttribute('href'));
    assert.equal(play.origin, 'https://play.google.com');
    assert.equal(play.searchParams.get('id'), 'nl.debruinstudio.droneglance');
    for (const action of await actions.all()) {
      const box = await action.boundingBox();
      assert.ok(box.y >= 63 && box.y + box.height <= height && box.height >= 44, JSON.stringify(box));
    }
    assert.deepEqual(errors, []);
  }
  await page.close();
}

(async () => {
  const browser = await webkit.launch();
  try {
    for (const file of ['index', 'en']) await checkPage(browser, file);
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
