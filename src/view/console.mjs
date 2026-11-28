import {start} from '../run/start.mjs';
import {step} from '../run/step.mjs';
import {preview} from '../run/preview.mjs';
import {record} from '../run/record.mjs';
import {replay} from '../run/replay.mjs';
import {singable} from '../run/sing.mjs';
import {save, load, read, key} from '../support/storage.mjs';
import {download} from '../support/download.mjs';
import {drawScreen} from './screen.mjs';
const ids = 'boost sing settle rest reset seed export input status round score program crowd hand preview history pending plan';
export function mount() {
  const ui = Object.fromEntries(ids.split(' ').map(id => [id, document.getElementById(id)]));
  let state = load() || start(181);
  let selected;
  let take;
  ui.seed.value = state.seed;
  function proposals() {
    const singProposal = selected && singable(state) ? preview(state, {type:'sing', id:selected, boosted:ui.boost.checked}) : null;
    const settleProposal = state.pending ? preview(state, take ? {type:'settle', take} : {type:'settle'}) : null;
    return {singProposal, settleProposal, proposal:singProposal || settleProposal};
  }
  function render() {
    drawScreen(ui, state, {selected, take, ...proposals()}, {
      choose:id => { selected = id; render(); },
      adopt:value => { take = value; render(); },
      plan:scene => commit({type:'plan', scene})
    });
  }
  function adopt(next, message) {
    state = next;
    selected = undefined;
    take = undefined;
    ui.seed.value = state.seed;
    ui.status.textContent = message;
    render();
  }
  function persist() {
    return save(state) ? '' : '浏览器无法保存战报，请下载副本。';
  }
  function locked(apply) {
    if (navigator.locks?.request) navigator.locks.request('encore-circuit.commit', apply);
    else apply();
  }
  function stale() {
    const raw = read();
    return raw !== null && raw !== JSON.stringify(record(state));
  }
  function commit(command) {
    locked(() => {
      if (stale()) {
        const current = load();
        if (current) {
          adopt(current, '另一控台已更新场况，请按最新场况重新决定。');
          return;
        }
      }
      let next;
      try { next = step(state, command); }
      catch (error) {
        ui.status.textContent = error.message;
        render();
        return;
      }
      state = next;
      selected = undefined;
      take = undefined;
      ui.seed.value = state.seed;
      ui.boost.checked = false;
      ui.status.textContent = persist();
      render();
    });
  }
  function replace(build) {
    locked(() => {
      let next;
      try { next = build(); }
      catch (error) {
        ui.status.textContent = error instanceof SyntaxError ? '战报不是有效的 JSON。' : error.message;
        return;
      }
      state = next;
      selected = undefined;
      take = undefined;
      ui.seed.value = state.seed;
      ui.boost.checked = false;
      ui.status.textContent = persist();
      render();
    });
  }
  ui.boost.addEventListener('change', render);
  ui.sing.addEventListener('click', () => { if (selected) commit({type:'sing', id:selected, boosted:ui.boost.checked}); });
  ui.settle.addEventListener('click', () => commit(take ? {type:'settle', take} : {type:'settle'}));
  ui.rest.addEventListener('click', () => commit({type:'rest'}));
  ui.reset.addEventListener('submit', event => {
    event.preventDefault();
    replace(() => start(ui.seed.valueAsNumber));
  });
  ui.export.addEventListener('click', () => download(state));
  ui.input.addEventListener('change', async () => {
    const file = ui.input.files[0];
    ui.input.value = '';
    if (!file) return;
    try {
      if (file.size > 16384) throw new Error('战报文件超过 16 KB。');
      const content = await file.text();
      replace(() => replay(JSON.parse(content)));
    } catch (error) { ui.status.textContent = error.message; }
  });
  window.addEventListener('storage', event => {
    if (event.key !== key || !stale()) return;
    const current = load();
    if (current) adopt(current, '已同步另一控台的场况。');
  });
  render();
}
