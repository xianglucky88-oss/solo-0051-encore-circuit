import {defaultStage, normalizeStage, sceneryBounds} from './layout.mjs';

const key = 'encore-circuit.cast.stage.v1';

export function loadScenery() {
  try { return normalizeStage(JSON.parse(localStorage.getItem(key)) ?? defaultStage()); }
  catch { return defaultStage(); }
}

export function saveScenery(stage) {
  try { localStorage.setItem(key, JSON.stringify(stage)); } catch { /* 舞台摆位不写入控台存档。 */ }
  return stage;
}

export function placeScenery(stage, present) {
  return saveScenery(normalizeStage({scenery:{...stage.scenery, present}}));
}

export function moveScenery(stage, point) {
  const x = Math.min(sceneryBounds.x[1], Math.max(sceneryBounds.x[0], point.x));
  const y = Math.min(sceneryBounds.y[1], Math.max(sceneryBounds.y[0], point.y));
  return saveScenery(normalizeStage({scenery:{...stage.scenery, present:true, x, y}}));
}

export function centerScenery(stage) {
  return saveScenery(normalizeStage({scenery:{...stage.scenery, x:800, y:390}}));
}
