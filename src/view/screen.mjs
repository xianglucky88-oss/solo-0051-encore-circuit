import {program} from '../hall/program.mjs';
import {score} from '../hall/score.mjs';
import {drawProgram} from './program.mjs';
import {drawCrowd} from './crowd.mjs';
import {drawHand} from './cards.mjs';
import {drawPreview} from './preview.mjs';
import {drawHistory} from './history.mjs';
export function drawScreen(ui, state, selection, proposal, choose) {
  const ended = state.scene === program.length;
  const tally = score(state.crowd);
  ui.round.textContent = ended ? tally.rank : `第 ${state.scene + 1} 幕 · ${program[state.scene].name}`;
  ui.score.textContent = `${tally.points} 分 · 体力 ${state.stamina}`;
  drawProgram(ui.program, state.scene);
  drawCrowd(ui.crowd, state.crowd);
  drawHand(ui.hand, ended ? [] : state.hand, selection, choose);
  drawPreview(ui.preview, ended ? {error:'本场已落幕。可下载战报或开启新一场。'} : proposal);
  drawHistory(ui.history, state.history);
  ui.play.disabled = ended || !selection.length || !proposal || Boolean(proposal.error);
  ui.swap.disabled = ended || selection.length !== 2;
  ui.rest.disabled = ended;
  ui.boost.disabled = ended || state.usedEncore;
}
