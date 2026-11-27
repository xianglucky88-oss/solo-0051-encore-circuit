import {normalizeClosures} from '../hall/closures.mjs';

// 开场前（尚无任何幕动作）排定每幕停开哪些区；每幕至少保留一个开放席。
export function schedule(state, closures) {
  if (state.scene !== 0 || state.history.length !== 0) {
    throw new Error('开场后排表已锁定，停开安排只能在开场前排定。');
  }
  return {...state, closures:normalizeClosures(closures)};
}
