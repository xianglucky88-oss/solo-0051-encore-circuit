import {sing} from './sing.mjs';
import {settle} from './settle.mjs';
export function play(state, id, boosted = false) {
  return settle(sing(state, id, boosted), undefined);
}
