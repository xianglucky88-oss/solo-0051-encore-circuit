import {start} from './run/start.mjs';
import {step} from './run/step.mjs';
import {preview} from './run/preview.mjs';
import {save, load} from './support/storage.mjs';
import {openCast} from './support/cast-window.mjs';
import {bind} from './view/bind.mjs';
import {drawScreen} from './view/screen.mjs';
import {drawCastPanel} from './view/cast.mjs';
import {bindScenery} from './view/scenery.mjs';
import {createConsoleCast} from './cast/console.mjs';
import {loadScenery} from './cast/scenery.mjs';
import {drawStage} from './cast/stage.mjs';

const ui = Object.fromEntries('boost play rest reset seed export input status round score program crowd hand preview history castState castOpen castBadge sceneryToggle sceneryCenter sceneryHint castPreview'.split(' ').map(id => [id, document.getElementById(id)]));
let state = load() || start(181);
let stage = loadScenery();
const cast = createConsoleCast(state);
let castWindow = null;
let selected;
ui.seed.value = state.seed;

function paintCast() {
  const frame = cast.frame();
  drawCastPanel(ui, frame, cast.connected(), stage);
  drawStage(ui.castPreview, frame, stage);
}

function render() {
  const proposal = selected ? preview(state, {id:selected, boosted:ui.boost.checked}) : null;
  drawScreen(ui, state, selected, proposal, id => {
    selected = id;
    render();
    ui.hand.querySelector('[aria-pressed="true"]')?.focus();
  });
  paintCast();
}

/** 演出与休整按顺序排队接播；新场和战报导入则用当时的现场重建时间线。 */
function change(next, meta = {kind:'commit', command:null}) {
  const before = state;
  let result;
  try { result = next(); }
  catch (error) { ui.status.textContent = error instanceof SyntaxError ? '战报不是有效的 JSON。' : error.message; return; }
  state = result;
  if (meta.kind === 'commit') cast.commit(before, state, meta.command);
  else cast.reset(state);
  selected = undefined;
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
  commit:(id, boosted) => change(() => step(state, {id, boosted}), {kind:'commit', command:{id, boosted}}),
  reset:seed => change(() => start(seed), {kind:'reset'}),
  importRecord:record => change(() => record, {kind:'reset'})
});
bindScenery(ui, () => stage, next => { stage = next; cast.setStage(next); paintCast(); });
ui.castOpen.addEventListener('click', () => {
  if (cast.connected() || (castWindow && !castWindow.closed)) {
    cast.shutdown();
    try { castWindow?.close(); } catch { /* 投屏窗口已不可访问。 */ }
    castWindow = null;
    paintCast();
  } else {
    castWindow = openCast();
    cast.republish();
    setTimeout(() => { if (castWindow && !castWindow.closed) cast.republish(); }, 450);
  }
});
setInterval(paintCast, 100);
render();
