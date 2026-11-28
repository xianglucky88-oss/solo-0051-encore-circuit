import {shuffle} from '../act/shuffle.mjs';
import {draw} from '../act/hand.mjs';
import {initialCrowd} from '../hall/sections.mjs';
import {initialStage} from '../stage/layout.mjs';
export function start(seed, scenery = null) {
  const base = {seed, scene:0, ...draw([], shuffle(seed)), stamina:6, crowd:initialCrowd(), previous:null, usedEncore:false, history:[]};
  if (!scenery) return base;
  return {...base, scenery, stage:initialStage(scenery)};
}
