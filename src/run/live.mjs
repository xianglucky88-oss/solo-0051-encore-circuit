import {findAct} from '../act/find.mjs';
import {draw} from '../act/hand.mjs';
import {program} from '../hall/program.mjs';
import {sections} from '../hall/sections.mjs';
import {fatigue} from '../hall/fatigue.mjs';
import {transition} from '../hall/transition.mjs';
import {reaction} from '../hall/reaction.mjs';
import {encoreBonus} from '../hall/encore.mjs';
import {judgeRhythm, applyRhythm, isValidPress} from '../hall/rhythm.mjs';

// 开唱即按原条件验牌与体力，立即扣费并锁定曲目；出牌、补手、回体和走幕都推迟到整幕结束。
export function beginLive(state, id) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (state.pending) throw new Error('本幕节拍实演尚未结束。');
  if (!state.hand.includes(id)) throw new Error('这首曲目当前不在手牌中。');
  const act = findAct(id);
  const stamina = state.stamina - act.cost; // fatigue 仍按原规则校验，开唱先不结算回复
  fatigue(state.stamina, act.cost, scene.recovery);
  return {...state, stamina, pending:{stage:'tapping', id, pressed:[]}};
}

export function registerPress(state, entry) {
  const pending = state.pending;
  if (!pending || pending.stage !== 'tapping') throw new Error('当前不在击拍应援阶段。');
  if (!isValidPress(entry)) throw new Error('击拍记录格式无效。');
  if (pending.pressed.some(press => press[0] === entry[0] && press[1] === entry[1])) return state;
  return {...state, pending:{...pending, pressed:[...pending.pressed, entry]}};
}

// 应援 400 毫秒结束：亮出击拍命中、实得分数与热度变化，再让玩家选择加演。
export function finishRhythm(state) {
  const pending = state.pending;
  if (!pending || pending.stage !== 'tapping') throw new Error('当前不在击拍应援阶段。');
  const {hits, verdict} = judgeRhythm(pending.pressed);
  const {crowd, rhythm} = applyRhythm(state.crowd, hits);
  return {...state, crowd, pending:{stage:'choice', id:pending.id, pressed:pending.pressed, hits, verdict, rhythm}};
}

// 加演选择之后，原曲按当幕聚光、曲风衔接、应援后的热度和刚作的选择结算；
// 到这里才出牌、补手、回体并推进幕次，已支付的体力与已兑现的应援只发生一次。
export function resolveLive(state, boosted) {
  const pending = state.pending;
  if (!pending || pending.stage !== 'choice') throw new Error('本幕还没有结束击拍应援。');
  if (typeof boosted !== 'boolean') throw new Error('节目指令格式无效。');
  const scene = program[state.scene];
  const act = findAct(pending.id);
  if (boosted) {
    if (state.usedEncore) throw new Error('本场返场机会已经使用。');
    encoreBonus(state.scene, state.crowd, true); // 第四幕门槛与两点热度门槛，按原规则校验
  }
  const encore = encoreBonus(state.scene, state.crowd, boosted);
  const bridge = transition(state.previous, act.style);
  const details = sections.map(zone =>
    ({id:zone.id, ...reaction(zone, state.crowd[zone.id], act, scene, bridge, encore)}));
  const crowd = Object.fromEntries(details.map(zone =>
    [zone.id, {heat:zone.heat, total:state.crowd[zone.id].total + zone.points}]));
  const stamina = Math.min(8, state.stamina + scene.recovery);
  return {...state, ...draw(state.hand.filter(card => card !== pending.id), state.deck),
    scene:state.scene + 1, stamina, crowd, previous:act.style, usedEncore:state.usedEncore || boosted, pending:null,
    history:[...state.history, {id:pending.id, boosted, stamina, bridge, details,
      live:{pressed:pending.pressed, hits:pending.hits, rhythm:pending.rhythm}}]};
}
