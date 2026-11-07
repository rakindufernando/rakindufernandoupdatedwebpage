import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const { photos } = JSON.parse(await readFile(new URL('../app/lib/photography.json', import.meta.url), 'utf8'));
const logic = await readFile(new URL('../app/lib/photography.ts', import.meta.url), 'utf8');
const logicExports = {};
vm.runInNewContext(ts.transpileModule(logic, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText, { exports: logicExports, require: () => ({ default: { photos } }) });
const source = await readFile(new URL('../app/components/photography/PhotographyLightbox.tsx', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 } });
const flatten = node => !node || typeof node !== 'object' ? [] : [node, ...[node.props?.children].flat(Infinity).flatMap(flatten)];

function harness(hash = '#photographs') {
  let selected = null, mounted = false, pointer = 0, stateIndex = 0, sequence = photos;
  const entries = [{ hash, state: { preservedRouterState: true } }], events = new Map(), cleanups = [];
  const location = { hash, pathname: '/photography_rakistudios.html', search: '' };
  const apply = () => { location.hash = entries[pointer].hash; events.get('popstate')?.(); };
  const history = {
    get state() { return entries[pointer].state; },
    pushState(state, _title, url) { entries.splice(pointer + 1); entries.push({ state, hash: new URL(url, 'https://preview.example').hash }); pointer++; location.hash = entries[pointer].hash; },
    replaceState(state, _title, url) { entries[pointer] = { state, hash: new URL(url, 'https://preview.example').hash }; location.hash = entries[pointer].hash; },
    back() { if (pointer > 0) pointer--; apply(); }, forward() { if (pointer < entries.length - 1) pointer++; apply(); },
  };
  const jsx = (type, props) => ({ type, props });
  const modules = {
    react: { useRef: () => ({ current: null }), useState: () => stateIndex++ === 0 ? [selected, value => { selected = value; }] : [sequence, value => { sequence = value; }], useEffect: effect => { if (!mounted) cleanups.push(effect()); } },
    'react/jsx-runtime': { jsx, jsxs: jsx }, '../../lib/photography': logicExports,
  };
  const exports = {};
  vm.runInNewContext(outputText, { exports, window: { location, history, addEventListener: (name, effect) => events.set(name, effect), removeEventListener: name => events.delete(name) }, require: name => { assert.ok(name in modules, name); return modules[name]; } });
  return { render() { stateIndex = 0; const node = exports.default({ children: null }); mounted = true; return node; }, history, location, entries, events, get selected() { return selected; }, dispose() { cleanups.forEach(cleanup => cleanup?.()); } };
}

test('all 28 photographs preserve browser Back, Forward, direct links and modified-click behavior', () => {
  const app = harness(); const root = app.render(); let prevented = false;
  const link = { dataset: { photoOpen: photos[0].id }, focus() {}, closest: () => null };
  const event = { button: 0, target: { closest: () => link }, preventDefault() { prevented = true; } };
  root.props.onClick({ ...event, ctrlKey: true }); assert.equal(prevented, false);
  root.props.onClick(event); assert.equal(app.selected, 0); assert.equal(app.history.state.preservedRouterState, true);
  for (let i = 0; i < photos.length; i++) {
    app.render().props.children[1].props.select(i);
    assert.equal(app.selected, i); assert.equal(app.location.hash, `#${photos[i].id}`);
  }
  assert.equal(app.entries.length, 2); app.history.back(); assert.equal(app.selected, null);
  app.history.forward(); assert.equal(app.selected, 27); app.render().props.children[1].props.close(); assert.equal(app.selected, null);
  app.dispose(); assert.equal(app.events.size, 0);
  const direct = harness(`#${photos[7].id}`); direct.render(); assert.equal(direct.selected, 7);
  direct.render().props.children[1].props.close(); assert.equal(direct.selected, null); assert.equal(direct.location.pathname, '/photography_rakistudios.html'); direct.dispose();
});

test('photograph controls wrap, support horizontal swipes and ignore vertical scrolling, canceled touches and browser shortcuts', () => {
  let active = 0, zoom = false, refIndex = 0; const refs = [];
  const jsx = (type, props) => ({ type, props });
  const modules = {
    react: { useEffect() {}, useRef: value => refs[refIndex++] ?? (refs[refIndex-1] = { current: value }), useState: () => [zoom, value => { zoom = typeof value === 'function' ? value(zoom) : value; }] },
    'react/jsx-runtime': { jsx, jsxs: jsx }, '../../lib/photography': logicExports,
  };
  const exports = {};
  vm.runInNewContext(outputText, { exports, require: name => modules[name] });
  const render = () => { refIndex = 0; return exports.PhotoViewer({ photo: photos[active], active, select: value => { active = value; }, close() {} }); };
  for (let i = 0; i < photos.length; i++) {
    const root = render(); assert.equal(flatten(root).find(node => node.type === 'img').props.src, photos[i].src);
    for (const key of ['altKey','ctrlKey','metaKey','shiftKey','defaultPrevented']) root.props.onKeyDown({ key: 'ArrowLeft', [key]: true });
    assert.equal(active, i); root.props.onKeyDown({ key: 'ArrowRight', preventDefault() {} });
  }
  assert.equal(active, 0);
  const stage = flatten(render()).find(node => node.props.onTouchStart);
  const point = (x,y) => ({clientX:x,clientY:y});
  stage.props.onTouchStart({touches:[point(200,200)]}); stage.props.onTouchEnd({changedTouches:[point(180,400)]}); assert.equal(active,0);
  stage.props.onTouchStart({touches:[point(200,200),point(210,210)]}); stage.props.onTouchEnd({changedTouches:[point(50,200)]}); assert.equal(active,0);
  stage.props.onTouchStart({touches:[point(200,200)]}); stage.props.onTouchCancel(); stage.props.onTouchEnd({changedTouches:[point(50,200)]}); assert.equal(active,0);
  stage.props.onTouchStart({touches:[point(200,200)]}); stage.props.onTouchEnd({changedTouches:[point(50,200)]}); assert.equal(active,1);
  const zoomButton=flatten(render()).find(node=>node.type==='button' && node.props['aria-pressed'] !== undefined); zoomButton.props.onClick(); assert.equal(zoom,true);
  const subset = [photos[0], photos[5], photos[12]];
  active = 0;
  for (const expected of [5,12,0]) {
    refIndex = 0;
    exports.PhotoViewer({ photo: photos[active], active, sequence: subset, select: value => { active = value; }, close() {} }).props.onKeyDown({ key: 'ArrowRight', preventDefault() {} });
    assert.equal(active, expected);
  }
});

test('search keeps newest-first order for names, categories, dates, combined words and Sinhala captions', () => {
  const exports = logicExports;
  assert.equal(exports.filterPhotos(photos,'','all').length,28);
  assert.ok(exports.filterPhotos(photos,'birthday','celebrations').length > 0);
  assert.equal(exports.filterPhotos(photos,'වෙසක්','all')[0].id,'raki-photo-18');
  assert.equal(exports.filterPhotos(photos,'no matching photograph','all').length,0);
  assert.equal(exports.filterPhotos(photos,'','together').every(photo=>photo.collection==='together'),true);
  assert.equal(exports.filterPhotos(photos,'celebrations','all').length,photos.filter(photo=>photo.collection==='celebrations').length);
  assert.equal(exports.filterPhotos(photos,'RAMO’S 26th','all')[0].id,'raki-photo-28');
  assert.equal(exports.filterPhotos(photos,'2025-08-08','all')[0].id,'raki-photo-28');
  assert.equal(exports.filterPhotos(photos,'  2024  birthday  ','all').every(photo=>photo.date.startsWith('2024') && photo.collection==='celebrations'),true);
  assert.ok(exports.filterPhotos(photos,'2024 birthday','all').length > 0);
  const reversed = Object.freeze([...photos].reverse());
  for (const category of ['all', ...exports.collections.map(item=>item.id)]) {
    for (const query of ['', '2024', 'moratuwa', 'birthday', 'day', 'වෙසක්']) {
      const result=exports.filterPhotos(reversed,query,category);
      for(let i=1;i<result.length;i++) assert.ok(result[i-1].publication.timestamp>=result[i].publication.timestamp);
    }
  }
  assert.equal(reversed[0].id,photos.at(-1).id);
  assert.equal(exports.photos[0].date,'2025-08-08');
  assert.equal(exports.photos.at(-1).date,'2020-12-29');
  assert.equal(exports.photoDate(photos[0]),'08 Aug 2025');
});

test('filtered viewer history preserves the visible sequence after Back and Forward', () => {
  const app = harness(); const root = app.render();
  const selected = [photos[1],photos[7],photos[13]];
  const link = { dataset: { photoOpen: selected[0].id }, focus() {}, closest: () => ({ querySelectorAll: () => selected.map(photo=>({dataset:{photoOpen:photo.id}})) }) };
  root.props.onClick({ button:0, target:{closest:()=>link}, preventDefault(){} });
  assert.deepEqual(Array.from(app.history.state.rakiPhotoIds),selected.map(photo=>photo.id));
  app.render().props.children[1].props.select(7);
  app.history.back(); assert.equal(app.selected,null);
  app.history.forward(); assert.equal(app.selected,7);
  assert.deepEqual(Array.from(app.render().props.children[1].props.sequence,photo=>photo.id),selected.map(photo=>photo.id));
  app.dispose();
});

test('gallery search, filters and reset update rendered results and restore search focus', async () => {
  const gallerySource=await readFile(new URL('../app/components/photography/PhotographyGallery.tsx',import.meta.url),'utf8');
  const states=[],refs=[]; let stateIndex=0,refIndex=0,focusCount=0;
  const jsx=(type,props)=>({type,props});
  const modules={
    react:{useContext:()=>true,useEffect(){},useMemo:fn=>fn(),useState:value=>{const index=stateIndex++;if(!(index in states))states[index]=value;return [states[index],next=>{states[index]=next;}];},useRef:()=>{const index=refIndex++;return refs[index]??(refs[index]={current:index===1?{focus:()=>focusCount++}:null});}},
    'react/jsx-runtime':{jsx,jsxs:jsx},'../../lib/photography':logicExports,'../MotionPreference':{MotionPreference:{}},
  };
  const exports={};vm.runInNewContext(ts.transpileModule(gallerySource,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2020}}).outputText,{exports,require:name=>modules[name]});
  const render=()=>{stateIndex=0;refIndex=0;return flatten(exports.default());};
  const ids=nodes=>nodes.filter(node=>node.type==='figure').map(node=>node.props.id);
  let nodes=render();assert.equal(ids(nodes).length,28);
  nodes.find(node=>node.type==='input').props.onChange({target:{value:'2024'}});
  nodes=render();assert.ok(ids(nodes).length>0&&ids(nodes).length<28);
  nodes.find(node=>node.type==='select').props.onChange({target:{value:'together'}});
  nodes=render();assert.deepEqual(ids(nodes),Array.from(logicExports.filterPhotos(photos,'2024','together'),photo=>photo.id));
  nodes.find(node=>node.type==='input').props.onChange({target:{value:'no matching collection'}});
  nodes=render();assert.equal(ids(nodes).length,0);
  nodes.find(node=>node.type==='button'&&node.props.className==='raki-reset').props.onClick();
  nodes=render();assert.equal(ids(nodes).length,28);assert.equal(focusCount,1);
  assert.equal(nodes.find(node=>node.type==='button'&&node.props.className==='raki-reset').props.disabled,true);
});
