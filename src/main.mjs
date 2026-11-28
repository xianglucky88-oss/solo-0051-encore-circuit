import {start} from './run/start.mjs';
import {step} from './run/step.mjs';
import {preview} from './run/preview.mjs';
import {save, load} from './support/storage.mjs';
import {bind} from './view/bind.mjs';
import {drawScreen} from './view/screen.mjs';
import {evaluateOffer} from './hall/rehearsal.mjs';
const ui = Object.fromEntries('boost play rest reset seed export input status round score program crowd hand preview history rehearse rehearsePanel rehearseBenefit rehearseOffer rehearseCancel floorA floorB labelA labelB relight pending'.split(' ').map(id => [id, document.getElementById(id)]));
let state = load() || start(181);
let selected;
ui.seed.value = state.seed;
const controller = {
  render, change,
  selected:() => selected,
  state:() => state,
  step:command => step(state, command),
  commit:(id, boosted) => change(() => step(state, {id, boosted})),
  // 排练面板的纯预览：不落盘、不消耗待演，只返回下一幕改编要约。
  previewPlan(plan) {
    try {
      const planned = step(state, {id:null, boosted:false, plan});
      const offer = evaluateOffer(planned);
      return {offer, beneficiary: planned.rehearsal.beneficiary};
    } catch (error) { return {error:error.message}; }
  }
};
function render() {
  const proposal = selected ? preview(state, {id:selected, boosted:ui.boost.checked}) : null;
  drawScreen(ui, state, selected, proposal, id => {
    selected = id;
    render();
    ui.hand.querySelector('[aria-pressed="true"]')?.focus();
  }, controller);
}
function change(next) {
  let result;
  try { result = next(); }
  catch (error) { ui.status.textContent = error instanceof SyntaxError ? '战报不是有效的 JSON。' : error.message; return; }
  state = result;
  selected = undefined;
  ui.seed.value = state.seed;
  ui.boost.checked = false;
  ui.status.textContent = save(state) ? '' : '浏览器无法保存战报，请下载副本。';
  render();
}
bind(ui, controller);
render();
