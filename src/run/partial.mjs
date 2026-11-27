import {readSeed} from '../act/seed.mjs';
import {acts} from '../act/catalog.mjs';
import {sections} from '../hall/sections.mjs';
import {maxStamina} from '../hall/fatigue.mjs';

const actIds = new Set(acts.map(act => act.id));
const zoneIds = new Set(sections.map(zone => zone.id));
const actName = Object.fromEntries(acts.map(act => [act.id, act.name]));

export function commandLabel(command) {
  if (command.id === null) return '幕间休整';
  return `${actName[command.id] ?? command.id}${command.boosted ? '（加演）' : ''}`;
}

function asObject(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${label}须为对象。`);
  return value;
}

function parseObservation(value, sceneLabel) {
  if (value === undefined || value === null) return null;
  const observation = {};
  const source = asObject(value, `${sceneLabel}观测`);
  if (source.stamina !== undefined) {
    if (!Number.isInteger(source.stamina) || source.stamina < 0 || source.stamina > maxStamina) {
      throw new Error(`${sceneLabel}观测：体力须为 0 至 ${maxStamina} 的整数。`);
    }
    observation.stamina = source.stamina;
  }
  if (source.zones !== undefined) {
    const zones = asObject(source.zones, `${sceneLabel}观测的各区热度`);
    observation.zones = {};
    for (const [id, zone] of Object.entries(zones)) {
      if (!zoneIds.has(id)) throw new Error(`${sceneLabel}观测：没有“${id}”看台。`);
      const zoneSource = asObject(zone, `${sceneLabel}观测的${id}看台`);
      const parsed = {};
      if (zoneSource.heat !== undefined) {
        if (!Number.isInteger(zoneSource.heat) || zoneSource.heat < 0 || zoneSource.heat > 12) {
          throw new Error(`${sceneLabel}观测：看台热度须为 0 至 12 的整数。`);
        }
        parsed.heat = zoneSource.heat;
      }
      if (zoneSource.total !== undefined) {
        if (!Number.isInteger(zoneSource.total) || zoneSource.total < 0) {
          throw new Error(`${sceneLabel}观测：累计分须为非负整数。`);
        }
        parsed.total = zoneSource.total;
      }
      observation.zones[id] = parsed;
    }
  }
  if (source.hand !== undefined) {
    if (!Array.isArray(source.hand) || source.hand.length < 1 || source.hand.length > 4) {
      throw new Error(`${sceneLabel}观测：有序手牌须为 1 至 4 位的数组，未知位用 null。`);
    }
    observation.hand = source.hand.map((id, index) => {
      if (id === null) return null;
      if (typeof id !== 'string' || !actIds.has(id)) {
        throw new Error(`${sceneLabel}观测：第 ${index + 1} 位手牌不是牌组中的曲目。`);
      }
      return id;
    });
  }
  return Object.keys(observation).length ? observation : null;
}

function parseEntry(value, index) {
  const sceneLabel = `第 ${index + 1} 幕`;
  const source = asObject(value, sceneLabel);
  const entry = {observation: parseObservation(source.observation, sceneLabel)};
  if (source.unknown === true) {
    if (source.rest === true) entry.rest = true;
    if (source.id !== undefined && source.id !== null) {
      if (typeof source.id !== 'string' || !actIds.has(source.id)) throw new Error(`${sceneLabel}：牌组中没有这首曲目。`);
      entry.id = source.id;
    }
    if (source.boosted !== undefined && source.boosted !== null) {
      if (typeof source.boosted !== 'boolean') throw new Error(`${sceneLabel}：加演标记须为布尔值。`);
      entry.boosted = source.boosted;
    }
    entry.unknown = true;
    return entry;
  }
  if (source.unknown !== undefined && source.unknown !== false) throw new Error(`${sceneLabel}：unknown 只能为 true 或 false。`);
  if (source.rest === true) {
    if (source.id !== undefined && source.id !== null) throw new Error(`${sceneLabel}：休整一幕不能同时记录曲目。`);
    if (source.boosted === true) throw new Error(`${sceneLabel}：幕间休整不能加演。`);
    entry.rest = true;
    return entry;
  }
  if (source.rest !== undefined && source.rest !== false) throw new Error(`${sceneLabel}：rest 只能为 true 或 false。`);
  if (source.id !== undefined && source.id !== null) {
    if (typeof source.id !== 'string' || !actIds.has(source.id)) throw new Error(`${sceneLabel}：牌组中没有这首曲目。`);
    entry.id = source.id;
  }
  if (source.boosted !== undefined && source.boosted !== null) {
    if (typeof source.boosted !== 'boolean') throw new Error(`${sceneLabel}：加演标记须为布尔值。`);
    entry.boosted = source.boosted;
  }
  return entry;
}

export function parsePartialRecord(value) {
  const source = asObject(value, '战报');
  if (source.version !== 2) throw new Error('部分战报版本须为 2。');
  const seed = readSeed(source.seed);
  if (!Array.isArray(source.entries) || source.entries.length < 1 || source.entries.length > 6) {
    throw new Error('部分战报须包含 1 至 6 幕记录。');
  }
  return {version: 2, seed, entries: source.entries.map((entry, index) => parseEntry(entry, index))};
}

function encodeEntry(entry) {
  if (entry.unknown) {
    const encoded = {unknown: true};
    if (entry.id === null && entry.boosted === false) encoded.rest = true;
    else if (entry.id) encoded.id = entry.id;
    if (typeof entry.boosted === 'boolean') encoded.boosted = entry.boosted;
    if (entry.observation) encoded.observation = entry.observation;
    return encoded;
  }
  if (entry.id === null) return {rest: true};
  return {id: entry.id, boosted: entry.boosted};
}

export function encodePartialRecord(state) {
  return {version: 2, seed: state.seed, entries: state.history.map(encodeEntry)};
}

export function handLabel(hand) {
  return hand.map(id => actName[id] ?? id).join('、');
}
