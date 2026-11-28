import {step} from './step.mjs';
import {settle} from '../hall/settlement.mjs';
import {inspectLights} from '../hall/contract.mjs';
export function preview(state, command) {
  try {
    const next = step(state, command);
    const entry = next.history.at(-1);
    return {last:entry, result:settle(next.crowd, next.contract), lights:lightsFor(state, command)};
  } catch (error) {
    return {error:error.message};
  }
}
// 选好曲和是否加演后，查看哪些合约灯位达得到眼前的承诺。
function lightsFor(state, command) {
  if (command?.id === null || !state.contract || state.contract.status !== 'open') return null;
  try { return inspectLights(state, command.id, Boolean(command.boosted)); }
  catch { return null; }
}
