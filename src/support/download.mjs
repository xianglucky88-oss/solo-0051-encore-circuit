import {record} from '../run/record.mjs';
export function download(state) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(record(state), null, 2)], {type:'application/json'}));
  link.download = `encore-${state.seed}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}
