export function record(state) {
  return {version:1, seed:state.seed, closures:state.closures, commands:state.history.map(({id, boosted}) => ({id, boosted}))};
}
