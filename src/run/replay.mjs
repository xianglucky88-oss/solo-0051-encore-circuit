import {start} from './start.mjs';
import {step} from './step.mjs';
import {program} from '../hall/program.mjs';
import {setupDouble} from '../act/double.mjs';
import {confirmPact} from './pact.mjs';
import {isCopy, tokenId} from '../act/copy.mjs';

function validateRecord(record) {
  if (record?.version !== 1 || !Array.isArray(record.commands)) throw new Error('战报版本或节目指令无效。');
  const sceneCommands = record.commands.filter(command => !command.release);
  if (sceneCommands.length > program.length) throw new Error('战报节目指令超出六幕。');
  for (const command of record.commands) {
    if (!command || (command.id !== null && typeof command.id !== 'string') || typeof command.boosted !== 'boolean') {
      throw new Error('战报节目指令格式无效。');
    }
  }
}

export function replay(record) {
  validateRecord(record);
  let state = start(record.seed);
  if (record.setup) {
    if (!record.setup.actId || !record.setup.returnId) throw new Error('双谱排定记录无效。');
    state = setupDouble(state, record.setup.actId, record.setup.returnId);
  }
  if (record.pact) {
    if (!record.setup) throw new Error('约定记录缺少对应的双谱排定。');
    state = confirmPact(state, record.pact.ranges, record.pact.keys);
  }
  for (const command of record.commands) {
    if (command.release) {
      state = step(state, {id:null, boosted:false, release:true});
      continue;
    }
    if (isCopy(command.id) && !state.setup) throw new Error('双谱指令缺少对应的开场排定。');
    if (isCopy(command.id)) {
      const expected = tokenId(state.setup.actId, command.id.endsWith('#2') ? 2 : 1);
      if (expected !== command.id) throw new Error('双谱指令与开场排定的曲目不一致。');
    }
    state = step(state, command);
  }
  return state;
}
