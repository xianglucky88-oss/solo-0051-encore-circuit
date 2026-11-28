import {program} from '../hall/program.mjs';
import {maxStamina} from '../hall/fatigue.mjs';
import {adoption} from '../hall/versions.mjs';
export function settle(state, take) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  const pending = state.pending;
  if (!pending) throw new Error('本幕还没有实唱，不能定稿。');
  const [first, second] = pending.versions;
  let index = 0;
  let reason = null;
  if (second) ({index, reason} = adoption(first, second, take));
  else if (take !== undefined && take !== 1) throw new Error('本幕只有一版实唱，无从取舍。');
  const adopted = pending.versions[index];
  const crowd = Object.fromEntries(Object.entries(state.crowd).map(([id, zone]) =>
    [id, {...zone, total:zone.total + adopted.details.find(part => part.id === id).points}]));
  const stamina = Math.min(maxStamina, state.stamina + scene.recovery);
  const entry = {id:adopted.id, boosted:adopted.boosted, bridge:adopted.bridge, details:adopted.details,
    stamina, versions:pending.versions, take:index + 1, reason};
  return {...state, crowd, stamina, scene:state.scene + 1, pending:null, history:[...state.history, entry]};
}
