import assert from 'node:assert/strict';
import {start} from '../src/run/start.mjs';
import {step} from '../src/run/step.mjs';
import {evaluateOffer} from '../src/hall/rehearsal.mjs';
import {findAct} from '../src/act/find.mjs';
import {mountRehearsal} from '../src/view/rehearsal.mjs';
import {drawPreview} from '../src/view/preview.mjs';
import {drawHistory} from '../src/view/history.mjs';
import {preview as previewFn} from '../src/run/preview.mjs';
import {program} from '../src/hall/program.mjs';

// --- 极简 DOM 桩，仅实现视图模块实际用到的 API ---
class El {
  constructor(tag) { this.tag = tag; this.children = []; this.listeners = {}; this.attrs = {}; this._text = ''; this.className = ''; this.hidden = false; this.disabled = false; }
  get textContent() { return this._text; }
  set textContent(v) { this._text = String(v); this.children = []; }
  append(...kids) { this.children.push(...kids); }
  replaceChildren(...kids) { this.children = kids; this._text = ''; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  dispatch(type, event = {}) { for (const fn of this.listeners[type] || []) fn({preventDefault(){}, ...event}); }
  setAttribute(k, v) { this.attrs[k] = v; }
  querySelector() { return new El('span'); }
  get value() { return this._value ?? ''; }
  set value(v) { this._value = v; }
  get valueAsNumber() { const n = Number(this._value); return Number.isFinite(n) ? n : NaN; }
  get firstChild() { return this; }
}
globalThis.document = {createElement: tag => new El(tag)};
const ids = ['boost','play','rest','status','hand','preview','history','rehearse','rehearsePanel',
  'rehearseBenefit','rehearseOffer','rehearseCancel','floorA','floorB','labelA','labelB','relight','pending'];
const ui = Object.fromEntries(ids.map(id => [id, new El(id)]));
ui.floorA.value = 0; ui.floorB.value = 0; ui.relight.checked = false;

// 找可行种子
let seed = 1, card;
for (; seed < 5000; seed++) {
  const s = start(seed);
  for (const c of s.hand) {
    try { if (evaluateOffer(step(s, {id:null, boosted:false, plan:{card:c, relight:true, floors:{}}})).ok) { card = c; break; } } catch {}
  }
  if (card) break;
}
let state = start(seed);
let selected;
const controller = {
  state: () => state,
  selected: () => selected,
  step: command => step(state, command),
  change(fn) {
    const next = fn();
    state = next;
    selected = undefined;
  },
  previewPlan(plan) {
    try {
      const planned = step(state, {id:null, boosted:false, plan});
      return {offer: evaluateOffer(planned), beneficiary: planned.rehearsal.beneficiary};
    } catch (e) { return {error: e.message}; }
  }
};
const view = mountRehearsal(ui, controller);

// 未选手牌：按钮禁用
selected = undefined;
view.render(state);
assert.equal(ui.rehearse.disabled, true);

// 选手牌后面板可打开
selected = card;
view.render(state);
assert.equal(ui.rehearse.disabled, false);
ui.rehearse.dispatch('click');
assert.equal(ui.rehearsePanel.hidden, false);
assert.match(ui.rehearseBenefit.textContent, /受益席/);
// 要约已亮出照灯、毛分、热度
const offerText = ui.rehearseOffer.children.map(p => p.textContent).join('|');
assert.match(offerText, /实际照灯/);
assert.match(offerText, /毛分/);
assert.match(offerText, /演后热度/);

// 改底线输入会刷新要约（事件不报错）
ui.floorA.value = 0;
ui.floorA.dispatch('input');

// 提交安排 → 进入待演
ui.rehearsePanel.dispatch('submit');
assert.ok(state.rehearsal, '安排后状态含待演');
assert.equal(ui.rehearsePanel.hidden, true);
view.render(state);
assert.equal(ui.pending.hidden, false);
assert.match(ui.pending.children[0].textContent, /待演专场/);
// 待演期间排练按钮与加演禁用
assert.equal(ui.rehearse.disabled, true);

// 待演幕预览（选约定曲目）显示改编明细
selected = card;
const proposal = previewFn(state, {id: card, boosted: false});
assert.ok(proposal.last.adapted);
drawPreview(ui.preview, proposal);
const previewText = ui.preview.children.map(p => p.textContent).join('|');
assert.match(previewText, /专场改编/);
assert.match(previewText, /实际照灯/);

// 真正走完下一幕 → 兑现
controller.change(() => step(state, {id: card, boosted: false}));
assert.equal(state.rehearsal, null);
assert.equal(state.rehearsalUsed, true);
view.render(state);
assert.equal(ui.pending.hidden, true);
// 全场一次：按钮永久禁用
assert.equal(ui.rehearse.disabled, true);

// 历史标签
drawHistory(ui.history, state.history);
const labels = ui.history.children.map(li => li.textContent);
assert.match(labels[0], /专场排练安排/);
assert.match(labels[1], /专场兑现/);

console.log(`端到端视图验证通过（seed=${seed}，曲目=${findAct(card).name}）✔`);
