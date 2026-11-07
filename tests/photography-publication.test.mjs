import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const archive = JSON.parse(await readFile(new URL('../app/lib/photography.json', import.meta.url),'utf8'));
const evidence = JSON.parse(await readFile(new URL('../qa/facebook-publication-dates-2026-10-22.json', import.meta.url),'utf8'));
const source = await readFile(new URL('../app/lib/photography.ts',import.meta.url),'utf8');
const exports = {};
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,{exports,require:()=>archive,Intl,Date});
const {photos,newestFirst,filterPhotos}=exports;
test('28 publication dates have a matching original-post header, integer timestamp and UTC date',()=>{
 assert.equal(photos.length,28);
 for(const p of photos){
  const proof=evidence.collections.find(e=>e.id===p.id);
  assert.equal(proof.originalUrl,p.albumUrl);
  assert.equal(p.publication.status,'verified');
  assert.equal(new Date(p.publication.unixTimestamp*1000).toISOString().replace('.000Z','Z'),p.publication.timestamp);
  assert.equal(p.publication.date,p.publication.timestamp.slice(0,10));
  assert.equal(p.date,proof.originalRecordedDate);
  const postId=proof.canonicalPostUrl.match(/\/(\d+)\/?$/)[1];
  assert.ok(p.publication.headerPermalink.includes('/posts/'+postId));
  assert.ok(!p.publication.headerPermalink.includes('comment_id'));
 }
 assert.equal(photos[0].id,'raki-photo-28');
 assert.equal(photos.at(-1).id,'raki-photo-04');
 assert.ok(photos.findIndex(p=>p.id==='raki-photo-06')<photos.findIndex(p=>p.id==='raki-photo-05'));
});
test('publication order survives search and every filter, and unverified records always follow dated items',()=>{
 const ordered=items=>{for(let i=1;i<items.length;i++)assert.ok(items[i-1].publication.timestamp>=items[i].publication.timestamp);};
 ordered(photos);
 for(const category of ['all','celebrations','together','journeys','community'])ordered(filterPhotos(photos,'',category));
 ordered(filterPhotos(photos,'birthday','all'));
 assert.equal(filterPhotos(photos,"ramona’s",'all').length,2);
 assert.deepEqual(Array.from(filterPhotos(photos,'2021-03-07','all'),p=>p.id),['raki-photo-05']);
 assert.deepEqual(Array.from(filterPhotos(photos,'2021-03-21','all'),p=>p.id),['raki-photo-05']);
 const unknown={...photos[0],id:'unknown',date:'2099-01-01',publication:{status:'unverified',date:null,timestamp:null}};
 assert.equal(newestFirst([unknown,...photos]).at(-1).id,'unknown');
 const a={...photos[0],id:'a'},b={...photos[0],id:'b'};
 assert.deepEqual(Array.from(newestFirst([b,a]),p=>p.id),['a','b']);
 assert.equal(new Set(photos.map(p=>p.id)).size,28);
});
