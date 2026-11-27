import {start} from './run/start.mjs';
import {step} from './run/step.mjs';
import {preview} from './run/preview.mjs';
import {save, load} from './support/storage.mjs';
import {bind} from './view/bind.mjs';
import {drawScreen} from './view/screen.mjs';
import {drawPartialResult} from './view/partial.mjs';
import {reconstruct} from './run/reconstruct.mjs';
const ui = Object.fromEntries('boost play rest reset seed export input status round score program crowd hand preview history partialInput partialCheck partialApply partialResult'.split(' ').map(id => [id, document.getElementById(id === 'partialInput' ? 'partial-input' : id === 'partialCheck' ? 'partial-check' : id === 'partialApply' ? 'partial-apply' : id === 'partialResult' ? 'partial-result' : id)]));
let state = load() || start(181);
let selected;
let partialResult;
ui.seed.value = state.seed;
function render() {
  const proposal = selected ? preview(state, {id:selected, boosted:ui.boost.checked}) : null;
  drawScreen(ui, state, selected, proposal, id => {
    selected = id;
    render();
    ui.hand.querySelector('[aria-pressed="true"]')?.focus();
  });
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
function checkPartial() {
  let parsed;
  try {
    parsed = JSON.parse(ui.partialInput.value);
  } catch (error) {
    ui.status.textContent = '部分战报不是有效的 JSON。';
    return;
  }
  try {
    partialResult = reconstruct(parsed);
  } catch (error) {
    partialResult = null;
    ui.status.textContent = error.message;
    drawPartialResult(ui.partialResult, null);
    ui.partialApply.disabled = true;
    return;
  }
  ui.status.textContent = '';
  drawPartialResult(ui.partialResult, partialResult);
  ui.partialApply.disabled = partialResult.status !== 'ready';
}
function applyPartial() {
  if (!partialResult || partialResult.status !== 'ready') return;
  change(() => partialResult.state);
  partialResult = null;
  ui.partialInput.value = '';
  drawPartialResult(ui.partialResult, null);
  ui.partialApply.disabled = true;
}
bind(ui, {render, change, selected:() => selected, state:() => state, commit:(id, boosted) => change(() => step(state, {id, boosted})), checkPartial, applyPartial});
drawPartialResult(ui.partialResult, null);
render();
