import {acts} from '../act/catalog.mjs';
import {program} from './program.mjs';
import {sections} from './sections.mjs';
import {transition} from './transition.mjs';
import {reaction} from './reaction.mjs';

export const requestHeatThreshold = 4;
export const requestBonus = 3;

function premierePoints(history, id, zoneId) {
  const entry = history.find(item => item.id === id);
  return entry.details.find(detail => detail.id === zoneId).points;
}

export function candidateActs(state, zone) {
  const scene = program[state.scene];
  const performed = new Set(state.history.filter(entry => entry.id !== null).map(entry => entry.id));
  return acts
    .filter(act => performed.has(act.id) && act.cost <= state.stamina)
    .map(act => {
      const bridge = transition(state.previous, act.style);
      const expected = reaction(zone, state.crowd[zone.id], act, scene, bridge, 0).points;
      return {act, bridge, expected, premiere: premierePoints(state.history, act.id, zone.id)};
    })
    .filter(candidate => candidate.expected > candidate.premiere);
}

function matchSlips(graph) {
  const actOwner = new Map();
  const zoneAct = new Map();
  const augment = (zone, tried) => {
    for (const act of graph.get(zone)) {
      if (tried.has(act)) continue;
      tried.add(act);
      if (!actOwner.has(act) || augment(actOwner.get(act), tried)) {
        actOwner.set(act, zone);
        zoneAct.set(zone, act);
        return true;
      }
    }
    return false;
  };
  for (const zone of graph.keys()) augment(zone, new Set());
  return zoneAct;
}

export function requestSlips(state) {
  if (state.scene < 3 || state.usedEncore || !program[state.scene]) return [];
  const graph = new Map();
  const candidates = new Map();
  for (const zone of sections) {
    if (state.crowd[zone.id].heat < requestHeatThreshold) continue;
    const options = candidateActs(state, zone);
    if (!options.length) continue;
    graph.set(zone.id, options.map(option => option.act.id));
    candidates.set(zone.id, options);
  }
  const matched = matchSlips(graph);
  return [...matched].map(([zone, actId]) => {
    const option = candidates.get(zone).find(item => item.act.id === actId);
    return {zone, actId, act: option.act, bridge: option.bridge,
      expected: option.expected, premiere: option.premiere};
  });
}
