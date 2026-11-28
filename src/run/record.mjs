import {sceneryToFile} from '../stage/layout.mjs';
export function record(state) {
  const data = {
    version: 1,
    seed: state.seed,
    commands: state.history.map(({id, boosted, change}) => ({
      id, boosted, ...(change ? {plan: change.paths} : {})
    }))
  };
  if (state.scenery) data.scenery = sceneryToFile(state.scenery);
  return data;
}
