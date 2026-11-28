import {shuffle} from '../act/shuffle.mjs';
import {draw} from '../act/hand.mjs';
import {initialCrowd} from '../hall/sections.mjs';
export function start(seed) {
  return {seed, scene:0, ...draw([], shuffle(seed)), stamina:6, crowd:initialCrowd(), previous:null,
    usedEncore:false, swapUsed:false, reserve:null, log:[], history:[]};
}
