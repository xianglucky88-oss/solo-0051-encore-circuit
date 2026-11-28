export function record(state) {
  const legacy = state.commands.every(command => command.type === 'play' || command.type === 'rest');
  if (legacy) {
    return {version:1, seed:state.seed, commands:state.commands.map(command =>
      command.type === 'rest' ? {id:null, boosted:false} : {id:command.id, boosted:command.boosted})};
  }
  return {version:2, seed:state.seed, commands:state.commands};
}
