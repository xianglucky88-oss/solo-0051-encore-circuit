export function record(state) {
  return {
    version:1, seed:state.seed,
    commands:state.history.map(({id, boosted, plan, adapted}) => {
      const command = {id, boosted};
      if (plan) command.plan = plan;
      if (adapted) command.adapted = adapted;
      return command;
    })
  };
}
