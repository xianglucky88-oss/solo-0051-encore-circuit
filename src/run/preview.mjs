import {step} from './step.mjs';
import {score} from '../hall/score.mjs';
export function preview(state, command) {
  try {
    const next = step(state, command);
    return {last:next.pending ? next.pending.versions.at(-1) : next.history.at(-1) ?? null,
      pending:Boolean(next.pending), result:score(next.crowd)};
  } catch (error) {
    return {error:error.message};
  }
}
