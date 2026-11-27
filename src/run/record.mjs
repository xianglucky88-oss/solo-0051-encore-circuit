export function record(state) {
  return {version:1, seed:state.seed, commands:state.history.map(({id, boosted, guarantee}) =>
    guarantee
      ? {id, boosted, guarantee:{section:guarantee.section, target:guarantee.target, stake:guarantee.stake}}
      : {id, boosted})};
}
