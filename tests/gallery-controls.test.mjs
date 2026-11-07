import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const projects = JSON.parse(await readFile(new URL('../app/portfolio-data.json', import.meta.url), 'utf8'));
const techtrend = JSON.parse(await readFile(new URL('../app/lib/techtrend-screens.json', import.meta.url), 'utf8')).screens;
const pos = JSON.parse(await readFile(new URL('../app/lib/pos-screens.json', import.meta.url), 'utf8')).screens;
const flatten = node => !node || typeof node !== 'object' ? [] : [node, ...[node.props?.children].flat(Infinity).flatMap(flatten)];

async function viewer(path, exportName, props, screenData) {
  let source = await readFile(new URL(path, import.meta.url), 'utf8');
  if (exportName !== 'default') source += `\nexport { ${exportName} };`;
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 } });
  let active = 0;
  let refIndex = 0;
  const refs = [];
  const jsx = (type, props) => ({ type, props });
  const modules = {
    react: { useEffect() {}, useRef: value => refs[refIndex++] ?? (refs[refIndex - 1] = { current: value }), useState: () => [active, value => { active = typeof value === 'function' ? value(active) : value; }] },
    'react/jsx-runtime': { jsx, jsxs: jsx },
    './SiteLink': { default: 'a' },
    '../lib/project-routes': { projectDetailPath: () => undefined },
    '../MotionPreference': { MotionPreference: {} },
    '../../lib/techtrend-screens.json': { screens: techtrend },
  };
  const exports = {};
  vm.runInNewContext(outputText, { exports, require: name => { assert.ok(name in modules, name); return modules[name]; } });
  const render = () => { refIndex = 0; return exports[exportName]({ ...props, active, select: value => { active = value; }, close() {}, onClose() {} }); };
  return { render, get active() { return active; }, images: screenData };
}

function exercise(app) {
  const emptyTouchStage = flatten(app.render()).find(n => n.props?.onTouchStart);
  emptyTouchStage.props.onTouchStart({ touches: [{ clientX: 200, clientY: 100 }] });
  assert.doesNotThrow(() => emptyTouchStage.props.onTouchEnd({ changedTouches: [] }));
  assert.equal(app.active, 0, 'An empty touchend must not advance the gallery');
  const count = app.images.length;
  for (let i = 0; i < count; i++) {
    const root = app.render();
    const nodes = flatten(root);
    assert.equal(nodes.find(n => n.type === 'img').props.src, app.images[i]);
    for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey', 'defaultPrevented']) {
      let prevented = false;
      root.props.onKeyDown({ key: 'ArrowLeft', [modifier]: true, preventDefault() { prevented = true; } });
      assert.equal(app.active, i);
      assert.equal(prevented, false);
    }
    root.props.onKeyDown({ key: 'ArrowRight', preventDefault() {} });
  }
  assert.equal(app.active, 0);
  const stage = flatten(app.render()).find(n => n.props.onTouchStart);
  const start = (x, y) => ({ clientX: x, clientY: y });
  stage.props.onTouchStart({ touches: [start(200, 200)] });
  stage.props.onTouchEnd({ changedTouches: [start(100, 500)] });
  assert.equal(app.active, 0, 'vertical scrolling must not change the image');
  stage.props.onTouchStart({ touches: [start(200, 200), start(220, 210)] });
  stage.props.onTouchEnd({ changedTouches: [start(50, 200)] });
  assert.equal(app.active, 0, 'multi-touch must not change the image');
  stage.props.onTouchStart({ touches: [start(200, 200)] });
  stage.props.onTouchCancel();
  stage.props.onTouchEnd({ changedTouches: [start(50, 200)] });
  assert.equal(app.active, 0, 'a canceled gesture must not change the image');
  stage.props.onTouchStart({ touches: [start(200, 200)] });
  stage.props.onTouchEnd({ changedTouches: [start(50, 210)] });
  assert.equal(app.active, 1 % count);
}

test('all 27 project galleries preserve images, browser shortcuts and touch scrolling', async () => {
  for (const project of projects) exercise(await viewer('../app/components/ProjectGallery.tsx', 'default', { project }, project.images));
});
test('all 28 TechTrend screens preserve browser shortcuts and touch scrolling', async () => {
  exercise(await viewer('../app/components/techtrend/TechTrendExperience.tsx', 'ScreenViewer', {}, techtrend.map(s => s.src)));
});
test('all nine POS screens preserve browser shortcuts and touch scrolling', async () => {
  exercise(await viewer('../app/components/case-study/ScreenGallery.tsx', 'Viewer', { name: 'POS System', screens: pos }, pos.map(s => s.src)));
});
