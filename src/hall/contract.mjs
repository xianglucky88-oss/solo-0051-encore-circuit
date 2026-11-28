import {program} from './program.mjs';
import {resolvePerformance} from './performance.mjs';

export const contractOpenScene = 3; // 第四幕（索引 3）开始时开约
const contractBonus = 6;

// 前三幕的一次实演中，本席没受聚光且实得至少七分，才具备交证资格。
export function evidenceCandidates(state, seatId) {
  return state.history.slice(0, contractOpenScene).flatMap((entry, scene) => {
    if (entry.id === null) return []; // 休整不是实演
    const zone = entry.details.find(item => item.id === seatId);
    if (!zone || zone.focus > 0 || zone.points < 7) return [];
    return [{scene, points:zone.points}];
  });
}

// 两席各拿凭据，且同一幕只能给一席交证：必须能选出互不撞幕的组合。
export function findEvidencePair(state, seatIds, picked) {
  if (seatIds.length !== 2) return null;
  const lists = seatIds.map(seat => {
    const choice = picked?.[seat];
    if (choice === undefined) return evidenceCandidates(state, seat);
    const match = evidenceCandidates(state, seat).find(item => item.scene === choice.scene && item.points === choice.points);
    return match ? [match] : [];
  });
  for (const first of lists[0]) {
    const second = lists[1].find(item => item.scene !== first.scene);
    if (second) return {[seatIds[0]]:first, [seatIds[1]]:second};
  }
  return null;
}

export function seatContract(contract, seatId) {
  return contract?.seats?.find(seat => seat.id === seatId) || null;
}

export function unfulfilledSeats(contract) {
  if (!contract || contract.status !== 'open') return [];
  return contract.seats.filter(seat => !seat.fulfilled);
}

// 本幕照完后，剩余幕数是否仍够让所有未兑现席各占一幕聚光。
export function keepsBothViable(contract, state, fulfilledNow) {
  const remaining = program.length - (state.scene + 1);
  const pending = unfulfilledSeats(contract).length - fulfilledNow;
  return pending <= remaining;
}

// 评估当前选曲下每个灯位达不达得到眼前的承诺，并区分能否两全。
export function inspectLights(state, id, boosted) {
  const contract = state.contract;
  const normalFocus = program[state.scene].focus;
  const normal = resolvePerformance(state, id, {boosted, focus:normalFocus});
  const report = {
    normal:{focus:normalFocus, details:normal.details, fulfill:null, preservesBoth:true},
    contractLights:[]
  };
  for (const seat of unfulfilledSeats(contract)) {
    const trial = resolvePerformance(state, id, {boosted, focus:seat.id});
    const zone = trial.details.find(item => item.id === seat.id);
    const fulfilled = zone.points > seat.evidence.points;
    report.contractLights.push({
      seat:seat.id,
      focus:seat.id,
      details:trial.details,
      points:zone.points,
      threshold:seat.evidence.points,
      fulfilled,
      preservesBoth:keepsBothViable(contract, state, fulfilled ? 1 : 0)
    });
  }
  report.hasBothWays = report.contractLights.some(option => option.preservesBoth);
  return report;
}

// 落幕奖励：两席确实都兑现才另加六分。
export function contractBonusPoints(contract) {
  if (!contract || contract.status !== 'open') return 0;
  return contract.seats.every(seat => seat.fulfilled) ? contractBonus : 0;
}

// 落空的承诺要交代。
export function brokenPromises(contract) {
  if (!contract || contract.status !== 'open') return [];
  return contract.seats.filter(seat => !seat.fulfilled)
    .map(seat => ({seat:seat.id, evidence:seat.evidence}));
}
