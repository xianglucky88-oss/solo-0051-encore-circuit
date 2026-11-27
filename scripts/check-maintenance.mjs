import assert from 'node:assert/strict';
import {start} from '../src/run/start.mjs';
import {step} from '../src/run/step.mjs';
import {schedule} from '../src/run/schedule.mjs';
import {preview} from '../src/run/preview.mjs';
import {record} from '../src/run/record.mjs';
import {replay} from '../src/run/replay.mjs';
import {score} from '../src/hall/score.mjs';
import {findAct} from '../src/act/find.mjs';
import {sections} from '../src/hall/sections.mjs';

const ids = sections.map(zone => zone.id);
const playable = state => state.hand.find(id => findAct(id).cost <= state.stamina);

// 1. 排表：每幕至少留一个开放席；开场后锁定
assert.throws(() => schedule(start(181), [ids, [], [], [], [], []]), /至少/);
{
  const s = start(181);
  const table = s.closures.map(() => []);
  table[0] = ['loft'];
  const t = schedule(s, table);
  assert.deepEqual(t.closures[0], ['loft']);
  const after = step(t, {id:playable(t), boosted:false});
  assert.throws(() => schedule(after, table), /锁定/);
}

// 2. 停开席：演出不改变累计分与热度；聚光落空；重开按原热度续算
{
  let s = start(181);
  const table = s.closures.map(() => []);
  table[0] = ['loft']; // 第一幕高台停开
  s = schedule(s, table);
  const before = structuredClone(s.crowd.loft);
  s = step(s, {id:playable(s), boosted:false});
  assert.deepEqual(s.crowd.loft, before, '停开席演出后分数与热度不变');
  const d0 = s.history[0].details.find(z => z.id === 'loft');
  assert.equal(d0.closed, true);
  assert.equal(d0.points, 0);
  // 第一幕聚光在 floor，无落空；改用聚光席停开验证落空
  let f = start(181);
  const tf = f.closures.map(() => []);
  tf[0] = ['floor']; // 第一幕聚光 floor
  f = schedule(f, tf);
  f = step(f, {id:playable(f), boosted:false});
  assert.equal(f.history[0].details.find(z => z.id === 'floor').wastedFocus, true);
  // 重开（第二幕 loft 开放）后热度接续原值
  const loftHeat = s.crowd.loft.heat;
  s = step(s, {id:playable(s), boosted:false});
  const reopen = s.history[1].details.find(z => z.id === 'loft');
  assert.equal(reopen.closed, false);
  // 冷却按重开前保留的热度计算
  const expectedCooling = Math.floor(loftHeat / 5);
  assert.equal(reopen.cooling, expectedCooling);
}

// 3. 停开席休整也不降温
{
  let s = start(181);
  const table = s.closures.map(() => []);
  table[0] = ['ring'];
  s = schedule(s, table);
  const before = structuredClone(s.crowd.ring);
  s = step(s, {id:null, boosted:false});
  assert.deepEqual(s.crowd.ring, before, '停开席休整不改变热度与分数');
  assert.equal(s.history[0].details.find(z => z.id === 'ring').closed, true);
}

// 4. 加演仍从第四幕起、每场一次；热度资格只看当幕开放席
{
  let s = start(181);
  // 第 4 幕（索引3）停开一个区
  const table = s.closures.map(() => []);
  table[3] = ['loft'];
  s = schedule(s, table);
  assert.throws(() => step(s, {id:playable(s), boosted:true}), /第四幕/);
  for (let i = 0; i < 3; i++) s = step(s, {id:playable(s), boosted:false});
  // 第四幕：loft 停开，资格只数 floor/ring
  const openHeats = ['floor', 'ring'].map(id => s.crowd[id].heat);
  const enough = openHeats.filter(h => h >= 4).length >= 2;
  if (enough) {
    const boosted = step(s, {id:playable(s), boosted:true});
    assert.equal(boosted.usedEncore, true);
    assert.throws(() => step(boosted, {id:playable(boosted), boosted:true}), /已经使用/);
  } else {
    assert.throws(() => step(s, {id:playable(s), boosted:true}), /开放看台/);
  }
}

// 5. 预览与实际同口径；战报分清实演零分与未参演
{
  let s = start(181);
  const table = s.closures.map(() => []);
  table[0] = ['loft'];
  s = schedule(s, table);
  const cmd = {id:playable(s), boosted:false};
  const proposal = preview(s, cmd);
  const next = step(s, cmd);
  assert.deepEqual(proposal.last, next.history.at(-1));
  assert.equal(proposal.result.points, score(next.crowd, next.history).points);
  const closedDetail = next.history[0].details.find(z => z.id === 'loft');
  const openDetail = next.history[0].details.find(z => !z.closed);
  assert.equal(closedDetail.closed, true);
  assert.equal(openDetail.closed, false);
}

// 6. 保底：有共同实演即结出；实演零分计入、停开与休整不计入样本
{
  let s = start(181);
  const table = s.closures.map(() => []);
  table[0] = ['loft']; // 首幕停开，后续全程开放 → 仍有共同实演
  s = schedule(s, table);
  for (let i = 0; i < 6; i++) s = step(s, {id:playable(s) ?? null, boosted:false});
  const tally = score(s.crowd, s.history);
  assert.ok(tally.commonScenes.length >= 1);
  assert.equal(tally.basis, 'common');
  assert.equal(tally.guarantee, Math.min(...tally.zones.map(z => z.earned)));
  // loft 第一幕不入算样本
  const loft = tally.zones.find(z => z.id === 'loft');
  assert.equal(loft.actedCount, 5);
  assert.deepEqual(loft.actedScenes, [1, 2, 3, 4, 5]);
  // 样本分与累计实得一致（停开/休整不产生分）
  for (const z of tally.zones) assert.equal(z.samplePoints, z.earned);
}

// 7. 无共同实演：各区都实演过 → 给依据型保底
{
  // 每幕停两个不同区，保证每幕只开一个区、且每区都至少开一次 → 无共同实演
  let s = start(181);
  const table = [
    ['ring', 'loft'], ['floor', 'loft'], ['floor', 'ring'],
    ['ring', 'loft'], ['floor', 'loft'], ['floor', 'ring']
  ];
  s = schedule(s, table);
  for (let i = 0; i < 6; i++) s = step(s, {id:playable(s), boosted:false});
  const tally = score(s.crowd, s.history);
  assert.deepEqual(tally.commonScenes, []);
  assert.ok(tally.zones.every(z => z.actedCount >= 1));
  assert.equal(tally.basis, 'mean-fallback');
  const minMean = Math.min(...tally.zones.map(z => z.mean));
  const minCount = Math.min(...tally.zones.map(z => z.actedCount));
  assert.equal(tally.guarantee, Math.round(minMean * minCount));
  assert.notEqual(tally.rank, null);
}

// 8. 有席从未实演 → 保底待定、只结实得、不发正式档位
{
  let s = start(181);
  const table = s.closures.map(() => ['loft']); // loft 全程停开
  s = schedule(s, table);
  for (let i = 0; i < 6; i++) s = step(s, {id:playable(s), boosted:false});
  const tally = score(s.crowd, s.history);
  assert.equal(tally.pending, true);
  assert.equal(tally.guarantee, null);
  assert.equal(tally.rank, null);
  assert.equal(tally.points, tally.total);
  assert.deepEqual(tally.zones.find(z => z.id === 'loft').actedScenes, []);
}

// 9. 续演/导回按原停开表重放；旧战报（无停开表）全程开放、沿用原算法
{
  let s = start(181);
  const table = s.closures.map(() => []);
  table[2] = ['floor'];
  table[4] = ['ring'];
  s = schedule(s, table);
  for (let i = 0; i < 6; i++) s = step(s, {id:playable(s) ?? null, boosted:false});
  const rep = replay(record(s));
  assert.deepEqual(rep, s);
  assert.deepEqual(rep.closures, table);
  // 旧版战报（version 1 且无 closures 字段）
  const legacy = {version:1, seed:181, commands:s.history.map(({id, boosted}) => ({id, boosted}))};
  const imported = replay(legacy);
  assert.ok(imported.closures.every(list => list.length === 0));
  const legacyTally = score(imported.crowd, imported.history);
  const baseline = legacy.commands.reduce((st, cmd) => step(st, cmd), start(181));
  const baseTally = score(baseline.crowd, baseline.history);
  assert.equal(legacyTally.points, baseTally.points);
  assert.equal(legacyTally.basis, 'common');
}

// 10. 非法停开表拒绝
assert.throws(() => schedule(start(181), [['nope'], [], [], [], [], []]), /无效/);
assert.throws(() => replay({version:1, seed:181, closures:[['floor'], [], [], [], []], commands:[]}), /六幕/);

console.log('临时检修十项验证全部通过');
