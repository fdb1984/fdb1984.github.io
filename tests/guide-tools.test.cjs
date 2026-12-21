const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const env = {document:{querySelectorAll:()=>[]}};
vm.runInNewContext(read('gidsen/rekenen.js'),env);
const {advise,matchingChairs,deskFit}=env;
test('Chair comparison includes exact limits and handles no match',()=>{
 for (const [h,d,n] of [[42,46,1],[47,44.5,2],[56,49.5,1],[56,50,0],[48,44,1],[48,46,3]]) assert.equal(matchingChairs(h,d).length,n);
 assert.match(advise('clearance',[68,68]),/geen speling/i);
 assert.match(advise('clearance',[65.5,66]),/0,5 cm te hoog/);
});
test('Desk footprint, Xbox and cloud restrictions',()=>{
 assert.match(deskFit([0,19.5,19.5],0),/precies/);
 assert.match(deskFit([1,19.5,19.5],0),/Geen Xbox/);
 assert.match(deskFit([0,34.9,20],2),/0,1 cm te smal/);
 assert.match(deskFit([0,35,19.9],2),/0,1 cm te ondiep/);
 assert.match(advise('planner',[0,35,20]),/^3 /);
 assert.match(advise('planner',[1,35,20]),/^2 /);
 assert.match(advise('planner',[2,100,100]),/Cloud/);
});
test('DJI 15 percent reserve at the edge of 64GB',()=>{
 for (const [drone,t] of [[0,48],[1,55],[2,72]]) {
  assert.match(advise('card',[drone,t]),/64 GB/);
  assert.match(advise('card',[drone,t+1]),/128 GB/);
 }
 assert.match(advise('card',[2,291]),/Geen enkele/);
});
test('Power and storage estimates check capacity, ports and endpoint limits',()=>{
 assert.match(advise('poe',[3,8,1,16]),/12 W over/);
 assert.match(advise('poe',[5,4,0,1]),/te weinig/);
 assert.match(advise('poe',[1,26,0,1]),/25,5/);
 assert.match(advise('poe',[4,13,0,1]),/geen ruimte/);
 assert.match(advise('nas',[4,8,1]),/^24 TB/);
 assert.match(advise('nas',[5,8,3]),/even aantal/);
 assert.match(advise('cloud',[500,24,50]),/788 GB/);
});
test('Household clearances, box rotation and FOV',()=>{
 assert.match(advise('mat',[14,10,12,11]),/1 mm te dik/);
 assert.match(advise('box',[96,45,40,30]),/2 .*3 als/);
 assert.match(advise('race',[60,34,60]),/53,1° .*31,6°/);
 assert.match(advise('angle',[120,60]),/90°/);
});
test('Every Dutch guide has a crawlable URL, illustration, headings and calculator implementation',()=>{
 const index=read('gidsen/index.html'), sitemap=read('sitemap.xml');
 const entries=[...index.matchAll(/href="(\/gidsen\/[-\w]+\/)" class="entry"/g)].map(m=>m[1]);
 assert.ok(entries.length>=29);
 assert.equal(new Set(entries).size,entries.length);
 for (const href of entries) {
   const html=read(href+'index.html');
   assert.ok(sitemap.includes('<loc>https://debruinstudio.nl'+href+'</loc>'),href);
   assert.ok(html.includes('rel="canonical" href="https://debruinstudio.nl'+href+'"'),href);
   assert.equal((html.match(/<h1>/g)||[]).length,1);
   const img=html.match(/src="(\/gidsen\/beeld\/[^"]+\.(?:svg|jpg))"/)[1];
   if (img.endsWith('.svg')) assert.match(read(img),/<svg/); else assert.ok(fs.statSync(path.join(__dirname,'..',img)).size>5000);
   for(const [,mode] of html.matchAll(/data-calculator="(\w+)"/g)) assert.ok(read('gidsen/rekenen.js').includes("case '"+mode+"'"),mode);
   for (const [,url] of html.matchAll(/href="(\/gidsen\/[^"#]*?\/)"/g)) assert.ok(read(url+'index.html'),url);
 }
});
test('The three desk planners share the measured dimensions and use self-canonical links',()=>{
  for (const lang of ['nl','en','de']) {
    const url='/gidsen/cockpitplanner/'+(lang==='nl'?'':lang+'/');
    const page=read(url+'index.html');
    assert.ok(page.includes('rel="canonical" href="https://debruinstudio.nl'+url+'"'));
    assert.equal((page.match(/hreflang=/g)||[]).length,3);
    const ctx={document:{querySelectorAll:()=>[],documentElement:{lang}}};
    vm.runInNewContext(read('gidsen/rekenen.js'),ctx);
    assert.ok(ctx.advise('planner',[1,35,20]).startsWith('2 '));
    assert.ok(ctx.deskFit([0,34.9,20],2).includes({nl:'te smal',en:'too narrow',de:'zu schmal'}[lang]));
  }
});

test('The monitor overlay compares equal dimensions and different ratios without a sign error',()=>{
 assert.match(advise('size',[27,1,27,1]),/even breed en even hoog/);
 assert.match(advise('size',[27,1,34,0]),/breder/);
 assert.match(advise('size',[34,0,27,1]),/smaller/);
});
