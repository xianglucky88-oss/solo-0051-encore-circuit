export function record(state) {
  return {version:2, seed:state.seed, commands:state.log};
}
