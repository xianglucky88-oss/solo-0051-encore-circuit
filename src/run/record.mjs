import {encodePartialRecord} from './partial.mjs';
export function record(state) {
  if (state.partial) return encodePartialRecord(state);
  return {version: 1, seed: state.seed, commands: state.history.map(({id, boosted}) => ({id, boosted}))};
}
