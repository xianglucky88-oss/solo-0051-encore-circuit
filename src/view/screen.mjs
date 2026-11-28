import {program} from '../hall/program.mjs';
import {settle} from '../hall/settlement.mjs';
import {drawProgram} from './program.mjs';
import {drawCrowd} from './crowd.mjs';
import {drawHand} from './cards.mjs';
import {drawPreview} from './preview.mjs';
import {drawHistory} from './history.mjs';
import {drawContract, drawLights} from './contract.mjs';

export function drawScreen(ui, state, selection, light, proposal, actions) {
  const ended = state.scene === program.length;
  const tally = settle(state.crowd, state.contract);
  const atEvidence = state.scene === 3 && state.contract?.status === 'signed';
  ui.round.textContent = ended ? tally.rank : `第 ${state.scene + 1} 幕 · ${program[state.scene].name}`;
  ui.score.textContent = `${tally.points} 分 · 体力 ${state.stamina}`;
  drawProgram(ui.program, state.scene);
  drawCrowd(ui.crowd, state.crowd, state.contract);
  drawHand(ui.hand, ended ? [] : state.hand, selection, actions.choose);
  drawContract(ui.contract, state, actions);
  drawLights(ui.lights, proposal?.lights || null, light, actions.chooseLight);
  drawPreview(ui.preview, ended ? finalePanel(tally) : (atEvidence ? {info:'请先在上方确认两席凭据再继续排节目。'} : proposal));
  drawHistory(ui.history, state.history);
  const blocked = ended || atEvidence || !proposal || Boolean(proposal.error);
  ui.play.disabled = blocked;
  ui.rest.disabled = ended || atEvidence;
  ui.boost.disabled = ended || state.usedEncore;
}

function finalePanel(tally) {
  const lines = [`基础分 ${tally.base} 分`];
  if (tally.bonus) lines.push(`两席都兑现，合约加 ${tally.bonus} 分`);
  if (tally.broken.length) lines.push(`落空承诺：${tally.broken.map(item => `第 ${item.evidence.scene + 1} 幕凭据 ${item.evidence.points} 分的席位未兑现`).join('；')}`);
  lines.push(`共 ${tally.points} 分 · ${tally.rank}`);
  return {info:lines.join('。')};
}
