import {start} from './start.mjs';
import {step} from './step.mjs';
import {program} from '../hall/program.mjs';
import {sections} from '../hall/sections.mjs';
import {styles} from '../act/catalog.mjs';
import {parsePartialRecord, commandLabel, handLabel} from './partial.mjs';

const zoneNames = Object.fromEntries(sections.map(zone => [zone.id, zone.name]));

function candidateCommands(state, entry) {
  if (entry.rest && !entry.unknown) return [{id: null, boosted: false}];
  const options = [];
  if (entry.id) {
    if (!state.hand.includes(entry.id)) return {unheld: entry.id};
    if (entry.boosted === true) options.push({id: entry.id, boosted: true});
    else if (entry.boosted === false) options.push({id: entry.id, boosted: false});
    else options.push({id: entry.id, boosted: false}, {id: entry.id, boosted: true});
    return options;
  }
  for (const id of state.hand) {
    if (entry.boosted === true) options.push({id, boosted: true});
    else if (entry.boosted === false) options.push({id, boosted: false});
    else options.push({id, boosted: false}, {id, boosted: true});
  }
  if (entry.boosted !== true) options.push({id: null, boosted: false});
  return options;
}

function observationMismatch(state, observation) {
  const mismatch = [];
  if (!observation) return mismatch;
  if (observation.stamina !== undefined && state.stamina !== observation.stamina) {
    mismatch.push(`体力应为 ${observation.stamina}，实际为 ${state.stamina}`);
  }
  if (observation.zones) {
    for (const zone of sections) {
      const expected = observation.zones[zone.id];
      if (!expected) continue;
      const actual = state.crowd[zone.id];
      if (expected.heat !== undefined && actual.heat !== expected.heat) {
        mismatch.push(`${zoneNames[zone.id]}热度应为 ${expected.heat}，实际为 ${actual.heat}`);
      }
      if (expected.total !== undefined && actual.total !== expected.total) {
        mismatch.push(`${zoneNames[zone.id]}累计分应为 ${expected.total}，实际为 ${actual.total}`);
      }
    }
  }
  if (observation.hand) {
    for (let index = 0; index < observation.hand.length; index++) {
      const expected = observation.hand[index];
      if (expected === null) continue;
      const actual = state.hand[index];
      if (actual !== expected) {
        mismatch.push(`手牌第 ${index + 1} 位应为 ${commandLabel({id: expected, boosted: false})}，实际为 ${actual ? commandLabel({id: actual, boosted: false}) : '空'}`);
      }
    }
  }
  return mismatch;
}

function stateKey(state) {
  return JSON.stringify({
    scene: state.scene,
    hand: state.hand,
    deck: state.deck,
    stamina: state.stamina,
    previous: state.previous,
    usedEncore: state.usedEncore,
    crowd: state.crowd
  });
}

function sameState(state, other) {
  return stateKey(state) === stateKey(other);
}

function describeState(state) {
  return {
    scene: state.scene,
    stamina: state.stamina,
    hand: state.hand,
    deck: state.deck,
    previous: state.previous,
    usedEncore: state.usedEncore,
    crowd: state.crowd
  };
}

function stateDifferences(base, other) {
  const differences = [];
  if (base.stamina !== other.stamina) differences.push(`体力：${base.stamina} 对 ${other.stamina}`);
  if (base.previous !== other.previous) {
    differences.push(`上次曲风：${styles[base.previous] ?? '无'} 对 ${styles[other.previous] ?? '无'}`);
  }
  if (base.usedEncore !== other.usedEncore) {
    differences.push(`加演消耗：${base.usedEncore ? '已用' : '未用'} 对 ${other.usedEncore ? '已用' : '未用'}`);
  }
  if (JSON.stringify(base.hand) !== JSON.stringify(other.hand)) {
    differences.push(`有序手牌：${handLabel(base.hand)} 对 ${handLabel(other.hand)}`);
  }
  if (JSON.stringify(base.deck) !== JSON.stringify(other.deck)) {
    differences.push('待抽队列不同');
  }
  for (const zone of sections) {
    const left = base.crowd[zone.id];
    const right = other.crowd[zone.id];
    if (left.heat !== right.heat) {
      differences.push(`${zoneNames[zone.id]}热度：${left.heat} 对 ${right.heat}`);
    }
    if (left.total !== right.total) {
      differences.push(`${zoneNames[zone.id]}累计分：${left.total} 对 ${right.total}`);
    }
  }
  return differences;
}

function markerEntry(partial, observation) {
  if (partial.rest) return {unknown: true, id: null, boosted: false, observation: observation ?? null};
  return {unknown: true, id: partial.id ?? null, boosted: partial.boosted ?? null, observation: observation ?? null};
}

function buildResumeState(partialRecord, outcome) {
  const reference = outcome[0].state;
  const history = [];
  for (let index = 0; index < partialRecord.entries.length; index++) {
    const partial = partialRecord.entries[index];
    const commands = new Set(outcome.map(item => JSON.stringify(item.commands[index])));
    if (commands.size === 1 || (partial.rest && !partial.unknown)) {
      const command = JSON.parse([...commands][0]);
      const state = outcome.find(item => JSON.stringify(item.commands[index]) === JSON.stringify(command)).state;
      history.push({...state.history[index]});
    } else {
      history.push(markerEntry(partial, partial.observation));
    }
  }
  return {...reference, history, partial: true};
}

export function reconstruct(value) {
  const partialRecord = parsePartialRecord(value);
  let frontier = [{state: start(partialRecord.seed), commands: []}];
  const failureKey = (sceneIndex, command, message) => `${sceneIndex}|${JSON.stringify(command)}|${message}`;

  for (let sceneIndex = 0; sceneIndex < partialRecord.entries.length; sceneIndex++) {
    const entry = partialRecord.entries[sceneIndex];
    const nextFrontier = [];
    const seenKeys = new Set();
    const sceneFailures = new Map();

    for (const node of frontier) {
      const candidates = candidateCommands(node.state, entry);
      if (!Array.isArray(candidates)) {
        const command = {id: candidates.unheld, boosted: entry.boosted === true};
        const message = '这首曲目当前不在手牌中。';
        const key = failureKey(sceneIndex, command, message);
        if (!sceneFailures.has(key)) sceneFailures.set(key, {sceneIndex, command, message});
        continue;
      }
      for (const command of candidates) {
        let next;
        try {
          next = step(node.state, command);
        } catch (error) {
          const key = failureKey(sceneIndex, command, error.message);
          if (!sceneFailures.has(key)) sceneFailures.set(key, {sceneIndex, command, message: error.message});
          continue;
        }
        const mismatch = observationMismatch(next, entry.observation);
        if (mismatch.length) {
          const message = `与手抄观测冲突：${mismatch.join('；')}`;
          const key = failureKey(sceneIndex, command, message);
          if (!sceneFailures.has(key)) sceneFailures.set(key, {sceneIndex, command, message});
          continue;
        }
        const key = stateKey(next);
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        nextFrontier.push({state: next, commands: [...node.commands, command]});
      }
    }

    if (!nextFrontier.length) {
      const conflicts = [...sceneFailures.values()];
      return {
        status: 'conflict',
        seed: partialRecord.seed,
        sceneIndex,
        conflicts,
        sceneLabel: `第 ${sceneIndex + 1} 幕${program[sceneIndex] ? ` · ${program[sceneIndex].name}` : ''}`
      };
    }
    frontier = nextFrontier;
  }

  const outcome = frontier;
  const perScene = partialRecord.entries.map((entry, index) => {
    const commands = new Set(outcome.map(item => JSON.stringify(item.commands[index])));
    const options = [...commands].map(command => JSON.parse(command));
    return {
      sceneIndex: index,
      determined: options.length === 1,
      command: options.length === 1 ? options[0] : null,
      options
    };
  });

  const reference = outcome[0].state;
  const divergent = outcome.slice(1).filter(item => !sameState(reference, item.state));
  if (divergent.length) {
    const differences = stateDifferences(describeState(reference), describeState(divergent[0].state));
    return {
      status: 'diverged',
      seed: partialRecord.seed,
      perScene,
      outcome,
      reference,
      differences,
      variants: outcome.length
    };
  }

  const state = buildResumeState(partialRecord, outcome);
  return {
    status: 'ready',
    seed: partialRecord.seed,
    perScene,
    outcome,
    state,
    variants: outcome.length
  };
}
