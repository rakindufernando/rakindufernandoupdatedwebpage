import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

async function compile(file, globals = {}, modules = {}) {
  const source = await readFile(new URL('../app/components/photography/' + file, import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 } }).outputText;
  const exports = {};
  vm.runInNewContext(compiled, { exports, ...globals, require: name => { assert.ok(name in modules, `Unexpected import ${name}`); return modules[name]; } });
  return exports;
}
const { createStudioCamera } = await compile('camera-model.ts', {}, { three: THREE, 'three/addons/geometries/RoundedBoxGeometry.js': { RoundedBoxGeometry } });
const { sampleCameraStory } = await compile('camera-story.ts');
const triangleCount = root => { let total = 0; root.traverse(object => { if (object.isMesh) total += (object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3 * (object.count ?? 1); }); return total; };

test('real camera geometry has working mechanical aperture, optical material, bounded detail and complete resource disposal', () => {
  let desktopTriangles;
  for (const compact of [false, true]) {
    const model = createStudioCamera(compact);
    const geometries = new Set(), materials = new Set(), textures = new Set(), instances = new Set();
    model.root.traverse(object => { if (object.isMesh) {
      if (object.isInstancedMesh) instances.add(object);
      geometries.add(object.geometry); materials.add(object.material);
      for (const value of Object.values(object.material)) if (value?.isTexture) textures.add(value);
      for (const vertex of object.geometry.attributes.position.array) assert.ok(Number.isFinite(vertex));
    } });
    assert.equal(model.leaves.length, 9);
    assert.equal(model.glass.transmission, compact ? 0 : .92);
    assert.equal(model.glass.opacity, compact ? .28 : 1);
    model.setAperture(0); model.root.updateMatrixWorld(true);
    const axis = new THREE.Raycaster(new THREE.Vector3(-.27, -.04, 4), new THREE.Vector3(0, 0, -1));
    assert.ok(axis.intersectObjects(model.leaves, true).length > 0, 'Closed aperture blocks the optical axis');
    model.setAperture(1); model.root.updateMatrixWorld(true);
    assert.equal(axis.intersectObjects(model.leaves, true).length, 0, 'Open aperture exposes the optical axis');
    const triangles = triangleCount(model.root);
    assert.ok(triangles < 60000);
    if (compact) assert.ok(triangles < desktopTriangles * .55); else desktopTriangles = triangles;
    const disposed = new Set();
    for (const resource of [...geometries, ...materials, ...textures, ...instances]) resource.addEventListener('dispose', () => disposed.add(resource));
    model.dispose(); model.dispose();
    assert.equal(disposed.size, geometries.size + materials.size + textures.size + instances.size);
    assert.equal(model.root.children.length, 0);
  }
});

test('camera scroll follows a continuous bounded lens approach, closes and opens the iris, reveals photographs and exits', () => {
  for (const compact of [false, true]) {
    const aspect = compact ? 390 / 844 : 1440 / 900;
    let previous;
    for (let i = 0; i <= 1000; i++) {
      const lens = i / 1000;
      const pose = sampleCameraStory({ hero: 1, lens, studio: 0, exit: 0 }, compact, aspect);
      for (const value of Object.values(pose)) assert.ok(Number.isFinite(value));
      for (const key of ['opacity', 'aperture', 'reveal', 'flash']) assert.ok(pose[key] >= 0 && pose[key] <= 1);
      if (previous) {
        assert.ok(pose.z >= previous.z);
        assert.ok(pose.reveal >= previous.reveal);
        assert.ok(Math.abs(pose.z - previous.z) < .04);
      }
      if (compact) assert.equal(pose.flash, 0);
      previous = pose;
    }
    const closed = sampleCameraStory({hero:1,lens:.57,studio:0,exit:0},compact,aspect);
    assert.equal(closed.aperture,0);
    assert.equal(previous.opacity,0); assert.equal(previous.aperture,1); assert.equal(previous.reveal,1);
    // The optical glass stays in front of the camera's near plane at maximum dolly.
    assert.ok(12 - (previous.z + 2.816 * previous.scale) > .06);
    const last = sampleCameraStory({hero:1,lens:1,studio:1,exit:1},compact,aspect);
    assert.equal(last.opacity,0);
  }
});

for (const desktop of [true, false]) {
  test(`editorial ${desktop ? 'desktop depth' : 'mobile reveal'} animations clean up after navigation`, async () => {
    const calls = []; let cleanup, reverted = 0;
    const node = { getBoundingClientRect: () => ({top:1200}) };
    const listeners = new Set(); let revertedCleanup;
    const root = {dataset:{},addEventListener:(_name,fn)=>listeners.add(fn),removeEventListener:(_name,fn)=>listeners.delete(fn)};
    const gsap = { registerPlugin() {}, utils:{selector:()=>()=>[node]}, matchMedia:()=>({add:(_queries,effect)=>{revertedCleanup=effect({conditions:{reduced:false,desktop},add:fn=>fn()});},revert:()=>{reverted++;revertedCleanup?.();}}), from:(_target,options)=>calls.push(options),fromTo:(_target,_from,options)=>calls.push(options) };
    const component = await compile('PhotographyExperience.tsx', {window:{innerHeight:900,matchMedia:()=>({matches:false}),setTimeout:fn=>{fn();return 1;},clearTimeout(){}},document:{fonts:{ready:Promise.resolve()}}}, {
      react:{useRef:()=>({current:root}),useContext:()=>false,useEffect:effect=>{cleanup=effect();}},'react/jsx-runtime':{jsx:()=>null,jsxs:()=>null},'../MotionPreference':{MotionPreference:{}},'./PhotographyLightbox':{default:()=>null},'./PhotographyCamera':{default:()=>null},gsap:{__esModule:true,default:gsap},'gsap/ScrollTrigger':{ScrollTrigger:{}},
    });
    component.default({children:null});await new Promise(setImmediate);
    assert.ok(calls.some(call=>call.clipPath));
    assert.equal(calls.some(call=>call.scrollTrigger?.scrub),desktop);
    cleanup(); assert.equal(reverted,1); assert.equal(listeners.size,0);
  });
}

test('leaving before fonts resolve cancels all late editorial animation imports', async () => {
  let cleanup, ready;
  const component = await compile('PhotographyExperience.tsx', { window:{matchMedia:()=>({matches:false})},document:{fonts:{ready:new Promise(resolve=>{ready=resolve;})}} }, {
    react:{useRef:()=>({current:{}}),useContext:()=>false,useEffect:effect=>{cleanup=effect();}},'react/jsx-runtime':{jsx:()=>null,jsxs:()=>null},'../MotionPreference':{MotionPreference:{}},'./PhotographyLightbox':{default:()=>null},'./PhotographyCamera':{default:()=>null},
  });
  component.default({children:null});cleanup();ready();await new Promise(setImmediate);
});

for (const paused of [true,false]) {
  test(`camera ${paused ? 'pause control' : 'reduced motion'} does not request WebGL and removes preference listeners`, async () => {
    const events = new Set(); let cleanup;
    const canvas = {closest:()=>({}),addEventListener:(_name,fn)=>events.add(fn),removeEventListener:(_name,fn)=>events.delete(fn)};
    const preference = {matches:true,addEventListener:(_name,fn)=>events.add(fn),removeEventListener:(_name,fn)=>events.delete(fn)};
    const component = await compile('PhotographyCamera.tsx', {window:{matchMedia:()=>preference},clearTimeout(){},setTimeout(){assert.fail('Must not load camera runtime');}}, {
      react:{useContext:()=>paused,useRef:()=>({current:canvas}),useEffect:effect=>{cleanup=effect();}},'react/jsx-runtime':{jsx:()=>null,jsxs:()=>null},'../MotionPreference':{MotionPreference:{}},
    });
    component.default();cleanup?.();assert.equal(events.size,0);
  });
}

test('camera cancels deferred WebGL work when navigating away', async () => {
  const timers = new Set(), listeners = new Set(); let cleanup;
  const preference = {matches:false,addEventListener:(_name,fn)=>listeners.add(fn),removeEventListener:(_name,fn)=>listeners.delete(fn)};
  const component = await compile('PhotographyCamera.tsx', {window:{matchMedia:()=>preference},setTimeout:fn=>{timers.add(fn);return fn;},clearTimeout:fn=>timers.delete(fn)}, {
    react:{useContext:()=>false,useRef:()=>({current:{closest:()=>({}),addEventListener:(_name,fn)=>listeners.add(fn),removeEventListener:(_name,fn)=>listeners.delete(fn)}}),useEffect:effect=>{cleanup=effect();}},'react/jsx-runtime':{jsx:()=>null,jsxs:()=>null},'../MotionPreference':{MotionPreference:{}},
  });
  component.default();assert.equal(timers.size,1);cleanup();assert.equal(timers.size,0);assert.equal(listeners.size,0);
});

for (const throws of [false, true]) test(`camera preserves its fallback without importing the renderer when WebGL ${throws ? 'throws' : 'is unavailable'}`, async () => {
  const timers = new Map(), listeners = new Set(), root = {dataset:{}}; let cleanup;
  const preference = {matches:false,addEventListener:(_name,fn)=>listeners.add(fn),removeEventListener:(_name,fn)=>listeners.delete(fn)};
  const canvas = {closest:()=>root,getContext:()=>{if(throws)throw Error('GPU blocked');return null;},addEventListener:(_name,fn)=>listeners.add(fn),removeEventListener:(_name,fn)=>listeners.delete(fn)};
  const component = await compile('PhotographyCamera.tsx', {window:{matchMedia:()=>preference},setTimeout:fn=>{timers.set(1,fn);return 1;},clearTimeout:id=>timers.delete(id)}, {
    react:{useContext:()=>false,useRef:()=>({current:canvas}),useEffect:effect=>{cleanup=effect();}},'react/jsx-runtime':{jsx:()=>null,jsxs:()=>null},'../MotionPreference':{MotionPreference:{}},
  });
  component.default();timers.get(1)();await new Promise(setImmediate);
  assert.equal(root.dataset.cameraError,'WebGL2 unavailable');assert.equal(root.dataset.camera,undefined);
  cleanup();assert.equal(timers.size,0);assert.equal(listeners.size,0);
});

test('camera runtime stops rendering off-stage, while hidden and in the lightbox, then releases its WebGL resources', async () => {
  const callbacks = new Map(), events = new Map(), scroll = [], observers = [];
  let next = 0, gpuDisposed = false, rendered = 0, animationReverted = 0, hidden = false, modal = false;
  const eventTarget = name => ({addEventListener:(type,fn)=>events.set(`${name}:${type}`,fn),removeEventListener:type=>events.delete(`${name}:${type}`)});
  const style = () => ({setProperty(name,value){this[name]=value;},removeProperty(name){delete this[name.replace(/-([a-z])/g,(_m,l)=>l.toUpperCase())];}});
  const elements = new Map(['.raki-camera-stage','.raki-lens-photograph','.raki-lens-copy','.raki-shutter-exposure','.raki-camera-slot','.raki-hero','.raki-lens-story','#about-raki','#raki-contact'].map(key=>[key,{style:style(),getBoundingClientRect:()=>({top:600,height:270})}]));
  const root={...eventTarget('root'),style:style(),dispatchEvent(){},dataset:{},querySelector:key=>elements.get(key)};
  const canvas={...eventTarget('canvas'),getContext:()=>({})};
  class Renderer {
    setClearColor(){} setPixelRatio(value){assert.ok(value<=1.5);} setSize(){} render(){rendered++;}
    dispose(){gpuDisposed=true;} forceContextLoss(){assert.fail('The reusable canvas must remain valid for Pause/Resume');}
  }
  class PMREM { fromScene(){return new THREE.WebGLRenderTarget(1,1);} dispose(){} }
  class Observer { constructor(fn){this.fn=fn;this.disconnected=false;observers.push(this);} observe(){} disconnect(){this.disconnected=true;} }
  const runtime = await compile('camera-runtime.ts', {
    window:{innerWidth:1440,innerHeight:900,devicePixelRatio:3,scrollY:0,...eventTarget('window')},
    document:{get hidden(){return hidden;},body:{classList:{contains:()=>modal}},...eventTarget('document')},
    Event,performance:{now:()=>0},requestAnimationFrame:fn=>{callbacks.set(++next,fn);return next;},cancelAnimationFrame:id=>callbacks.delete(id),MutationObserver:Observer,ResizeObserver:Observer,
  }, {
    three:{...THREE,WebGLRenderer:Renderer,PMREMGenerator:PMREM},
    gsap:{__esModule:true,default:{registerPlugin(){},context:fn=>{fn();return{revert:()=>animationReverted++};},to:(target,options)=>scroll.push({target,options})}},
    'gsap/ScrollTrigger':{ScrollTrigger:{refresh(){}}},'./camera-model':{createStudioCamera},'./camera-story':{sampleCameraStory},
  });
  const dispose=runtime.mountCameraScene(root,canvas,false);
  const frame=time=>{const [id,fn]=callbacks.entries().next().value;callbacks.delete(id);fn(time);};
  frame(1500);assert.equal(root.dataset.camera,'ready');assert.equal(rendered,1);assert.equal(callbacks.size,1);
  assert.equal(elements.get('.raki-lens-photograph').inert,true,'Clipped photograph is excluded from keyboard focus');
  hidden=true;events.get('document:visibilitychange')();assert.equal(callbacks.size,0);
  hidden=false;events.get('document:visibilitychange')();assert.equal(callbacks.size,1);
  modal=true;observers[0].fn();assert.equal(callbacks.size,0);
  modal=false;observers[0].fn();assert.equal(callbacks.size,1);
  scroll[0].target.hero=1;scroll[1].target.lens=1;frame(1600);
  assert.equal(elements.get('.raki-lens-photograph').inert,false,'Revealed photograph supports keyboard interaction');
  assert.equal(callbacks.size,0,'No idle rendering behind the long photograph archive');
  assert.equal(elements.get('.raki-camera-stage').style.opacity,'0');
  assert.equal(elements.get('.raki-lens-copy').style.visibility,'hidden','Faded title cannot intercept photograph clicks or keyboard focus');
  scroll[2].target.studio=.5;scroll[2].options.onUpdate();frame(1700);assert.ok(rendered>1);
  let prevented=false;events.get('canvas:webglcontextlost')({preventDefault(){prevented=true;}});
  assert.ok(prevented);assert.equal(root.dataset.camera,undefined);assert.equal(callbacks.size,0);assert.equal(events.size,0);
  assert.ok(observers.every(observer=>observer.disconnected));assert.ok(gpuDisposed);assert.equal(animationReverted,1);
  assert.equal(elements.get('.raki-lens-copy').style.visibility,undefined,'The accessible photograph fallback restores its links');
  assert.equal(elements.get('.raki-lens-photograph').inert,false,'Fallback restores keyboard access');
  dispose();assert.equal(animationReverted,1);
});
