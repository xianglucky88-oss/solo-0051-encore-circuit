import {start} from './run/start.mjs';
import {startTour} from './run/tour.mjs';
import {step} from './run/step.mjs';
import {preview} from './run/preview.mjs';
import {save, load} from './support/storage.mjs';
import {bind} from './view/bind.mjs';
import {drawScreen} from './view/screen.mjs';
const ui = Object.fromEntries('boost play rest reset single seed next export input status round score program crowd hand preview history tour'.split(' ').map(id => [id, document.getElementById(id)]));
let state = load() || start(181);
let selected;
function showSeeds() {
  ui.seed.value = state.mode === 'tour' ? state.tour.seeds[0] : state.seed;
  ui.next.value = state.mode === 'tour' ? state.tour.seeds[1] : ui.next.value || state.seed + 1;
}
showSeeds();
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
  showSeeds();
  ui.boost.checked = false;
  ui.status.textContent = save(state) ? '' : '浏览器无法保存战报，请下载副本。';
  render();
}
bind(ui, {render, change, selected:() => selected, state:() => state,
  startTour:() => change(() => startTour(ui.seed.valueAsNumber, ui.next.valueAsNumber)),
  startSingle:() => change(() => start(ui.seed.valueAsNumber)),
  commit:(id, boosted) => change(() => step(state, {id, boosted}))});
render();
