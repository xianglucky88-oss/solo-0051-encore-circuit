import {sections} from '../hall/sections.mjs';

/** 舞台使用固定世界坐标，窗口缩放只改变映射，不改变布景与影区的相对位置。 */
export const world = {width:1600, height:900};

export const zoneShapes = [
  {id:'loft', name:'高台', points:[[570,120],[1030,120],[1100,300],[500,300]], center:{x:800,y:210}, radiusX:300, radiusY:170},
  {id:'ring', name:'环廊', points:[[230,340],[1370,340],[1280,520],[320,520]], center:{x:800,y:430}, radiusX:360, radiusY:170},
  {id:'floor', name:'池座', points:[[150,560],[1450,560],[1560,850],[40,850]], center:{x:800,y:705}, radiusX:420, radiusY:200}
];

export const lamps = {
  floor:{x:560, y:60}, ring:{x:800, y:44}, loft:{x:1040, y:60}
};

export const sceneryBounds = {x:[260,1340], y:[220,620], width:260, height:150};

export function focusLamp(focus) {
  return {...(lamps[focus] ?? lamps.floor)};
}

export function focusAim(focus) {
  const zone = zoneShapes.find(item => item.id === focus) ?? zoneShapes[2];
  return {...zone.center};
}

export function defaultStage() {
  return {scenery:{present:false, x:800, y:390, w:sceneryBounds.width, h:sceneryBounds.height}};
}

function clamp(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

export function normalizeStage(stage) {
  const scenery = stage?.scenery ?? {};
  return {scenery:{
    present:Boolean(scenery.present),
    x:clamp(scenery.x, sceneryBounds.x[0], sceneryBounds.x[1], 800),
    y:clamp(scenery.y, sceneryBounds.y[0], sceneryBounds.y[1], 390),
    w:sceneryBounds.width,
    h:sceneryBounds.height
  }};
}

/** 与 hall 的分区顺序保持一致，便于亮度、得分与舞台位置对齐。 */
export const stageZones = zoneShapes.map(shape => ({
  ...shape,
  favorite:sections.find(zone => zone.id === shape.id)?.favorite
}));
