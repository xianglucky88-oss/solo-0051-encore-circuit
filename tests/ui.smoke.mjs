// 最小 DOM 桩：仅用于在 Node 中冒烟验证视图渲染与主控制器接线，不进入生产代码。
class El {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.attributes = {};
    this.style = {};
    this.className = '';
    this.textContent = '';
    this.files = [];
    this._listeners = new Map();
    this.value = '';
    this.disabled = false;
    this.checked = false;
    this.min = 0;
    this.max = 0;
    this._type = '';
  }
  get type() { return this._type; }
  set type(value) { this._type = value; this.attributes.type = value; }
  append(...kids) { for (const k of kids) if (k) this.children.push(k); }
  replaceChildren(...kids) { this.children = [...kids]; }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return this.attributes[k]; }
  addEventListener(type, fn) {
    if (!this._listeners.has(type)) this._listeners.set(type, []);
    this._listeners.get(type).push(fn);
  }
  dispatch(type, event = {}) {
    for (const fn of this._listeners.get(type) ?? []) fn({...event, preventDefault() {}, target: this});
  }
  click() { this.dispatch('click'); }
  focus() {}
  querySelector(sel) {
    const attr = sel.match(/\[aria-pressed="true"\]/);
    if (attr) return this.children.find(c => c.attributes['aria-pressed'] === 'true') ?? null;
    return null;
  }
  get text() {
    return [this.textContent, ...this.children.map(c => c.text)].filter(Boolean).join(' ');
  }
}
const elements = {};
const ids = 'boost play rest reset seed export input status round score program crowd hand preview history scenery walk'.split(' ');
for (const id of ids) elements[id] = new El('div');
elements.seed.valueAsNumber = 181;
elements.seed.value = '181';
globalThis.document = {
  getElementById: id => elements[id] ?? (elements[id] = new El('div')),
  createElement: tag => new El(tag)
};
globalThis.localStorage = {
  store: new Map(),
  setItem(k, v) { this.store.set(k, v); },
  getItem(k) { return this.store.has(k) ? this.store.get(k) : null; }
};
globalThis.URL = {createObjectURL: () => 'blob:x', revokeObjectURL() {}};
globalThis.Blob = class Blob { constructor(parts) { this.parts = parts; } };
globalThis.setInterval = (fn, ms) => 1;
globalThis.clearInterval = () => {};
globalThis.setTimeout = fn => { Promise.resolve().then(fn); return 0; };

await import('/workspace/src/main.mjs');
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
assert(elements.hand.children.length === 4, '渲染四张手牌');
assert(elements.scenery.text.includes('普通场'), '无布景时提示普通场');

// 模拟导入布景文件
const {sceneryTemplate} = await import('/workspace/src/stage/layout.mjs');
const file = {size: 1000, text: async () => JSON.stringify(sceneryTemplate)};
const sceneryInput = (() => {
  // 找到 scenery 面板内的 file input
  function findInput(el) {
    if (el.tag === 'input' && el.attributes.type === 'file') return el;
    for (const c of el.children) { const r = findInput(c); if (r) return r; }
    return null;
  }
  return findInput(elements.scenery);
})();
assert(sceneryInput, '布景文件输入框存在');
sceneryInput.files = [file];
sceneryInput.dispatch('change');
await new Promise(r => setTimeout(r, 5));
assert(elements.scenery.text.includes('待开场布景'), '导入后显示待开场布景');
assert(elements.scenery.text.includes('展台示例布景'), '显示布景名称');

// 开启新场，确认布景
elements.seed.valueAsNumber = 181;
elements.reset.dispatch('submit');
assert(elements.scenery.text.includes('本场已确认布景'), '新场确认布景');

// 选第一张手牌并预演
const firstCard = elements.hand.children[0];
firstCard.click();
assert(elements.preview.text.includes('换景'), '预演显示换景信息');
assert(elements.preview.text.includes('拍内同时到位'), '预演显示可到位');

// 触发预演走位按钮
const walkBtn = elements.preview.children.find(c => c.tag === 'button' && c.textContent === '预演走位');
assert(walkBtn, '存在预演走位按钮');
walkBtn.click();
assert(elements.walk.text.includes('换景预演'), '走位面板渲染');
assert(elements.walk.text.includes('/ 8 拍'), '显示拍数刻度');

// 实际演出
const before = elements.hand.children.length;
elements.play.click();
assert(elements.history.text.includes('含换景走位'), '历史记录含换景标记');
assert(elements.scenery.text.includes('本场已确认布景'), '演出后布景仍在');

// 休整不搬景
elements.rest.click();
assert(elements.history.children.length === 2, '两幕记录');
const restEntry = elements.history.children[1];
assert(!restEntry.text.includes('含换景走位'), '休整无换景');

// 复盘按钮
const reviewBtn = elements.history.children[0].children.find(c => c.tag === 'button');
assert(reviewBtn && reviewBtn.textContent === '复盘走位', '历史含复盘按钮');
reviewBtn.click();
assert(elements.walk.text.includes('走位复盘'), '复盘面板渲染');

// 下载战报并验证其内嵌布景
const {record} = await import('/workspace/src/run/record.mjs');
const {replay} = await import('/workspace/src/run/replay.mjs');
const saved = JSON.parse(globalThis.localStorage.getItem('encore-circuit.show.v1'));
assert(saved.scenery, '本地存档内嵌布景');
assert(saved.commands[0].plan, '存档含第一幕走位');
const restored = replay(JSON.parse(JSON.stringify(saved)));
assert(restored.scenery && restored.scene === 2, '存档可还原');

console.log('UI 冒烟测试通过：布景导入→开场确认→选曲预演→走位动画→演出→休整→历史复盘→战报还原 全链路正常 ✓');
