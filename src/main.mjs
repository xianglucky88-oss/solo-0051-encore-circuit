import {start} from './run/start.mjs';
import {step} from './run/step.mjs';
import {preview} from './run/preview.mjs';
import {schedule} from './run/schedule.mjs';
import {save, load} from './support/storage.mjs';
import {bind} from './view/bind.mjs';
import {drawScreen} from './view/screen.mjs';
const ui = Object.fromEntries('boost play rest reset seed export input status round score program crowd hand preview history closures settlement'.split(' ').map(id => [id, document.getElementById(id)]));
let state = load() || start(181);
let selected;
ui.seed.value = state.seed;
function render() {
  const proposal = selected ? preview(state, {id:selected, boosted:ui.boost.checked}) : null;
  drawScreen(ui, state, selected, proposal, id => {
    selected = id;
    render();
    ui.hand.querySelector('[aria-pressed="true"]')?.focus();
  }, closures => change(() => schedule(state, closures)));
}
function change(next) {
  let result;
  try { result = next(); }
  catch (error) { ui.status.textContent = error instanceof SyntaxError ? '战报不是有效的 JSON。' : error.message; render(); return; }
  state = result;
  selected = undefined;
  ui.seed.value = state.seed;
  ui.boost.checked = false;
  ui.status.textContent = save(state) ? '' : '浏览器无法保存战报，请下载副本。';
  render();
}
bind(ui, {render, change, selected:() => selected, state:() => state, commit:(id, boosted) => change(() => step(state, {id, boosted}))});
render();
