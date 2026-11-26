export function record(state) {
  return {version:1, seed:state.seed, commands:state.history.map(({id, boosted}) => ({id, boosted}))};
}
