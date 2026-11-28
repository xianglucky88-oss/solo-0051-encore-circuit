import {sections} from '../hall/sections.mjs';
import {findEvidencePair, evidenceCandidates} from '../hall/contract.mjs';
import {contractOpenScene} from '../hall/contract.mjs';

// 开场前可以跟两席签灯位合约。
export function signContract(state, seats) {
  if (state.scene !== 0 || state.history.length !== 0) throw new Error('灯位合约只能在开场前签订。');
  if (state.contract) throw new Error('本场已经签过灯位合约。');
  if (!Array.isArray(seats) || new Set(seats).size !== 2 || seats.length !== 2) {
    throw new Error('请选择两个不同的看台签订灯位合约。');
  }
  const known = sections.map(zone => zone.id);
  if (seats.some(id => !known.includes(id))) throw new Error('合约看台不在场。');
  return {...state, contract:{status:'signed', seats:seats.map(id => ({id, evidence:null, fulfilled:false}))}};
}

// 进入第四幕时能用不同幕给双方交证才开约，亮出各席确认的凭据，之后不再换证。
export function confirmEvidence(state, picked) {
  if (state.scene !== contractOpenScene) throw new Error('凭据在进入第四幕时确认。');
  const contract = state.contract;
  if (!contract || contract.status !== 'signed') throw new Error('没有待开约的灯位合约。');
  const seatIds = contract.seats.map(seat => seat.id);
  // 玩家明确放弃（picked 为 null）时不再自动挑证，直接作废。
  const pair = picked === null ? null : findEvidencePair(state, seatIds, picked);
  if (!pair) {
    return {...state, contract:{...contract, status:'void', seats:contract.seats.map(seat => ({...seat, evidence:null}))}};
  }
  return {...state, contract:{status:'open', seats:contract.seats.map(seat => ({
    ...seat, evidence:pair[seat.id], fulfilled:false
  }))}};
}

// 第四幕入口的可选凭据，供界面展示。
export function evidenceOptions(state) {
  const contract = state.contract;
  if (!contract || contract.status !== 'signed' || state.scene !== contractOpenScene) return null;
  return Object.fromEntries(contract.seats.map(seat => [seat.id, evidenceCandidates(state, seat.id)]));
}
