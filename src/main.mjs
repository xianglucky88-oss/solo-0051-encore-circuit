import {start} from './run/start.mjs';
import {step} from './run/step.mjs';
import {preview} from './run/preview.mjs';
import {save, load} from './support/storage.mjs';
import {bind} from './view/bind.mjs';
import {drawScreen} from './view/screen.mjs';
import {mountRhythm} from './view/rhythm.mjs';
import {findAct} from './act/find.mjs';
import {encoreOutlook} from './hall/rhythm.mjs';

const ui = Object.fromEntries(
  'boost play live rest reset seed export input status round score program crowd hand preview history rhythm rhythm-lanes rhythm-title rhythm-tip rhythm-log rhythm-actions'
    .split(' ').map(id => [id, document.getElementById(id)]));

let state = load() || start(181);
let selected;
ui.seed.value = state.seed;

const rhythm = mountRhythm(ui, {
  state:() => state,
  actName:id => findAct(id).name,
  crowd:() => state.crowd,
  heatOf:id => state.crowd[id].heat,
  outlook:() => encoreOutlook(state),
  press:entry => change(() => step(state, {mode:'live-press', press:entry}), true), // change 内每次都 save
  finish:() => change(() => step(state, {mode:'live-finish'}), true),
  resolve:boosted => change(() => step(state, {mode:'live-resolve', boosted})),
  persist:() => { save(state); }
});

function render() {
  const proposal = selected ? preview(state, {id:selected, boosted:ui.boost.checked}) : null;
  drawScreen(ui, state, selected, proposal, id => {
    selected = id;
    render();
    ui.hand.querySelector('[aria-pressed="true"]')?.focus();
  });
  rhythm.sync();
}

function change(next, keepSelection = false) {
  let result;
  try { result = next(); }
  catch (error) { ui.status.textContent = error instanceof SyntaxError ? '战报不是有效的 JSON。' : error.message; return; }
  state = result;
  if (!keepSelection) selected = undefined;
  ui.seed.value = state.seed;
  ui.boost.checked = false;
  ui.status.textContent = save(state) ? '' : '浏览器无法保存战报，请下载副本。';
  render();
}

bind(ui, {
  render,
  change,
  selected:() => selected,
  state:() => state,
  commit:(id, boosted) => change(() => step(state, {id, boosted})),
  beginLive:id => change(() => step(state, {mode:'live', id}))
});

render();
