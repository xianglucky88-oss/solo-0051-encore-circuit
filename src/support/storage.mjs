import {record} from '../run/record.mjs';
import {replay} from '../run/replay.mjs';
const key = 'encore-circuit.show.v2';
const legacyKey = 'encore-circuit.show.v1';
export function save(state) {
  try { localStorage.setItem(key, JSON.stringify(record(state))); return true; }
  catch { return false; }
}
export function load() {
  try {
    const raw = localStorage.getItem(key) || localStorage.getItem(legacyKey);
    return raw ? replay(JSON.parse(raw)) : null;
  }
  catch { return null; }
}
