import {program} from '../hall/program.mjs';
import {moveGroups} from '../hall/seating.mjs';
export function swapSeats(state, first, second) {
  if (!program[state.scene]) throw new Error('巡演已落幕。');
  if (state.swapped) throw new Error('本幕已经换过座位。');
  const crowd = moveGroups(state.crowd, first, second);
  return {...state, crowd, swapped:true, history:[...state.history, {swap:[first, second]}]};
}
