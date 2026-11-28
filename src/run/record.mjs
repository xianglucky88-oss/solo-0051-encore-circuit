import {isTour} from './tour.mjs';
export function record(state) {
  if (isTour(state)) return {version:2, seeds:state.tour.seeds, commands:state.tour.log};
  return {version:1, seed:state.seed, commands:state.history.map(({id, boosted}) => ({id, boosted}))};
}
