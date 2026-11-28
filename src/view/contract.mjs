import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
import {program} from '../hall/program.mjs';
import {evidenceOptions} from '../run/contracts.mjs';

const zoneName = id => sections.find(zone => zone.id === id)?.name || id;
let draft = {};

// 灯位合约面板：开场前签约、第四幕入口交证、后半场显示兑付状态。
export function drawContract(target, state, actions) {
  const contract = state.contract;
  target.replaceChildren();
  if (!contract) {
    if (state.scene === 0 && state.history.length === 0) return target.append(signForm(actions));
    return;
  }
  if (contract.status === 'signed' && state.scene === 3) { draft = {}; return target.append(evidenceForm(state, actions)); }
  return target.append(statusPanel(contract));
}

function signForm(actions) {
  const box = node('article', undefined, 'contract-panel');
  box.append(node('h3', '开场前签订灯位合约（可选）'));
  box.append(node('p', '选择两个看台。各席需从前三幕一次“没受聚光且实得至少七分”的实演交证，同一幕只能给一席交证；第四幕凭不同幕的两份凭据开约。'));
  const picks = new Set();
  const checks = sections.map(zone => {
    const label = node('label', `${zone.name}（偏好${zone.favorite === 'beat' ? '律动' : zone.favorite === 'lyric' ? '抒情' : '实验'}）`);
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.addEventListener('change', () => {
      input.checked ? picks.add(zone.id) : picks.delete(zone.id);
      button.disabled = picks.size !== 2;
    });
    label.prepend(input);
    return label;
  });
  const button = node('button', '签订两席合约');
  button.disabled = true;
  button.addEventListener('click', () => actions.sign([...picks]));
  box.append(...checks, button);
  return box;
}

function evidenceForm(state, actions) {
  const options = evidenceOptions(state);
  const box = node('article', undefined, 'contract-panel');
  box.append(node('h3', '第四幕开约：确认两席凭据'));
  const seats = state.contract.seats;
  for (const seat of seats) {
    const list = options[seat.id] || [];
    const block = node('fieldset', undefined, 'evidence');
    block.append(node('legend', `${zoneName(seat.id)} 的可用凭据`));
    if (!list.length) block.append(node('p', '前三幕没有合格实演，无法交证。'));
    for (const candidate of list) {
      const label = node('label', `${program[candidate.scene].name}（第 ${candidate.scene + 1} 幕）实得 ${candidate.points} 分`);
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = `evidence-${seat.id}`;
      input.checked = draft[seat.id]?.scene === candidate.scene;
      input.addEventListener('change', () => { draft[seat.id] = candidate; refresh(); });
      label.prepend(input);
      block.append(label);
    }
    box.append(block);
  }
  const confirm = node('button', '亮出凭据开约', 'primary');
  const giveUp = node('button', '无合格凭据，放弃合约');
  function refresh() {
    const chosen = seats.map(seat => draft[seat.id]).filter(Boolean);
    const distinct = chosen.length === 2 && chosen[0].scene !== chosen[1].scene;
    confirm.disabled = !distinct;
  }
  confirm.addEventListener('click', () => actions.evidence(draft));
  giveUp.addEventListener('click', () => { draft = {}; actions.evidence(null); });
  box.append(confirm, giveUp);
  refresh();
  return box;
}

function statusPanel(contract) {
  const box = node('article', undefined, 'contract-panel');
  if (contract.status === 'void') {
    box.append(node('h3', '灯位合约未开成'), node('p', '两席凑不齐不同幕的合格凭据，本场合约作废；普通灯照常演出，不记合约履约。'));
    return box;
  }
  box.append(node('h3', `灯位合约 · ${contract.seats.every(seat => seat.fulfilled) ? '两席均已兑现' : '生效中'}`));
  for (const seat of contract.seats) {
    const ev = seat.evidence;
    const text = `${zoneName(seat.id)} · 凭据第 ${ev.scene + 1} 幕 ${ev.points} 分 · ` +
      (seat.fulfilled ? '已兑现（实得超过凭据）' : '待兑现（需后半场独得聚光且实得更高）');
    box.append(node('p', text, seat.fulfilled ? 'fulfilled' : 'pending'));
  }
  return box;
}

// 选好曲后展示哪些合约灯达得到眼前承诺，并标出是否仍可两全。
export function drawLights(target, lights, current, choose) {
  target.replaceChildren();
  if (!lights) return;
  const wrap = node('div', undefined, 'light-row');
  wrap.append(node('h3', '灯位（实演按实际灯位算反应与热度）'));
  const normal = node('label', `普通灯：照${zoneName(lights.normal.focus)}（按节目表，不记履约）`);
  const normalRadio = radio('light', current === null, () => choose(null));
  normal.prepend(normalRadio);
  wrap.append(normal);
  for (const option of lights.contractLights) {
    const reachable = option.fulfilled;
    const tag = reachable ? `可达承诺（实得 ${option.points} ＞ 凭据 ${option.threshold}）`
      : `达不到（实得 ${option.points} ≤ 凭据 ${option.threshold}）`;
    const both = option.preservesBoth ? '' : ' · 此照法保不住两份约';
    const label = node('label', `合约灯照${zoneName(option.seat)} · ${tag}${both}`, reachable ? 'reachable' : 'short');
    const input = radio('light', current === option.seat, () => choose(option.seat));
    // 仍有两全照法时，别把尚能两全的灯用成只能兑一份。
    if (lights.hasBothWays && !option.preservesBoth) { input.disabled = true; label.classList.add('blocked'); }
    label.prepend(input);
    wrap.append(label);
  }
  target.append(wrap);
}

function radio(name, checked, onChange) {
  const input = document.createElement('input');
  input.type = 'radio';
  input.name = name;
  input.checked = checked;
  input.addEventListener('change', onChange);
  return input;
}
