import {start} from './start.mjs';
import {step} from './step.mjs';
import {program} from '../hall/program.mjs';
import {validateScenery} from '../stage/layout.mjs';
export function replay(record) {
  if (record?.version !== 1 || !Array.isArray(record.commands) || record.commands.length > program.length) {
    throw new Error('战报版本或节目指令无效。');
  }
  const scenery = record.scenery ? validateScenery(record.scenery) : null;
  let state = start(record.seed, scenery);
  for (const command of record.commands) {
    if (command.plan && !scenery) throw new Error('战报中的走位缺少对应布景。');
    state = step(state, {id: command.id, boosted: command.boosted, plan: command.plan ?? null});
  }
  return state;
}
