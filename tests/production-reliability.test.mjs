import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import ts from 'typescript';
import worker from '../dist/server/index.js';

const ctx={waitUntil(){},passThroughOnException(){}};
const env={ASSETS:{fetch:()=>new Response('',{status:404})}};
test('HTML and streamed route payloads cannot reuse obsolete deployment chunks',async()=>{
  for(const path of ['/','/work/graphic-design','/photography_rakistudios.html','/not-a-real-page']) {
    const response=await worker.fetch(new Request('https://portfolio.example'+path,{headers:{accept:'text/html'}}),env,ctx);
    assert.equal(response.headers.get('cache-control'),'no-store',path);
    const html=await response.text();
    const recovery=html.indexOf('portfolio-asset-recovery');
    assert.ok(recovery>=0,path);
    const bootstrap=html.search(/<script\b[^>]*>import\("\/assets\//);
    assert.ok(bootstrap>recovery, 'Recovery must load before the Vinext dynamic-import bootstrap');
  }
  const rsc=await worker.fetch(new Request('https://portfolio.example/work/photography.rsc',{headers:{RSC:'1',accept:'text/x-component'}}),env,ctx);
  assert.match(rsc.headers.get('content-type'),/^text\/x-component/);
  assert.equal(rsc.headers.get('cache-control'),'no-store');
});
test('every generated module and dynamic chunk points to packaged dependencies',async()=>{
  const root=resolve('dist/client');let checked=0;
  for(const file of (await readdir(root,{recursive:true})).filter(name=>name.endsWith('.js'))){
    const contents=await readFile(resolve(root,file),'utf8');
    const source=ts.createSourceFile(file,contents,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
    const refs=[];
    function visit(node){
      if((ts.isImportDeclaration(node)||ts.isExportDeclaration(node))&&node.moduleSpecifier&&ts.isStringLiteral(node.moduleSpecifier))refs.push(node.moduleSpecifier.text);
      if(ts.isCallExpression(node)&&node.expression.kind===ts.SyntaxKind.ImportKeyword&&ts.isStringLiteral(node.arguments[0]))refs.push(node.arguments[0].text);
      ts.forEachChild(node,visit);
    }
    visit(source);
    for(const ref of refs){
      if(ref.startsWith('.')||ref.startsWith('/')) {
        const url=new URL(ref,'https://portfolio.example/'+file);
        assert.ok((await stat(resolve(root,'.'+decodeURIComponent(url.pathname)))).isFile(),`${file} -> ${ref}`);checked++;
      }
    }
  }
  assert.ok(checked>30);
});
test('the conventional favicon requested by browsers is packaged as a valid ICO',async()=>{
  const icon=await readFile('dist/client/favicon.ico');
  assert.deepEqual([...icon.subarray(0,4)],[0,0,1,0]);
  assert.ok(icon.readUInt16LE(4)>=3);
});
