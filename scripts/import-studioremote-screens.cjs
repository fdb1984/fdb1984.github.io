/* Copy reviewed, fictional app renders without changing their pixels. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const input = process.argv[2];
if (!input) throw new Error('Usage: node scripts/import-studioremote-screens.cjs /path/to/reviewed-render-set');
const source = fs.realpathSync(input);
const target = path.resolve(__dirname, '../studioremote/assets');
const languages = ['nl','en','fr','de'];
const names = {'01-library-light.png':'library-light.png','02-library-dark.png':'library-dark.png','03-shared-notes.png':'shared-library.png','new-library-dialog.png':'new-library-dialog.png','sharing-hub-dialog.png':'sharing-hub-dialog.png'};
const qa = JSON.parse(fs.readFileSync(path.join(source,'qa-manifest.json'),'utf8'));
assert.equal(qa.allImagesVisuallyReviewed,true,'The render set needs visual review.');
assert.equal(qa.passedByteAndProvenanceChecks,true,'The render set needs provenance checks.');
const copies=[];
const manifests={};
for(const lang of languages) {
  const p=JSON.parse(fs.readFileSync(path.join(source,lang,'provenance.json'),'utf8'));
  assert.equal(p.passed,true,lang);
  assert.equal(p.language,lang,lang);
  assert.equal(p.actualMacBuild,qa.productBuild,lang);
  assert.equal(p.installedTestFlightAppOpened,false,lang);
  assert.equal(p.companyLibraryAccessed,false,lang);
  assert.equal(p.osKeychainClipboardNetworkOrNativeUiAccessed,false,lang);
  assert.equal(p.pixelEditingOrCompositingPerformed,false,lang);
  assert.equal(p.sourceProductCodeCompiledIntoRenderer,false,lang);
  assert.equal(p.productNativeCalls,0,lang);
  assert.equal(p.realOrClaimedConnectedRdpSessions,0,lang);
  assert.equal(p.fixtureAddressSuffix,'.example.invalid',lang);
  manifests[lang]=p;
  for(const [name,alias] of Object.entries(names)) {
    const capture=p.captures.find(image=>image.file===name);
    const visual=qa.images.find(image=>image.file===`${lang}/${name}`);
    assert.ok(capture && visual,`Missing ${lang}/${name}`);
    assert.equal(visual.recommendedForWebsite,true,`${lang}/${name} is withheld from website use.`);
    assert.equal(visual.visualReview,'pass',`${lang}/${name} has not passed visual review.`);
    const file=fs.realpathSync(path.join(source,lang,name));
    assert.ok(file.startsWith(source+path.sep),name);
    const bytes=fs.readFileSync(file);
    const digest=crypto.createHash('sha256').update(bytes).digest('hex');
    assert.equal(digest,capture.sha256,name);
    assert.equal(digest,visual.sha256,name);
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a',name);
    assert.equal(bytes.readUInt32BE(16),capture.width,name);
    assert.equal(bytes.readUInt32BE(20),capture.height,name);
    copies.push({bytes,file:lang==='nl'?alias:`${lang}/${alias}`,language:lang,sourceFile:`${lang}/${name}`,width:capture.width,height:capture.height,logicalWidth:capture.logicalWidth,logicalHeight:capture.logicalHeight,rasterScale:capture.rasterScale,nativeDpi:capture.nativeDpi,sha256:digest,storeEligible:capture.storeEligible,description:capture.description});
  }
}
// All inputs are approved before the first website file is changed.
for(const copy of copies) {
  const file=path.join(target,copy.file);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,copy.bytes);
}
const p=manifests.nl;
const manifest={schemaVersion:3,passed:true,actualMacBuild:p.actualMacBuild,languages,sourceProductCodeCompiledIntoRenderer:false,productNativeCalls:0,syntheticServers:p.syntheticServers,syntheticWebsites:p.syntheticWebsites,fixtureAddressSuffix:p.fixtureAddressSuffix,realOrClaimedConnectedRdpSessions:0,actualCloudSyncConfigured:false,personalHintsExcludedFromSharedProjection:true,installedTestFlightAppOpened:false,companyLibraryAccessed:false,osKeychainClipboardNetworkOrNativeUiAccessed:false,pixelEditingOrCompositingPerformed:false,assemblies:Object.fromEntries(languages.map(lang=>[lang,{desktop:manifests[lang].actualDesktopAssemblySha256,core:manifests[lang].actualCoreAssemblySha256,renderer:manifests[lang].rendererAssemblySha256}])),captures:copies.map(({bytes,...copy})=>copy),limitations:p.limitations};
fs.writeFileSync(path.join(target,'screen-provenance.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(`Pinned ${copies.length} visually reviewed ${p.actualMacBuild} screenshots without changing pixels.`);
