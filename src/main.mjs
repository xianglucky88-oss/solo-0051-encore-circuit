import {start} from './run/start.mjs';
import {step} from './run/step.mjs';
import {preview} from './run/preview.mjs';
import {setupDouble} from './act/double.mjs';
import {confirmPact, releasePact} from './run/pact.mjs';
import {save, load} from './support/storage.mjs';
import {bind} from './view/bind.mjs';
import {drawScreen, currentKey} from './view/screen.mjs';
import {createPactPanel} from './view/pact.mjs';
const ui = Object.fromEntries('boost play rest reset seed export input status round score program crowd hand preview history key keylabel pact'.split(' ').map(id => [id, document.getElementById(id)]));
let state = load() || start(181);
let selected;
const drafts = new Map();
ui.seed.value = state.seed;

const controller = {
  draft(name, initial) {
    if (!drafts.has(name)) drafts.set(name, {...initial, keys: initial.keys ? new Set(initial.keys) : initial.keys});
    return drafts.get(name);
  },
  render() { render(); },
  change(next) { change(next); },
  selected: () => selected,
  state: () => state,
  setupDouble: (actId, returnId) => setupDouble(state, actId, returnId),
  confirmPact: (ranges, keys) => confirmPact(state, ranges, keys),
  releasePact: () => releasePact(state),
  commit: (id, boosted, key) => change(() => step(state, {id, boosted, ...(key ? {key} : {})}))
};
const pactPanel = createPactPanel(ui.pact, controller);

function render() {
  const key = currentKey(ui, selected);
  const proposal = selected ? preview(state, {id: selected, boosted: ui.boost.checked, ...(key ? {key} : {})}) : null;
  drawScreen(ui, state, selected, proposal, id => {
    selected = id;
    render();
    ui.hand.querySelector('[aria-pressed="true"]')?.focus();
  }, pactPanel);
}
function change(next) {
  let result;
  try { result = next(); }
  catch (error) { ui.status.textContent = error instanceof SyntaxError ? '战报不是有效的 JSON。' : error.message; return; }
  state = result;
  selected = undefined;
  ui.seed.value = state.seed;
  ui.boost.checked = false;
  ui.key.dataset.chosen = '';
  ui.status.textContent = save(state) ? '' : '浏览器无法保存战报，请下载副本。';
  render();
}

ui.key.addEventListener('change', () => { ui.key.dataset.chosen = ui.key.value; render(); });
bind(ui, {render, change, selected:() => selected, state:() => state, commit:(id, boosted) => commit(id, boosted)});
function commit(id, boosted) {
  controller.commit(id, boosted, currentKey(ui, selected));
}
render();
