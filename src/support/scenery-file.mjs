import {sceneryTemplate} from '../stage/layout.mjs';
export function downloadSceneryTemplate() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(sceneryTemplate, null, 2)], {type: 'application/json'}));
  link.download = 'encore-scenery-template.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}
