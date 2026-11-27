import {step} from './step.mjs';
import {score} from '../hall/score.mjs';
export function preview(state, command) {
  try {
    const next = step(state, command);
    const outcome = {last:next.history.at(-1), result:score(next.crowd)};
    if (command.long && next.pending) {
      try {
        const done = step(next, {id:next.pending.id, boosted:false});
        outcome.finish = {last:done.history.at(-1), result:score(done.crowd)};
      } catch { /* 尾段预演不可用时不展示。 */ }
    }
    return outcome;
  } catch (error) {
    return {error:error.message};
  }
}
