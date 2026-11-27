import {encoreBonus} from '../hall/encore.mjs';
export function canEncore(state) {
  if (state.usedEncore) return false;
  try { encoreBonus(state.scene, state.crowd, true); return true; } catch { return false; }
}
