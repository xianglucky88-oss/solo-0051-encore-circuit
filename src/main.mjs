import {start} from './run/start.mjs';
import {step} from './run/step.mjs';
import {preview} from './run/preview.mjs';
import {save, load} from './support/storage.mjs';
import {bind} from './view/bind.mjs';
import {drawScreen} from './view/screen.mjs';

const ui = Object.fromEntries('boost play rest reset seed export input status round score program crowd hand preview history contract lights'.split(' ')
  .map(id => [id, document.getElementById(id)]));
let state = load() || start(181);
let selected;
let light = null;
ui.seed.value = state.seed;

const currentCommand = () => selected === undefined ? null : {id:selected, boosted:ui.boost.checked, light:light || null};
function render() {
  const proposal = currentCommand() ? preview(state, currentCommand()) : null;
  drawScreen(ui, state, selected, light, proposal, {
    choose:id => { selected = id; light = null; render(); ui.hand.querySelector('[aria-pressed="true"]')?.focus(); },
    chooseLight:id => { light = id; render(); },
    sign:seats => change(() => step(state, {type:'sign', seats})),
    evidence:picked => change(() => step(state, {type:'evidence', picked}))
  });
}
function change(next) {
  try { state = next(); }
  catch (error) { ui.status.textContent = error instanceof SyntaxError ? '战报不是有效的 JSON。' : error.message; return; }
  selected = undefined;
  light = null;
  ui.seed.value = state.seed;
  ui.boost.checked = false;
  ui.status.textContent = save(state) ? '' : '浏览器无法保存战报，请下载副本。';
  render();
}
bind(ui, {
  render, change,
  state:() => state,
  step:command => step(state, command),
  get selected() { return selected; },
  commit:() => change(() => step(state, currentCommand()))
});
render();
