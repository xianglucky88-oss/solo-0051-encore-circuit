import {program} from '../hall/program.mjs';
import {score} from '../hall/score.mjs';
import {drawProgram} from './program.mjs';
import {drawCrowd} from './crowd.mjs';
import {drawHand} from './cards.mjs';
import {drawPreview} from './preview.mjs';
import {drawHistory} from './history.mjs';
import {drawClosures} from './closures.mjs';
import {drawSettlement} from './settlement.mjs';
export function drawScreen(ui, state, selection, proposal, choose, reschedule) {
  const ended = state.scene === program.length;
  const tally = score(state.crowd, state.history);
  const rank = tally.rank ? ` · ${tally.rank}` : tally.pending ? ' · 保底待定' : '';
  ui.round.textContent = ended ? '巡演落幕' : `第 ${state.scene + 1} 幕 · ${program[state.scene].name}`;
  ui.score.textContent = `${tally.points} 分 · 体力 ${state.stamina}${rank}`;
  drawProgram(ui.program, state.scene);
  drawCrowd(ui.crowd, state.crowd, state.history, state.closures, state.scene);
  drawHand(ui.hand, ended ? [] : state.hand, selection, choose);
  drawPreview(ui.preview, ended ? {error:'本场已落幕。可下载战报或开启新一场。'} : proposal);
  drawHistory(ui.history, state.history);
  drawClosures(ui.closures, state, state.history.length > 0, reschedule);
  drawSettlement(ui.settlement, tally, ended);
  ui.play.disabled = ended || !proposal || Boolean(proposal.error);
  ui.rest.disabled = ended;
  ui.boost.disabled = ended || state.usedEncore;
}
