import {start} from './run/start.mjs';
import {step} from './run/step.mjs';
import {preview} from './run/preview.mjs';
import {save, load} from './support/storage.mjs';
import {bind} from './view/bind.mjs';
import {drawScreen} from './view/screen.mjs';
const ui = Object.fromEntries('boost play rest reset seed export input status round score program crowd hand preview history swap'.split(' ').map(id => [id, document.getElementById(id)]));
let state = load() || start(181);
let selected = [];
ui.seed.value = state.seed;
function commandFor(ids) {
  return ids.length === 2 ? {ids, boosted:ui.boost.checked} : {id:ids[0], boosted:ui.boost.checked};
}
function render() {
  const proposal = selected.length ? preview(state, commandFor(selected)) : null;
  drawScreen(ui, state, selected, proposal, id => {
    selected = selected.includes(id)
      ? selected.filter(card => card !== id)
      : selected.length === 2 ? [id] : [...selected, id];
    render();
    ui.hand.querySelector('[aria-pressed="true"]')?.focus();
  });
}
function change(next) {
  let result;
  try { result = next(); }
  catch (error) { ui.status.textContent = error instanceof SyntaxError ? '战报不是有效的 JSON。' : error.message; return; }
  state = result;
  selected = [];
  ui.seed.value = state.seed;
  ui.boost.checked = false;
  ui.status.textContent = save(state) ? '' : '浏览器无法保存战报，请下载副本。';
  render();
}
bind(ui, {
  render, change,
  selected:() => selected,
  state:() => state,
  swap:() => {
    if (selected.length === 2) { selected = [selected[1], selected[0]]; render(); }
  },
  rest:() => step(state, {id:null, boosted:false}),
  commit:() => change(() => step(state, commandFor(selected)))
});
render();
