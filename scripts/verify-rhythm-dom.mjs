// 用最小 DOM 桩驱动实演视图，覆盖 tapping -> choice -> 结算的渲染路径，无需浏览器。
import assert from 'node:assert/strict';
import {start} from '../src/run/start.mjs';
import {step} from '../src/run/step.mjs';
import {findAct} from '../src/act/find.mjs';

function makeEl(tag) {
  return {
    tag, children:[], textContent:'', className:'', hidden:false, disabled:false, title:'',
    value:'', type:'', files:[],
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren(...nodes) { this.children = nodes; },
    addEventListener() {}, removeEventListener() {},
    setAttribute() {}, focus() {}, click() {},
    querySelector() { return null; }
  };
}
const elements = {};
for (const id of ['boost','play','live','rest','reset','seed','export','input','status','round',
  'score','program','crowd','hand','preview','history','rhythm','rhythmLanes','rhythmTitle',
  'rhythmTip','rhythmLog','rhythmActions']) {
  elements[id] = makeEl(id);
}
globalThis.document = {
  getElementById:id => elements[id],
  createElement:tag => makeEl(tag),
  addEventListener() {}, removeEventListener() {}
};
globalThis.window = {addEventListener() {}, removeEventListener() {}};
globalThis.performance = {now:() => Date.now()};
let rafQueue = [];
globalThis.requestAnimationFrame = cb => { rafQueue.push(cb); return rafQueue.length; };
globalThis.cancelAnimationFrame = () => { rafQueue = []; };

const {mountRhythm} = await import('../src/view/rhythm.mjs');
let state = start(181);
for (let i = 0; i < 3; i++) {
  state = step(state, {id:state.hand.find(id => findAct(id).cost <= state.stamina), boosted:false});
}
const id = state.hand[0];
state = step(state, {mode:'live', id});

const controller = {
  state:() => state,
  actName:card => findAct(card).name,
  crowd:() => state.crowd,
  heatOf:zone => state.crowd[zone].heat,
  outlook:() => 'performance',
  press:entry => { state = step(state, {mode:'live-press', press:entry}); },
  finish:() => { state = step(state, {mode:'live-finish'}); },
  resolve:boosted => { state = step(state, {mode:'live-resolve', boosted}); },
  persist:() => {}
};
const rhythm = mountRhythm(elements, controller);
rhythm.sync();
assert.equal(elements.rhythm.hidden, false);
assert.equal(elements.rhythmTitle.textContent.includes('击拍应援'), true);
assert.equal(elements.rhythmLanes.children.length, 3);

controller.press(['ring', 100]);
controller.press(['loft', 180]);
controller.press(['floor', 300]);
controller.finish();
assert.equal(state.pending.stage, 'choice');
rhythm.sync();
assert.equal(elements.rhythmTitle.textContent.includes('应援结算'), true);
assert.equal(elements.rhythmLanes.children.length, 3);
assert.equal(elements.rhythmActions.children.length, 2);

controller.resolve(false);
assert.equal(state.pending, null);
rhythm.sync();
assert.equal(elements.rhythm.hidden, true);
console.log('DOM 冒烟验证通过。');
