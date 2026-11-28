import {record} from '../run/record.mjs';
import {replay} from '../run/replay.mjs';
export const key = 'encore-circuit.show.v1';
export function read() {
  try { return localStorage.getItem(key); }
  catch { return null; }
}
export function save(state) {
  try { localStorage.setItem(key, JSON.stringify(record(state))); return true; }
  catch { return false; }
}
export function load() {
  try { return replay(JSON.parse(read())); }
  catch { return null; }
}
