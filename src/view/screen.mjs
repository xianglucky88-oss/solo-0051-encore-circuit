import {program} from '../hall/program.mjs';
import {score} from '../hall/score.mjs';
import {drawProgram} from './program.mjs';
import {drawCrowd} from './crowd.mjs';
import {drawHand} from './cards.mjs';
import {drawPreview} from './preview.mjs';
import {drawHistory} from './history.mjs';
import {keyOptions} from './pact.mjs';
import {styles} from '../act/catalog.mjs';
import {isCopy} from '../act/copy.mjs';

export function drawScreen(ui, state, selection, proposal, choose, pactPanel) {
  const ended = state.scene === program.length;
  const tally = score(state.crowd);
  ui.round.textContent = ended ? tally.rank : `第 ${state.scene + 1} 幕 · ${program[state.scene].name}`;
  ui.score.textContent = `${tally.points} 分 · 体力 ${state.stamina}`;
  drawProgram(ui.program, state.scene);
  drawCrowd(ui.crowd, state.crowd);
  drawHand(ui.hand, ended ? [] : state.hand, selection, choose);

  const options = ended ? [] : keyOptions(state, selection);
  ui.key.innerHTML = '';
  for (const key of options) {
    const item = document.createElement('option');
    item.value = key;
    item.textContent = `${styles[key]}调`;
    ui.key.append(item);
  }
  ui.keylabel.hidden = options.length === 0;
  const chosenKey = options.length ? (options.includes(ui.key.dataset.chosen) ? ui.key.dataset.chosen : options[0]) : undefined;
  if (options.length) {
    ui.key.value = chosenKey;
    ui.key.dataset.chosen = chosenKey;
  }

  pactPanel.update(state);
  drawPreview(ui.preview, ended ? {error:'本场已落幕。可下载战报或开启新一场。'} : proposal);
  drawHistory(ui.history, state.history);
  ui.play.disabled = ended || !proposal || Boolean(proposal.error);
  ui.rest.disabled = ended;
  ui.boost.disabled = ended || state.usedEncore;
}

export function currentKey(ui, selection) {
  if (!selection || !isCopy(selection) || ui.key.hidden) return undefined;
  return ui.key.value || undefined;
}
