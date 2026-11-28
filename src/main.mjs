import {start} from './run/start.mjs';
import {step} from './run/step.mjs';
import {preview} from './run/preview.mjs';
import {replay} from './run/replay.mjs';
import {save, load} from './support/storage.mjs';
import {downloadSceneryTemplate} from './support/scenery-file.mjs';
import {bind} from './view/bind.mjs';
import {drawScreen, reviewModel} from './view/screen.mjs';
import {parseScenery, targetMap} from './stage/layout.mjs';
const ui = Object.fromEntries('boost play rest reset seed export input status round score program crowd hand preview history scenery walk'.split(' ').map(id => [id, document.getElementById(id)]));
let state = load() || start(181);
let selected;
let pendingScenery = null;
let previewStyle = 'beat';
let walkModel = null;
ui.seed.value = state.seed;
function buildSceneryModel() {
  return {
    current: state.scenery ?? null,
    pending: pendingScenery,
    stage: state.stage ?? null,
    previewStyle,
    actions: {
      pickStyle: style => { previewStyle = style; render(); },
      loadScenery: loadScenery,
      downloadTemplate: downloadSceneryTemplate,
      discardPending: () => { pendingScenery = null; ui.status.textContent = '已撤下待开场布景，本场布景不变。'; render(); }
    }
  };
}
function buildWalkModel(proposal) {
  if (walkModel) return walkModel;
  if (!state.scenery || !proposal?.change || !selected) return null;
  return {
    title: `本幕换景预演 · ${proposal.change.beats} 拍`,
    layout: state.scenery,
    stage: state.stage,
    paths: proposal.change.paths,
    goals: targetMap(state.scenery, proposal.change.style),
    beats: proposal.change.beats,
    style: proposal.change.style
  };
}
function render() {
  const proposal = selected ? preview(state, {id: selected, boosted: ui.boost.checked}) : null;
  drawScreen(ui, {
    state,
    selection: selected,
    proposal,
    sceneryModel: buildSceneryModel(),
    walkModel: buildWalkModel(proposal),
    actions: {
      choose: id => {
        selected = id;
        walkModel = null;
        render();
        ui.hand.querySelector('[aria-pressed="true"]')?.focus();
      },
      previewWalk: () => { walkModel = buildWalkModel(proposal); render(); },
      reviewHistory: index => {
        walkModel = reviewModel(state, index);
        render();
      }
    }
  });
}
function change(next, message = '') {
  let result;
  try { result = next(); }
  catch (error) { ui.status.textContent = error instanceof SyntaxError ? '战报不是有效的 JSON。' : error.message; return; }
  state = result;
  selected = undefined;
  walkModel = null;
  ui.seed.value = state.seed;
  ui.boost.checked = false;
  ui.status.textContent = save(state) ? message : '浏览器无法保存战报，请下载副本。';
  render();
}
async function loadScenery(file) {
  try {
    if (file.size > 65536) throw new Error('布景文件超过 64 KB。');
    const layout = parseScenery(await file.text());
    pendingScenery = layout;
    previewStyle = 'beat';
    ui.status.textContent = state.scenery
      ? '布景已读入，将在下次开场时确认；当前演出继续使用本场布景。'
      : '布景已读入，将在下次开场时确认。';
    render();
  } catch (error) {
    ui.status.textContent = error instanceof SyntaxError ? '布景文件不是有效的 JSON。' : error.message;
  }
}
const controller = {
  render,
  state: () => state,
  selected: () => selected,
  commit: (id, boosted) => change(() => step(state, {id, boosted})),
  startNew: seed => change(() => {
    const next = start(seed, pendingScenery);
    pendingScenery = null;
    return next;
  }, state.scenery ? '新场已确认布景，本地布景文件更新留待下次开场。' : (pendingScenery ? '新场已按读入的布景开场。' : '')),
  importReport: data => change(() => {
    const next = replay(data);
    pendingScenery = null;
    return next;
  }, '战报已导入，并按其内嵌布景与每幕走位还原。')
};
bind(ui, controller);
render();
