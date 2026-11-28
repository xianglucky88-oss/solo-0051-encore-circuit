import {start} from './run/start.mjs';
import {step} from './run/step.mjs';
import {preview} from './run/preview.mjs';
import {save, load} from './support/storage.mjs';
import {bind} from './view/bind.mjs';
import {drawScreen} from './view/screen.mjs';
const ui = Object.fromEntries('boost play rest reset seed export input status round score program crowd hand bench preview history'.split(' ').map(id => [id, document.getElementById(id)]));
let state = load() || start(181);
let selected;
ui.seed.value = state.seed;
function command() {
  if (!selected) return null;
  return selected.type === 'reserve' ? selected : {...selected, boosted:ui.boost.checked};
}
function render() {
  const proposal = command() ? preview(state, command()) : null;
  drawScreen(ui, state, selected, proposal, {
    choose:descriptor => { selected = descriptor; render(); },
    reserve:anchor => { selected = {type:'reserve', anchor}; render(); }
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
bind(ui, {
  render, change,
  selected:() => selected,
  state:() => state,
  play:() => change(() => step(state, command())),
  rest:() => change(() => step(state, {type:'rest'})),
  start:seed => change(() => start(seed))
});
render();
