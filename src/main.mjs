import {start} from './run/start.mjs';
import {step} from './run/step.mjs';
import {preview} from './run/preview.mjs';
import {save, load} from './support/storage.mjs';
import {bind} from './view/bind.mjs';
import {drawScreen} from './view/screen.mjs';
const ui = Object.fromEntries('boost long play rest cut reset seed export input status round score program crowd hand preview history'.split(' ').map(id => [id, document.getElementById(id)]));
let state = load() || start(181);
let selected;
ui.seed.value = state.seed;
function command() {
  if (state.pending) return {id:state.pending.id, boosted:false};
  if (selected === undefined) return null;
  if (state.truncated) return {id:selected, boosted:ui.boost.checked};
  return ui.long.checked ? {id:selected, boosted:false, long:true} : {id:selected, boosted:ui.boost.checked};
}
function render() {
  const current = command();
  const proposal = current ? preview(state, current) : null;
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
  ui.long.checked = false;
  ui.status.textContent = save(state) ? '' : '浏览器无法保存战报，请下载副本。';
  render();
}
bind(ui, {render, change, state:() => state,
  commit:() => change(() => step(state, command())),
  rest:() => change(() => step(state, {id:null, boosted:false})),
  cut:() => change(() => step(state, {id:null, boosted:false, cut:true}))});
render();
