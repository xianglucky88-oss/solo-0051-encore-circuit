import {step} from './step.mjs';
import {score} from '../hall/score.mjs';
export function preview(state, command) {
  try {
    const next = step(state, command);
    return {last:next.history.at(-1), result:score(next.crowd, next.history)};
  } catch (error) {
    return {error:error.message};
  }
}
