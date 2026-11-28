import assert from 'node:assert/strict';
import {start} from '/workspace/src/run/start.mjs';
import {step} from '/workspace/src/run/step.mjs';
import {preview} from '/workspace/src/run/preview.mjs';
import {record} from '/workspace/src/run/record.mjs';
import {replay} from '/workspace/src/run/replay.mjs';
import {score} from '/workspace/src/hall/score.mjs';
import {findAct} from '/workspace/src/act/find.mjs';
import {validateScenery, parseScenery, sceneryTemplate, targetMap, initialStage} from '/workspace/src/stage/layout.mjs';
import {solveStage, findPath, validatePlan} from '/workspace/src/stage/mapf.mjs';

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`✓ ${name}`);
}

const layout = validateScenery(sceneryTemplate);
const raw = JSON.parse(JSON.stringify(sceneryTemplate));

check('布景模板通过校验且初位不重叠', () => {
  assert.equal(layout.props.length, 2);
  assert.equal(new Set(layout.props.map(p => p.start)).size, 2);
  assert.deepEqual(layout.obstacles, ['0,0']);
  assert.equal(layout.beats, 8);
});

check('布景文件拒绝各类非法结构', () => {
  assert.throws(() => validateScenery({...raw, version: 2}), /版本/);
  assert.throws(() => validateScenery({...raw, beats: 0}), /拍数/);
  assert.throws(() => validateScenery({...raw, width: 1}), /宽高/);
  assert.throws(() => validateScenery({...raw, obstacles: [[9, 9]]}), /舞台外/);
  assert.throws(() => validateScenery({...raw, props: raw.props.map((p, i) => i === 0 ? {...p, start: [0, 0]} : p)}), /障碍/);
  const dup = {...raw, props: raw.props.map(p => ({...p, targets: {...p.targets, beat: [4, 3]}}))};
  assert.throws(() => validateScenery(dup), /共用一格/);
  assert.throws(() => parseScenery('{not json'), SyntaxError);
});

check('单道具 BFS 遵守障碍且支持原地等候', () => {
  const path = findPath(layout, '1,0', '3,0', 8, {vertex: new Map(), edge: []});
  assert.ok(path);
  assert.equal(path.length, 9);
  assert.equal(path[0], '1,0');
  assert.equal(path[8], '3,0');
  for (let t = 1; t < path.length; t++) {
    assert.ok(path[t] === path[t - 1] || Math.abs(parseInt(path[t]) - parseInt(path[t - 1])) + Math.abs(parseInt(path[t].split(',')[1]) - parseInt(path[t - 1].split(',')[1])) === 1);
  }
  assert.equal(findPath(layout, '1,0', '3,0', 1, {vertex: new Map(), edge: []}), null);
});

check('CBS 为两件道具求出无冲突的限时换景方案（含让行）', () => {
  const stage = initialStage(layout);
  const goals = targetMap(layout, 'beat');
  const result = solveStage(layout, stage, goals);
  assert.equal(result.ok, true);
  validatePlan(layout, stage, goals, layout.beats, result.paths);
  const ids = Object.keys(result.paths);
  for (let t = 1; t <= layout.beats; t++) {
    const cells = ids.map(id => result.paths[id][t]);
    assert.equal(new Set(cells).size, cells.length, `第 ${t} 拍同格`);
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = result.paths[ids[i]];
        const b = result.paths[ids[j]];
        assert.ok(!(a[t - 1] === b[t] && a[t] === b[t - 1]), `第 ${t} 拍对穿`);
      }
    }
  }
});

check('需要让行才能完成的正面相遇场景仍可解', () => {
  const narrow = validateScenery({
    version: 1, name: '会车让行', width: 3, height: 2, beats: 8, obstacles: [[0, 1]],
    props: [
      {id: 'a', name: '甲', start: [0, 0], targets: {beat: [2, 0], lyric: [2, 0], craft: [2, 0]}},
      {id: 'b', name: '乙', start: [2, 0], targets: {beat: [0, 0], lyric: [0, 0], craft: [0, 0]}}
    ]
  });
  const stage = initialStage(narrow);
  const goals = targetMap(narrow, 'beat');
  const result = solveStage(narrow, stage, goals);
  assert.equal(result.ok, true, result.reason);
  validatePlan(narrow, stage, goals, 8, result.paths);
  // 两件道具在某一拍至少有一件选择了原地等候，说明方案依赖让行而非直接对穿。
  const waits = result.paths.a.some((cell, t) => t > 0 && cell === result.paths.a[t - 1])
    || result.paths.b.some((cell, t) => t > 0 && cell === result.paths.b[t - 1]);
  assert.ok(waits, '让行方案应包含等候拍');
});

check('拍数不足时求解失败并给出阻塞原因', () => {
  const tight = validateScenery({...sceneryTemplate, beats: 1});
  const result = solveStage(tight, initialStage(tight), targetMap(tight, 'beat'));
  assert.equal(result.ok, false);
  assert.match(result.reason, /拍数|目标/);
});

check('走位校验拒绝同格、对穿、进障碍与跨格', () => {
  const stage = initialStage(layout);
  const goals = targetMap(layout, 'beat');
  const good = solveStage(layout, stage, goals);
  assert.doesNotThrow(() => validatePlan(layout, stage, goals, 8, good.paths));
  const swapped = {lamp: ['1,0', '3,2', ...good.paths.lamp.slice(2)], screen: ['3,2', '1,0', ...good.paths.screen.slice(2)]};
  assert.throws(() => validatePlan(layout, stage, goals, 8, swapped), /对向穿越|占一格|不符|跨格/);
});

check('布景场演出：到位才完成，舞台推进且照常计分补牌', () => {
  let s = start(181, layout);
  assert.ok(s.scenery);
  assert.deepEqual(s.stage, initialStage(layout));
  const id = s.hand[0];
  const before = {hand: [...s.hand], deck: [...s.deck], stamina: s.stamina, scene: s.scene, stage: {...s.stage}};
  const proposal = preview(s, {id, boosted: false});
  assert.ok(proposal.change, '预演包含换景走位');
  const next = step(s, {id, boosted: false});
  assert.deepEqual(preview(s, {id, boosted: false}).last, next.history[0]);
  assert.equal(next.scene, 1);
  assert.equal(next.hand.length, 4);
  assert.ok(!next.hand.includes(id));
  assert.equal(next.hand[3] !== undefined, true);
  const act = findAct(id);
  const expectedStage = Object.fromEntries(layout.props.map(p => [p.id, p.targets[act.style]]));
  assert.deepEqual(next.stage, expectedStage);
  assert.deepEqual(Object.keys(next.history[0].change.paths).sort(), ['lamp', 'screen']);
  assert.ok(score(next.crowd).points > 0);
  assert.deepEqual(s.stage, before.stage, '被拒绝/预览不改动原摆位');
  assert.equal(s.scene, 0);
});

check('阻塞时原子拒绝：手牌、体力、摆位全部保留', () => {
  const tight = validateScenery({...sceneryTemplate, beats: 1});
  let s = start(181, tight);
  const snapshot = JSON.parse(JSON.stringify({hand: s.hand, deck: s.deck, stamina: s.stamina, stage: s.stage, scene: s.scene, crowd: s.crowd}));
  const id = s.hand[0];
  assert.throws(() => step(s, {id, boosted: false}), /阻塞/);
  assert.deepEqual({hand: s.hand, deck: s.deck, stamina: s.stamina, stage: s.stage, scene: s.scene, crowd: s.crowd}, snapshot);
  const proposal = preview(s, {id, boosted: false});
  assert.ok(proposal.error);
  assert.match(proposal.error, /阻塞/);
});

check('休整不搬景，下一幕从实际停下的布景继续', () => {
  let s = start(181, layout);
  const playId = s.hand[0];
  s = step(s, {id: playId, boosted: false});
  const stopped = {...s.stage};
  const rested = step(s, {id: null, boosted: false});
  assert.deepEqual(rested.stage, stopped);
  assert.equal(rested.scene, 2);
  assert.equal(rested.stamina, Math.min(8, s.stamina + 2 + 1));
  assert.ok(!rested.history[1].change);
  const goals = targetMap(layout, findAct(rested.hand[0]).style);
  const result = solveStage(layout, rested.stage, goals);
  assert.equal(result.ok, true);
});

check('三种曲风目标位各自可完成整场六幕', () => {
  let s = start(181, layout);
  for (let i = 0; i < 6; i++) {
    const id = s.hand.find(card => findAct(card).cost <= s.stamina) ?? null;
    if (id === null) {
      s = step(s, {id: null, boosted: false});
    } else {
      const before = {...s.stage};
      s = step(s, {id, boosted: false});
      const act = findAct(id);
      const expected = Object.fromEntries(layout.props.map(p => [p.id, p.targets[act.style]]));
      assert.deepEqual(s.stage, expected);
      assert.ok(before);
    }
  }
  assert.equal(s.scene, 6);
});

check('战报内嵌布景与走位，脱机可逐幕还原且结果一致', () => {
  let s = start(181, layout);
  for (let i = 0; i < 6; i++) {
    const id = s.hand.find(card => findAct(card).cost <= s.stamina) ?? null;
    s = step(s, {id, boosted: false});
  }
  const rep = record(s);
  assert.ok(rep.scenery, '战报内嵌布景');
  assert.ok(rep.commands.some(c => c.plan), '战报内嵌每幕走位');
  const restored = replay(rep);
  assert.deepEqual(restored, s);
  const withoutScenery = {...rep, scenery: undefined};
  delete withoutScenery.scenery;
  assert.throws(() => replay(withoutScenery), /缺少对应布景/);
});

check('普通场战报保持原版本形态且行为不变', () => {
  let s = start(181);
  for (let i = 0; i < 6; i++) {
    s = step(s, {id: s.hand.find(card => findAct(card).cost <= s.stamina) ?? null, boosted: false});
  }
  const rep = record(s);
  assert.equal(rep.version, 1);
  assert.equal('scenery' in rep, false);
  assert.ok(rep.commands.every(c => !('plan' in c)));
  assert.deepEqual(replay(rep), s);
  assert.throws(() => replay({...rep, version: 2}), /版本/);
});

check('落幕后动作与休整加演仍被拒绝', () => {
  let s = start(181, layout);
  for (let i = 0; i < 6; i++) s = step(s, {id: s.hand[0] ?? null, boosted: false});
  assert.throws(() => step(s, {id: null, boosted: false}), /落幕/);
  const fresh = start(181, layout);
  assert.throws(() => step(fresh, {id: null, boosted: true}), /休整/);
});

check('篡改走位的战报在复盘时被拒绝', () => {
  let s = start(181, layout);
  s = step(s, {id: s.hand[0], boosted: false});
  const rep = record(s);
  const cmd = rep.commands[0];
  const propId = Object.keys(cmd.plan)[0];
  cmd.plan[propId][1] = '0,0';
  assert.throws(() => replay(rep), /障碍|占一格|对向|跨格|不符/);
});

console.log(`\n全部 ${passed} 项检查通过。`);
