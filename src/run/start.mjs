import {shuffle} from '../act/shuffle.mjs';
import {draw} from '../act/hand.mjs';
import {initialCrowd} from '../hall/sections.mjs';
import {startTour} from './tour.mjs';
// 单站开演沿用原场次；传入次站场号则开启两站巡演。
export function start(seed, nextSeed) {
  if (nextSeed !== undefined) return startTour(seed, nextSeed);
  return {seed, scene:0, ...draw([], shuffle(seed)), stamina:6, crowd:initialCrowd(), previous:null, usedEncore:false, history:[]};
}
