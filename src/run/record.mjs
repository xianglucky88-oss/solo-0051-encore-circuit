export function record(state) {
  return {version:2, seed:state.seed, commands:state.history.map(entry =>
    entry.ids ? {ids:entry.ids, boosted:entry.boosted} : {id:entry.id, boosted:entry.boosted})};
}
