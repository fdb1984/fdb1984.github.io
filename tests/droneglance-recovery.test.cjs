const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = page => fs.readFileSync(path.join(__dirname, '../droneatlas', page + '.html'), 'utf8');
function help(page) {
  const match = read(page).match(/<details id="faq-premium-status"><summary>(.*?)<\/summary>.*?<p>(.*?)<\/p>/s);
  assert.ok(match, page);
  return { question: match[1], answer: match[2] };
}
test('Dutch recovery guidance matches the FAQ read by search engines', () => {
  const visible = help('faq');
  const data = JSON.parse(read('faq').match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  const answers = data.mainEntity.filter(q => q.name === visible.question);
  assert.equal(answers.length, 1);
  assert.equal(answers[0].acceptedAnswer.text, visible.answer);
  for (const page of ['support', 'index']) assert.deepEqual(help(page), visible);
  assert.match(visible.answer, /in behandeling.*koop Premium niet opnieuw.*hetzelfde winkelaccount.*herstel.*controle niet.*Koop niet opnieuw.*Laat betaalgegevens weg/);
});
test('English guidance covers pending, active and failed checks', () => {
  assert.match(help('en').answer, /pending.*don’t buy Premium again.*same store account.*restore.*verification fails.*don’t buy again.*Leave out payment details/);
});

test('Direct links reveal just the requested FAQ on load and hash changes', () => {
  for (const page of ['index', 'en', 'support', 'faq']) assert.match(read(page), /defer src="faq-links\.js"/);
  const target = { tagName: 'DETAILS', open: false, scrollIntoView() { assert.equal(this.open, true); } };
  const location = {hash:'#faq-premium-status'};
  let navigate;
  require('node:vm').runInNewContext(fs.readFileSync(path.join(__dirname, '../droneatlas/faq-links.js'), 'utf8'), {
    location, window: { addEventListener(event, handler) { assert.equal(event, 'hashchange'); navigate = handler; } },
    document: { getElementById(id) { return id === 'faq-missing' ? null : target; } }
  });
  assert.equal(target.open, true);
  target.open = false;
  for (const hash of ['', '#country-guides', '#map-sources', '#faq-missing']) {
    location.hash = hash;
    navigate();
    assert.equal(target.open, false);
  }
  location.hash = '#faq-premium-status';
  navigate();
  assert.equal(target.open, true);
});
