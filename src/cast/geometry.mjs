/** 屏幕像素中的画布适配：舞台世界坐标等比缩放并居中，缩放不会让布景与影区错位。 */
export function fitWorld(width, height, world = {width:1600, height:900}) {
  const scale = Math.min(width / world.width, height / world.height);
  return {
    scale,
    x:(width - world.width * scale) / 2,
    y:(height - world.height * scale) / 2,
    toScreen(point) {
      return {x:this.x + point.x * scale, y:this.y + point.y * scale};
    }
  };
}

function farPoint(lamp, point, factor = 40) {
  return [lamp.x + (point[0] - lamp.x) * factor, lamp.y + (point[1] - lamp.y) * factor];
}

/**
 * 点光源穿过矩形布景后投下的本影。返回多边形顶点（世界坐标），
 * 位于灯与布景之间的区域不在影内，布景后方及更远处才被遮暗。
 */
export function shadowPolygon(lamp, scenery) {
  if (!scenery?.present) return [];
  const left = scenery.x - scenery.w / 2;
  const right = scenery.x + scenery.w / 2;
  const top = scenery.y - scenery.h / 2;
  const bottom = scenery.y + scenery.h / 2;
  const corners = [[left, top], [right, top], [right, bottom], [left, bottom]];
  const base = Math.atan2(scenery.y - lamp.y, scenery.x - lamp.x);
  const angles = corners.map(corner => {
    const raw = Math.atan2(corner[1] - lamp.y, corner[0] - lamp.x) - base;
    return {corner, angle:Math.atan2(Math.sin(raw), Math.cos(raw))};
  });
  let min = angles[0];
  let max = angles[0];
  for (const item of angles) {
    if (item.angle < min.angle) min = item;
    if (item.angle > max.angle) max = item;
  }
  return [min.corner, max.corner, farPoint(lamp, max.corner), farPoint(lamp, min.corner)];
}

export function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
    const [xi, yi] = polygon[index];
    const [xj, yj] = polygon[previous];
    if ((yi > point.y) !== (yj > point.y) && point.x < (xj - xi) * (point.y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
