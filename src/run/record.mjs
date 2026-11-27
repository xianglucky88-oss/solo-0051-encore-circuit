export function record(state) {
  return {version:1, seed:state.seed, commands:state.history.map(entry =>
    entry.swap ? {swap:[...entry.swap]} : {id:entry.id, boosted:entry.boosted})};
}
