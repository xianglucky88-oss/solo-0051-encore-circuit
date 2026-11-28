import {program} from '../hall/program.mjs';
import {score} from '../hall/score.mjs';
import {encoreOutlook, outlookText} from '../hall/rhythm.mjs';
import {drawProgram} from './program.mjs';
import {drawCrowd} from './crowd.mjs';
import {drawHand} from './cards.mjs';
import {drawPreview} from './preview.mjs';
import {drawHistory} from './history.mjs';
export function drawScreen(ui, state, selection, proposal, choose) {
  const ended = state.scene === program.length;
  const locked = Boolean(state.pending);
  const tally = score(state.crowd);
  ui.round.textContent = ended ? tally.rank : `第 ${state.scene + 1} 幕 · ${program[state.scene].name}`;
  ui.score.textContent = `${tally.points} 分 · 体力 ${state.stamina}`;
  drawProgram(ui.program, state.scene);
  drawCrowd(ui.crowd, state.crowd);
  drawHand(ui.hand, ended || locked ? [] : state.hand, selection, choose);
  if (locked) {
    ui.preview.replaceChildren();
    ui.preview.append(
      Object.assign(document.createElement('strong'),
        {textContent: state.pending.stage === 'tapping' ? '节拍实演进行中：曲目已锁定、体力已扣除。' : '应援结束，请在实演面板中选择是否加演。'}));
  } else {
    drawPreview(ui.preview, ended ? {error:'本场已落幕。可下载战报或开启新一场。'} : proposal);
  }
  drawHistory(ui.history, state.history);
  ui.play.disabled = ended || locked || !proposal || Boolean(proposal.error);
  ui.rest.disabled = ended || locked;
  ui.boost.disabled = ended || locked || state.usedEncore;
  ui.live.disabled = ended || locked || !selection || !proposal || Boolean(proposal.error);
  if (!ended && !locked && selection) {
    ui.live.title = outlookText[encoreOutlook(state)];
  } else {
    ui.live.title = '';
  }
}
