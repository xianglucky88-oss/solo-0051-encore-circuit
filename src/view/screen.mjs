import {program} from '../hall/program.mjs';
import {score} from '../hall/score.mjs';
import {drawProgram} from './program.mjs';
import {drawCrowd} from './crowd.mjs';
import {drawHand} from './cards.mjs';
import {drawBench} from './bench.mjs';
import {drawPreview} from './preview.mjs';
import {drawHistory} from './history.mjs';
export function drawScreen(ui, state, selected, proposal, actions) {
  const ended = state.scene === program.length;
  const tally = score(state.crowd);
  ui.round.textContent = ended ? tally.rank : `第 ${state.scene + 1} 幕 · ${program[state.scene].name}`;
  ui.score.textContent = `${tally.points} 分 · 体力 ${state.stamina} · 换曲 ${state.swapUsed ? '已用' : '可用'}`;
  drawProgram(ui.program, state.scene);
  drawCrowd(ui.crowd, state.crowd);
  const canReserve = !ended && !state.reserve && state.scene < program.length - 1 && state.deck.length >= 2;
  drawHand(ui.hand, ended ? [] : state.hand, selected, actions.choose, actions.reserve, canReserve);
  drawBench(ui.bench, state, selected, actions, ended);
  drawPreview(ui.preview, ended ? {error:'本场已落幕。可下载战报或开启新一场。'} : proposal);
  drawHistory(ui.history, state.history);
  const reservePending = Boolean(selected && selected.type === 'reserve');
  ui.play.disabled = ended || !selected || Boolean(proposal && proposal.error);
  ui.play.textContent = reservePending ? '确认预留' : '演出';
  ui.rest.disabled = ended;
  ui.boost.disabled = ended || state.usedEncore || reservePending;
}
