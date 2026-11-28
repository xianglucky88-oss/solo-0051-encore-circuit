import {findAct} from '../act/find.mjs';
import {draw} from '../act/hand.mjs';
import {program} from '../hall/program.mjs';
import {fatigue} from '../hall/fatigue.mjs';
import {resolvePerformance} from '../hall/performance.mjs';
import {inspectLights, seatContract, unfulfilledSeats, keepsBothViable} from '../hall/contract.mjs';

export function play(state, id, boosted = false, light) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (!state.hand.includes(id)) throw new Error('这首曲目当前不在手牌中。');
  if (boosted && state.usedEncore) throw new Error('本场返场机会已经使用。');

  const act = findAct(id);
  const stamina = fatigue(state.stamina, act.cost, scene.recovery);

  // 普通灯按节目表聚光；合约灯把本幕唯一聚光改照到未兑现的签约席。
  let focus = scene.focus;
  let litSeat = null;
  if (light) {
    const contract = state.contract;
    if (!contract || contract.status !== 'open') throw new Error('当前没有生效的灯位合约。');
    const seat = seatContract(contract, light);
    if (!seat) throw new Error('该看台不在灯位合约中。');
    if (seat.fulfilled) throw new Error('这一席的合约已经兑现，不能再用合约灯。');
    focus = light;
    litSeat = seat;
  }

  const {bridge, details} = resolvePerformance(state, id, {boosted, focus});
  const crowd = Object.fromEntries(details.map(zone => [zone.id,
    {heat:zone.heat, total:state.crowd[zone.id].total + zone.points}]));

  // 签约席只有在后半场真的拿到这幕唯一聚光、且实得超过凭据时才算兑现。
  let contract = state.contract;
  let fulfilled = false;
  if (litSeat) {
    const zone = details.find(item => item.id === litSeat.id);
    fulfilled = zone.points > litSeat.evidence.points;
    // 只要还有能让两份约都兑现的照法，就别把尚能两全的灯用成只能兑一份。
    if (!keepsBothViable(state.contract, state, fulfilled ? 1 : 0)) {
      const options = inspectLights(state, id, boosted).contractLights;
      if (options.some(option => option.preservesBoth)) {
        throw new Error('仍有能让两份合约都兑现的照法，请改用可两全的合约灯或普通灯。');
      }
    }
    if (fulfilled) {
      contract = {...state.contract, seats:state.contract.seats.map(item =>
        item.id === litSeat.id ? {...item, fulfilled:true} : item)};
    }
  }

  return {...state, ...draw(state.hand.filter(card => card !== id), state.deck),
    scene:state.scene + 1, stamina, crowd, previous:act.style, usedEncore:state.usedEncore || boosted, contract,
    history:[...state.history, {id, boosted, stamina, bridge, details, light:light || null, fulfilled}]};
}
