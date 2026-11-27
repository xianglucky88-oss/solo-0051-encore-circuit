import {program} from '../hall/program.mjs';
import {score} from '../hall/score.mjs';
import {drawProgram} from './program.mjs';
import {drawCrowd} from './crowd.mjs';
import {drawHand} from './cards.mjs';
import {drawPreview} from './preview.mjs';
import {drawHistory} from './history.mjs';
export function drawScreen(ui, state, selection, chosen, proposal, choose, pickGroup) {
  const ended = state.scene === program.length;
  const tally = score(state.crowd);
  ui.round.textContent = ended ? tally.rank : `第 ${state.scene + 1} 幕 · ${program[state.scene].name}`;
  ui.score.textContent = `${tally.points} 分 · 体力 ${state.stamina}`;
  drawProgram(ui.program, state.scene);
  drawCrowd(ui.crowd, state.crowd, chosen, pickGroup, ended || state.swapped);
  drawHand(ui.hand, ended ? [] : state.hand, selection, choose);
  drawPreview(ui.preview, ended ? {error:'本场已落幕。可下载战报或开启新一场。'} : proposal);
  drawHistory(ui.history, state.history);
  ui.play.disabled = ended || !proposal || Boolean(proposal.error) || proposal.swap === true;
  ui.rest.disabled = ended;
  ui.rest.title = ended ? '' : '休整一幕：恢复体力，各组热度降三点。';
  ui.boost.disabled = ended || state.usedEncore;
  ui.swap.disabled = ended || state.swapped || !proposal || proposal.swap !== true;
  ui.swap.textContent = state.swapped ? '本幕已换座' : '确认换座（每幕一次）';
}
