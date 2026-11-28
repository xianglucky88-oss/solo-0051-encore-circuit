import {program} from '../hall/program.mjs';
import {score} from '../hall/score.mjs';
import {singable} from '../run/sing.mjs';
import {drawProgram} from './program.mjs';
import {drawCrowd} from './crowd.mjs';
import {drawHand} from './cards.mjs';
import {drawPreview} from './preview.mjs';
import {drawHistory} from './history.mjs';
import {drawPending} from './pending.mjs';
import {drawPlan} from './plan.mjs';
export function drawScreen(ui, state, view, handlers) {
  const ended = state.scene === program.length;
  const tally = score(state.crowd);
  const singOpen = singable(state);
  ui.round.textContent = ended ? tally.rank
    : `第 ${state.scene + 1} 幕 · ${program[state.scene].name}${state.pending ? ' · 待定稿' : ''}${state.scene === state.retake ? ' · 补演幕' : ''}`;
  ui.score.textContent = `${tally.points} 分 · 体力 ${state.stamina}`;
  drawProgram(ui.program, state.scene);
  drawCrowd(ui.crowd, state.crowd);
  drawHand(ui.hand, ended ? [] : state.hand, singOpen ? view.selected : undefined, handlers.choose, !singOpen);
  drawPending(ui.pending, state, view.take, handlers.adopt);
  drawPreview(ui.preview, ended ? {error:'本场已落幕。可下载战报或开启新一场。'} : view.proposal);
  drawHistory(ui.history, state.history);
  drawPlan(ui.plan, state, handlers.plan);
  ui.sing.textContent = state.pending && singOpen ? '实唱第二版' : '实唱';
  ui.sing.disabled = !view.singProposal || Boolean(view.singProposal.error);
  ui.settle.disabled = !view.settleProposal || Boolean(view.settleProposal.error);
  ui.rest.disabled = ended || Boolean(state.pending);
  ui.boost.disabled = ended || state.usedEncore || !singOpen;
}
