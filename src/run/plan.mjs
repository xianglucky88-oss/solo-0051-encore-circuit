import {program} from '../hall/program.mjs';
export function plan(state, scene) {
  if (state.commands.length > 0) throw new Error('补演幕须在开场前指定。');
  if (state.retake !== null) throw new Error('本场已经指定过补演幕。');
  if (!Number.isInteger(scene) || scene < 0 || scene >= program.length) throw new Error('补演幕编号无效。');
  return {...state, retake:scene};
}
