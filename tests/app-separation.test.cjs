const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const guideLink = /(?:\bgidsen\.debruinstudio\.nl\b|\bdebruinstudio-gidsen\.pages\.dev\b|(?:\/|["'])gidsen(?:\/|["'?#])|\/homescreen\/ipad-houder(?:\/|["'?#]))/i;

test('App pages and sitemap stay independent of the buying guides', () => {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' });
  for (const file of tracked.split('\0').filter(Boolean)) {
    assert.doesNotMatch(file, /^(?:gidsen|homescreen\/ipad-houder)\//i, file);
    if (/^(?:scripts|tests|dist|node_modules|\.github)\//.test(file)) continue;
    if (!/\.(?:html?|js|xml|json|css|txt)$/i.test(file) && file !== '_redirects') continue;
    assert.doesNotMatch(fs.readFileSync(path.join(root, file), 'utf8'), guideLink, file);
  }
});
