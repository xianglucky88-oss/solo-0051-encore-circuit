import {fitWorld, shadowPolygon} from './geometry.mjs';
import {focusAim, focusLamp, stageZones, world} from './layout.mjs';
import {sections} from '../hall/sections.mjs';

const palette = {floor:[255,171,92], ring:[216,151,255], loft:[116,222,205]};
const zoneNames = Object.fromEntries(sections.map(({id, name}) => [id, name]));

function paintZone(context, zone, heat) {
  const [r, g, b] = palette[zone.id];
  const strength = 0.08 + 0.5 * (Math.max(0, Math.min(12, heat)) / 12);
  context.beginPath();
  zone.points.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
  context.closePath();
  context.fillStyle = `rgba(${r},${g},${b},${strength.toFixed(3)})`;
  context.fill();
  context.strokeStyle = `rgba(${r},${g},${b},${(0.28 + strength * 0.6).toFixed(3)})`;
  context.lineWidth = 3;
  context.stroke();
  context.save();
  context.shadowColor = `rgba(${r},${g},${b},0.75)`;
  context.shadowBlur = 30 + 60 * strength;
  context.stroke();
  context.restore();
}

function paintSpot(context, focus) {
  const lamp = focusLamp(focus);
  const aim = focusAim(focus);
  const zone = stageZones.find(item => item.id === focus) ?? stageZones[2];
  const left = zone.points[0];
  const right = zone.points[1];
  const glow = context.createRadialGradient(aim.x, aim.y, 20, aim.x, aim.y, 430);
  glow.addColorStop(0, 'rgba(255,238,178,0.34)');
  glow.addColorStop(0.55, 'rgba(255,224,150,0.12)');
  glow.addColorStop(1, 'rgba(255,220,140,0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(aim.x, aim.y, 430, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.moveTo(lamp.x, lamp.y);
  context.lineTo(left[0], left[1]);
  context.lineTo(right[0], right[1]);
  context.closePath();
  const beam = context.createLinearGradient(lamp.x, lamp.y, aim.x, aim.y);
  beam.addColorStop(0, 'rgba(255,240,190,0.20)');
  beam.addColorStop(1, 'rgba(255,232,160,0.04)');
  context.fillStyle = beam;
  context.fill();
  context.beginPath();
  context.arc(lamp.x, lamp.y, 16, 0, Math.PI * 2);
  context.fillStyle = '#fff2b8';
  context.shadowColor = '#ffe28a';
  context.shadowBlur = 50;
  context.fill();
  context.shadowBlur = 0;
}

function paintLabels(context, frame) {
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  for (const zone of stageZones) {
    const heat = frame?.crowd?.[zone.id]?.heat ?? 0;
    context.fillStyle = 'rgba(251,241,218,0.92)';
    context.font = '600 38px Georgia, serif';
    context.fillText(zone.name, zone.center.x, zone.center.y - 26);
    context.fillStyle = 'rgba(251,241,218,0.66)';
    context.font = '28px system-ui, sans-serif';
    context.fillText(`热度 ${Math.round(heat * 10) / 10}`, zone.center.x, zone.center.y + 26);
  }
  if (frame?.focus) {
    context.fillStyle = 'rgba(255,226,138,0.82)';
    context.font = '26px system-ui, sans-serif';
    context.fillText(`聚光 · ${zoneNames[frame.focus] ?? ''}`, world.width / 2, 42);
  }
}

function paintScenery(context, scenery) {
  if (!scenery?.present) return;
  const x = scenery.x - scenery.w / 2;
  const y = scenery.y - scenery.h / 2;
  context.fillStyle = '#0d0912';
  context.strokeStyle = 'rgba(120,102,134,0.85)';
  context.lineWidth = 5;
  context.fillRect(x, y, scenery.w, scenery.h);
  context.strokeRect(x, y, scenery.w, scenery.h);
  context.fillStyle = 'rgba(217,197,225,0.22)';
  context.font = '22px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('不透光布景', scenery.x, scenery.y);
}

/**
 * 舞台整幅都在世界坐标里绘制，再统一映射到画布。窗口尺寸只改变比例与留白，
 * 布景、灯光与影区因此始终对应同一处实际位置。
 */
export function drawStage(canvas, frame, stage) {
  const bounds = canvas.getBoundingClientRect();
  const dpr = globalThis.devicePixelRatio || 1;
  const width = Math.max(1, Math.round(bounds.width * dpr));
  const height = Math.max(1, Math.round(bounds.height * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const context = canvas.getContext('2d');
  if (!context) return;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, width, height);
  const fit = fitWorld(bounds.width, bounds.height, world);
  context.setTransform(dpr * fit.scale, 0, 0, dpr * fit.scale, dpr * fit.x, dpr * fit.y);

  const backdrop = context.createLinearGradient(0, 0, 0, world.height);
  backdrop.addColorStop(0, '#2b1f3b');
  backdrop.addColorStop(0.55, '#1c1428');
  backdrop.addColorStop(1, '#120d19');
  context.fillStyle = backdrop;
  context.fillRect(0, 0, world.width, world.height);

  for (const zone of stageZones.slice().reverse()) paintZone(context, zone, frame?.crowd?.[zone.id]?.heat ?? 0);
  const focus = frame?.focus ?? 'floor';
  paintSpot(context, focus);
  const shadow = shadowPolygon(focusLamp(focus), stage?.scenery);
  if (shadow.length) {
    context.beginPath();
    shadow.forEach(([x, y], index) => index ? context.lineTo(x, y) : context.moveTo(x, y));
    context.closePath();
    context.fillStyle = 'rgba(5,3,9,0.64)';
    context.fill();
  }
  paintScenery(context, stage?.scenery);
  paintLabels(context, frame);
}

/** 把画布上的指针位置换回世界坐标，用于拖动布景。 */
export function canvasToWorld(canvas, clientX, clientY) {
  const bounds = canvas.getBoundingClientRect();
  const fit = fitWorld(bounds.width, bounds.height, world);
  return {x:(clientX - bounds.left - fit.x) / fit.scale, y:(clientY - bounds.top - fit.y) / fit.scale};
}
