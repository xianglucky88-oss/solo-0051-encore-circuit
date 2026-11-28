export function record(state) {
  return {version: 2, seed: state.seed,
    commands: state.history.map(({id, boosted, request}) => ({id, boosted, ...(request ? {zone: request} : {})}))};
}
