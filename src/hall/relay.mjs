import {findAct} from '../act/find.mjs';
import {draw} from '../act/hand.mjs';
import {program} from './program.mjs';
import {maxStamina} from './fatigue.mjs';
import {nextStyle} from './transition.mjs';

// 首站末曲之后，次站必须按原循环连续实唱的三幕曲风。
export function relayPlan(from) {
  const first = nextStyle(from);
  if (!first) throw new Error('首站末曲没有可衔接的曲风。');
  const second = nextStyle(first);
  return [first, second, nextStyle(second)];
}

// 从前四幕中的某一幕开始，用手牌、实际补牌和体力能否兑现接力。
// 交接尚未开始时允许在交界处先休整一幕；接力一旦开始就必须连续实唱。
export function relayCanFinish({scene, hand, deck, stamina, progress}, required) {
  if (progress >= required.length) return true;
  if (scene >= 4) return false;
  if (4 - scene < required.length - progress) return false;
  if (progress === 0) {
    const rested = Math.min(maxStamina, stamina + 2 + program[scene].recovery);
    if (relayCanFinish({scene:scene + 1, hand, deck, stamina:rested, progress}, required)) return true;
  }
  const style = required[progress];
  const tried = new Set();
  for (const id of hand) {
    if (tried.has(id)) continue;
    tried.add(id);
    const act = findAct(id);
    if (act.style !== style || act.cost > stamina) continue;
    const nextStamina = Math.min(maxStamina, stamina - act.cost + program[scene].recovery);
    const next = draw(hand.filter(card => card !== id), deck);
    if (relayCanFinish({scene:scene + 1, hand:next.hand, deck:next.deck, stamina:nextStamina, progress:progress + 1}, required)) return true;
  }
  return false;
}
