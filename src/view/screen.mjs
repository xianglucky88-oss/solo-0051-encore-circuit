import {program} from '../hall/program.mjs';
import {score} from '../hall/score.mjs';
import {drawProgram} from './program.mjs';
import {drawCrowd} from './crowd.mjs';
import {drawHand} from './cards.mjs';
import {drawPreview} from './preview.mjs';
import {drawHistory} from './history.mjs';
import {drawTour} from './tour.mjs';
export function drawScreen(ui, state, selection, proposal, choose) {
  const ended = state.scene === program.length && (!state.mode || state.tour.station === 1);
  const tally = score(state.crowd);
  const label = state.mode === 'tour' ? `${state.tour.station === 0 ? '首站' : '次站'} · ` : '';
  ui.round.textContent = ended ? `${label}${tally.rank}` : `${label}第 ${state.scene + 1} 幕 · ${program[state.scene].name}`;
  ui.score.textContent = `${tally.points} 分 · 体力 ${state.stamina}`;
  drawTour(ui.tour, state);
  drawProgram(ui.program, state.scene);
  drawCrowd(ui.crowd, state.crowd);
  drawHand(ui.hand, ended ? [] : state.hand, selection, choose);
  drawPreview(ui.preview, ended ? {error:'本场已落幕。可下载战报或开启新一场。'} : proposal);
  drawHistory(ui.history, state.history);
  ui.play.disabled = ended || !proposal || Boolean(proposal.error);
  ui.rest.disabled = ended;
  ui.boost.disabled = ended || state.usedEncore;
}
