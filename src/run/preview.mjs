import {step} from './step.mjs';
import {score} from '../hall/score.mjs';
export function preview(state, command) {
  try {
    const next = step(state, command);
    const last = next.history.at(-1);
    return {last, result: score(next.crowd), stage: next.stage ?? null, change: last.change ?? null};
  } catch (error) {
    return {error: error.message};
  }
}
