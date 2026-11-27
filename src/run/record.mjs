export function record(state) {
  const data = {version:1, seed:state.seed};
  if (state.setup) data.setup = {...state.setup};
  if (state.pact) {
    data.pact = {ranges:state.pact.ranges, keys:state.pact.keys, plan:state.pact.plan};
  }
  data.commands = state.history.map(entry => {
    if (entry.release) return {id:null, boosted:false, release:true};
    const command = {id:entry.id, boosted:entry.boosted};
    if (entry.sungKey) command.key = entry.sungKey;
    return command;
  });
  return data;
}
