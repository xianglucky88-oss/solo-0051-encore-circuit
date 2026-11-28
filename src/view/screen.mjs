import {program} from '../hall/program.mjs';
import {score} from '../hall/score.mjs';
import {drawProgram} from './program.mjs';
import {drawCrowd} from './crowd.mjs';
import {drawHand} from './cards.mjs';
import {drawPreview} from './preview.mjs';
import {drawHistory} from './history.mjs';
import {drawScenery} from './scenery.mjs';
import {drawWalk, entryStage} from './stage.mjs';
import {targetMap} from '../stage/layout.mjs';
export function drawScreen(ui, model) {
  const {state, selection, proposal, sceneryModel, walkModel, actions} = model;
  const ended = state.scene === program.length;
  const tally = score(state.crowd);
  ui.round.textContent = ended ? tally.rank : `第 ${state.scene + 1} 幕 · ${program[state.scene].name}`;
  ui.score.textContent = `${tally.points} 分 · 体力 ${state.stamina}`;
  drawProgram(ui.program, state.scene);
  drawCrowd(ui.crowd, state.crowd);
  drawHand(ui.hand, ended ? [] : state.hand, selection, actions.choose);
  drawPreview(ui.preview, ended ? {error:'本场已落幕。可下载战报或开启新一场。'} : proposal, actions);
  drawHistory(ui.history, state.history, index => actions.reviewHistory(index));
  drawScenery(ui.scenery, sceneryModel);
  if (walkModel) {
    const goals = targetMap(walkModel.layout, walkModel.style);
    drawWalk(ui.walk, {...walkModel, goals});
  } else {
    ui.walk.replaceChildren();
  }
  ui.play.disabled = ended || !proposal || Boolean(proposal.error);
  ui.rest.disabled = ended;
  ui.boost.disabled = ended || state.usedEncore;
}
export function reviewModel(state, index) {
  const entry = state.history[index];
  if (!entry?.change || !state.scenery) return null;
  const stage = entryStage(state, index);
  return {
    title: `第 ${index + 1} 幕走位复盘 · ${entry.change.beats} 拍`,
    layout: state.scenery,
    stage,
    paths: entry.change.paths,
    goals: targetMap(state.scenery, entry.change.style),
    beats: entry.change.beats,
    style: entry.change.style
  };
}
