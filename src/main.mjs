import {start} from './run/start.mjs';
import {step} from './run/step.mjs';
import {preview} from './run/preview.mjs';
import {save, load} from './support/storage.mjs';
import {bind} from './view/bind.mjs';
import {drawScreen} from './view/screen.mjs';
const ui = Object.fromEntries('boost play rest swap reset seed export input status round score program crowd hand preview history'.split(' ').map(id => [id, document.getElementById(id)]));
let state = load() || start(181);
let selected;
let chosen = [];
let doneSwap;
ui.seed.value = state.seed;
function proposalFor() {
  if (chosen.length === 2 && !state.swapped) return preview(state, {swap:[chosen[0], chosen[1]]});
  if (selected) return preview(state, {id:selected, boosted:ui.boost.checked});
  if (doneSwap && state.swapped) return preview(state, {swap:doneSwap, done:true});
  return null;
}
function render() {
  drawScreen(ui, state, selected, chosen, proposalFor(), id => {
    selected = id;
    chosen = [];
    doneSwap = undefined;
    render();
    ui.hand.querySelector('[aria-pressed="true"]')?.focus();
  }, id => {
    if (chosen.includes(id)) chosen = chosen.filter(item => item !== id);
    else if (chosen.length === 2) chosen = [chosen[1], id];
    else chosen = [...chosen, id];
    doneSwap = undefined;
    render();
  });
}
function change(next, keep = false, keepBoost = false) {
  let result;
  try { result = next(); }
  catch (error) { ui.status.textContent = error instanceof SyntaxError ? '战报不是有效的 JSON。' : error.message; return false; }
  state = result;
  if (!keep) selected = undefined;
  chosen = [];
  doneSwap = undefined;
  ui.seed.value = state.seed;
  if (!keepBoost) ui.boost.checked = false;
  ui.status.textContent = save(state) ? '' : '浏览器无法保存战报，请下载副本。';
  render();
  return true;
}
bind(ui, {
  render,
  change,
  selected:() => selected,
  state:() => state,
  swap:() => {
    const pair = [...chosen];
    if (change(() => step(state, {swap:pair}), true, true)) { doneSwap = pair; render(); }
  },
  commit:(id, boosted) => change(() => step(state, {id, boosted})),
  rest:() => change(() => step(state, {id:null, boosted:false}), true)
});
render();
