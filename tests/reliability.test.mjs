import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';
import * as THREE from 'three';

async function compile(path, globals = {}, modules = {}) {
  const source = await readFile(new URL('../' + path, import.meta.url), 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 } }).outputText;
  const exports = {};
  vm.runInNewContext(output, { exports, ...globals, require: name => { assert.ok(name in modules, name); return modules[name]; } });
  return exports;
}

const { assetRecoveryScript } = await compile('app/lib/asset-recovery.ts');
function recovery({ offline = false, storageFailure = false, previous = 0 } = {}) {
  const events = new Map(); let reloads = 0, saved = previous;
  const location = { href: 'https://portfolio.example/work/graphic-design#project-04', origin: 'https://portfolio.example', reload() { reloads++; } };
  vm.runInNewContext(assetRecoveryScript, { URL, Date, location, navigator: { onLine: !offline },
    sessionStorage: { getItem() { if (storageFailure) throw Error('Blocked'); return saved; }, setItem(_key, value) { saved = value; } },
    addEventListener: (name, fn) => events.set(name, fn),
  });
  return { events, location, get reloads() { return reloads; }, get saved() { return saved; } };
}
test('obsolete JS and CSS recover once while retaining the current route and gallery hash', () => {
  for (const target of [{tagName:'SCRIPT',src:'/assets/old.js'},{tagName:'LINK',rel:'stylesheet',href:'/assets/old.css'}]) {
    const app=recovery(); app.events.get('error')({target}); app.events.get('error')({target});
    assert.equal(app.reloads,1); assert.equal(app.location.href,'https://portfolio.example/work/graphic-design#project-04');
    const afterReload=recovery({previous:app.saved}); afterReload.events.get('error')({target}); assert.equal(afterReload.reloads,0);
  }
});
test('chunk recovery ignores offline, blocked storage, images, external assets and normal application errors', () => {
  for(const opts of [{offline:true},{storageFailure:true}]) { const app=recovery(opts);app.events.get('error')({target:{tagName:'SCRIPT',src:'/assets/old.js'}});assert.equal(app.reloads,0); }
  const app=recovery();
  for(const target of [{tagName:'IMG',src:'/assets/photo.jpg'},{tagName:'SCRIPT',src:'https://third-party.example/assets/old.js'},null])app.events.get('error')({target});
  app.events.get('vite:preloadError')({payload:new Error('Cannot read property of undefined')});
  assert.equal(app.reloads,0);
});
test('Chrome and Safari dynamic chunk failures recover without retry loops', () => {
  for(const message of ['Failed to fetch dynamically imported module: https://portfolio.example/assets/old.js','Importing a module script failed.','Unable to preload CSS for /assets/old.css']) {
    const app=recovery();let prevented=false;
    app.events.get('vite:preloadError')({type:'vite:preloadError',payload:new Error(message),preventDefault(){prevented=true;}});
    assert.equal(app.reloads,1);assert.ok(prevented);
  }
  const bootstrap=recovery();
  bootstrap.events.get('unhandledrejection')({reason:new Error('Failed to fetch dynamically imported module: https://portfolio.example/assets/index-old.js')});
  assert.equal(bootstrap.reloads,1,'The initial Vinext import also recovers before React starts');
});

async function sceneHarness(failure = '') {
  const listeners=new Map(),frames=new Map(),timers=new Map(),observers=[];
  let id=0,cleanup,hidden=false,modal=false,renders=0,disposals=0,fallback=false,imports=0;
  const eventTarget=name=>({addEventListener:(type,fn)=>listeners.set(name+':'+type,fn),removeEventListener:type=>listeners.delete(name+':'+type)});
  const motion={matches:false,...eventTarget('motion')};
  const compact={matches:false,...eventTarget('compact')};
  const canvas={...eventTarget('canvas'),getContext:()=>{if(failure==='context-error')throw Error('GPU blocked');return failure==='unsupported'?null:{};},classList:{add(){fallback=true;},remove(){fallback=false;}}};
  class Renderer {
    setSize() { if(failure==='initialize')throw Error('GPU initialization failed'); }
    setPixelRatio() {}
    render() { if(failure==='render')throw Error('GPU frame failed');renders++; }
    dispose(){disposals++;}
  }
  class Observer { constructor(callback){this.callback=callback;this.disconnected=false;observers.push(this);}observe(){}disconnect(){this.disconnected=true;} }
  const component=await compile('app/components/Scene.tsx',{
    window:{innerWidth:1440,innerHeight:900,scrollY:400,devicePixelRatio:2,matchMedia:q=>q.includes('reduced')?motion:compact,...eventTarget('window'),setTimeout:fn=>{timers.set(++id,fn);return id;},clearTimeout:n=>timers.delete(n)},
    document:{get hidden(){return hidden;},body:{classList:{contains:()=>modal}},...eventTarget('document')},
    performance:{now:()=>100},requestAnimationFrame:fn=>{frames.set(++id,fn);return id;},cancelAnimationFrame:n=>frames.delete(n),MutationObserver:Observer,
  },{react:{useEffect:fn=>{cleanup=fn();},useRef:()=>({current:canvas})},'react/jsx-runtime':{jsx:()=>null},get three(){imports++;return {...THREE,WebGLRenderer:Renderer};}});
  component.default(); for(const fn of timers.values())fn();timers.clear();await new Promise(setImmediate);
  const tick=now=>{const entry=frames.entries().next().value;if(entry){frames.delete(entry[0]);entry[1](now);}};
  return {listeners,frames,observers,compact,tick,cleanup,hidden(value){hidden=value;listeners.get('document:visibilitychange')?.();},modal(value){modal=value;observers.forEach(o=>o.callback());},get renders(){return renders;},get disposals(){return disposals;},get fallback(){return fallback;},get imports(){return imports;}};
}
for(const failure of ['unsupported','context-error'])test(`main portfolio skips the Three.js download when WebGL is ${failure}`,async()=>{
  const app=await sceneHarness(failure);
  assert.equal(app.imports,0);assert.equal(app.renders,0);assert.equal(app.frames.size,0);assert.ok(app.fallback);
  app.cleanup();assert.equal(app.listeners.size,0);
});
test('main portfolio WebGL stops behind dialogs and hidden tabs, resumes, and disposes on navigation',async()=>{
  const app=await sceneHarness();app.tick(50);assert.ok(app.renders>0);
  app.modal(true);assert.equal(app.frames.size,0);const rendered=app.renders;app.tick(10000);assert.equal(app.renders,rendered);
  app.modal(false);assert.equal(app.frames.size,1);app.tick(140);assert.ok(app.renders>rendered);
  app.hidden(true);assert.equal(app.frames.size,0);app.hidden(false);assert.equal(app.frames.size,1);
  app.cleanup();assert.equal(app.disposals,1);assert.equal(app.frames.size,0);assert.equal(app.listeners.size,0);assert.ok(app.observers.every(o=>o.disconnected));
});
for(const failure of ['initialize','render'])test(`main portfolio ${failure} failure releases partial GPU work and retains the HTML fallback`,async()=>{
  const app=await sceneHarness(failure);app.tick(50);assert.equal(app.disposals,1);assert.ok(app.fallback);assert.equal(app.frames.size,0);
  app.cleanup();assert.equal(app.disposals,1);assert.equal(app.listeners.size,0);
});
test('resizing to the compact viewport replaces the old scene and removes its listeners',async()=>{
  const app=await sceneHarness();app.compact.matches=true;app.listeners.get('compact:change')();await new Promise(setImmediate);
  assert.equal(app.disposals,1);assert.equal(app.frames.size,1);app.cleanup();assert.equal(app.disposals,2);assert.equal(app.listeners.size,0);
});

test('delayed anchor restoration stops as soon as the visitor scrolls or navigates with the keyboard',async()=>{
  for(const gesture of ['wheel','touchstart','pointerdown','keydown']){
    const listeners=new Map(),frames=new Map(),timers=new Map();let cleanup,fontsReady,jumps=0;
    const component=await compile('app/components/PortfolioShell.tsx',{
      window:{location:{hash:'#contact'},addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name),setTimeout:fn=>{timers.set(1,fn);return 1;},clearTimeout:id=>timers.delete(id)},
      document:{fonts:{ready:new Promise(resolve=>{fontsReady=resolve;})},getElementById:()=>({scrollIntoView:()=>jumps++})},requestAnimationFrame:fn=>{frames.set(1,fn);return 1;},cancelAnimationFrame:id=>frames.delete(id),
    },{react:{useEffect:fn=>{cleanup=fn();},useRef:()=>({current:null}),useState:()=>[false,()=>{}]},'react/jsx-runtime':{jsx:()=>null,jsxs:()=>null},'./SiteLink':{default:()=>null},'./Scene':{default:()=>null},'./Navigation':{default:()=>null},'./MotionPreference':{MotionPreference:{Provider:()=>null}},'./usePortfolioMotion':{usePortfolioMotion(){}}});
    component.default({children:null});frames.get(1)();assert.equal(jumps,1);
    listeners.get(gesture)({key:'PageDown'});timers.get(1)();listeners.get('load')();fontsReady();await new Promise(setImmediate);
    assert.equal(jumps,1,gesture);cleanup();assert.equal(listeners.size,0);assert.equal(timers.size,0);assert.equal(frames.size,0);
  }
});

test('mobile menu closes on every navigation link, outside pointer input, blur and Escape',async()=>{
  let open=false,cleanup,focused=0,ref=0;
  const listeners=new Map();const inside={};
  const nav={contains:node=>node===inside};const button={focus(){focused++;}};
  const jsx=(type,props)=>({type,props});
  const component=await compile('app/components/Navigation.tsx',{
    document:{addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)},
  },{react:{useState:()=>[open,value=>{open=value;}],useRef:()=>({current:ref++===0?nav:button}),useEffect:fn=>{cleanup?.();cleanup=fn();}},'react/jsx-runtime':{jsx,jsxs:jsx},'./SiteLink':{default:'a'}});
  const render=()=>{ref=0;return component.default({categoryPage:true});};
  const flatten=node=>!node||typeof node!=='object'?[]:[node,...[node.props?.children].flat(Infinity).flatMap(flatten)];
  const toggle=()=>{flatten(render()).find(n=>n.type==='button').props.onClick();return render();};
  for(const href of ['/#home','/#work','/#about','/#experience','/#contact']){
    const tree=toggle();assert.ok(open);assert.equal(flatten(tree).find(n=>n.type==='button').props['aria-expanded'],true);
    flatten(tree).find(n=>n.type==='a'&&n.props.href===href).props.onClick();render();assert.equal(open,false);assert.equal(listeners.size,0);
  }
  toggle();listeners.get('pointerdown')({target:inside});assert.ok(open);
  listeners.get('pointerdown')({target:{}});render();assert.equal(open,false);
  toggle();listeners.get('keydown')({key:'Escape'});render();assert.equal(open,false);assert.equal(focused,1);
  const tree=toggle();tree.props.onBlur({currentTarget:nav,relatedTarget:null});render();assert.equal(open,false);assert.equal(listeners.size,0);cleanup?.();
});
