import {step} from './step.mjs';
import {score} from '../hall/score.mjs';
export function preview(state, command) {
  if (command && Array.isArray(command.swap) && command.done) {
    return {swap:true, done:true, crowd:state.crowd, result:score(state.crowd)};
  }
  try {
    const next = step(state, command);
    if (command && Array.isArray(command.swap)) {
      return {swap:true, crowd:next.crowd, result:score(next.crowd)};
    }
    return {last:next.history.at(-1), result:score(next.crowd)};
  } catch (error) {
    return {error:error.message};
  }
}
