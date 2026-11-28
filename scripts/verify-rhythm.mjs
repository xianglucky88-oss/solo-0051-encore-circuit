import assert from 'node:assert/strict';
import {start} from '../src/run/start.mjs';
import {step} from '../src/run/step.mjs';
import {record} from '../src/run/record.mjs';
import {replay} from '../src/run/replay.mjs';
import {judgeRhythm, applyRhythm, encoreOutlook, heatAfterHit,
  rhythmBeats, RHYTHM_DURATION} from '../src/hall/rhythm.mjs';
import {findAct} from '../src/act/find.mjs';
import {program} from '../src/hall/program.mjs';
import {sections} from '../src/hall/sections.mjs';
import {score} from '../src/hall/score.mjs';

// --- 1. 判定规则：±60ms 边界、每键每拍至多一次、重叠窗口 ---
assert.deepEqual(judgeRhythm([['ring', 39]]).hits.ring, null);          // 距拍点 61，窗口外
assert.equal(judgeRhythm([['ring', 40]]).hits.ring, 40);                // 恰为边界 60，命中
assert.equal(judgeRhythm([['ring', 100]]).hits.ring, 100);
assert.equal(judgeRhythm([['loft', 120], ['loft', 240]]).hits.loft, 120); // 窗口内最近者胜
// 一次按键至多认一次：先到的 180 已认给高台，不会再占池座
const overlap = judgeRhythm([['loft', 180], ['floor', 240], ['floor', 300]]);
assert.equal(overlap.hits.loft, 180);
assert.equal(overlap.hits.floor, 300);
assert.equal(overlap.verdict.filter(v => v.hit).length, 2);
// 不争用的有效键都要认：三区各中
const all = judgeRhythm([['ring', 100], ['loft', 180], ['floor', 300]]);
assert.deepEqual(all.hits, {ring:100, loft:180, floor:300});
// 同看台两笔等距：较早者胜
assert.equal(judgeRhythm([['ring', 90], ['ring', 110]]).hits.ring, 90);
// 时间越界拒绝
assert.throws(() => step(start(181), {mode:'live-press', press:['ring', 401]}));
assert.throws(() => step(start(181), {mode:'live-press', press:['ring', -1]}));
console.log('1. 判定规则 OK');

// --- 2. 命中得分与热度：+8 纳入累计，按原退热/升温 ---
const fresh = start(181);
const {crowd:afterRhythm, rhythm} = applyRhythm(fresh.crowd, {ring:100, loft:null, floor:null});
assert.equal(afterRhythm.ring.total, 8);
assert.equal(afterRhythm.ring.heat, heatAfterHit(0));
assert.equal(afterRhythm.ring.heat, Math.min(12, Math.max(0, -2) + 4));
assert.equal(afterRhythm.loft.total, 0);
assert.equal(afterRhythm.loft.heat, 0); // 未命中仅退热，0-2 截断为 0
assert.deepEqual(rhythm.map(r => r.points), [0, 8, 0]); // sections 顺序 floor, ring, loft
console.log('2. 应援得分与热度 OK');

// --- 3. 开唱前景三态 ---
let s = start(181);
assert.equal(encoreOutlook(s), 'unavailable'); // 第一幕
for (let i = 0; i < 3; i++) s = step(s, {id:s.hand.find(id => findAct(id).cost <= s.stamina), boosted:false});
assert.ok(['guaranteed', 'performance', 'unavailable'].includes(encoreOutlook(s)));
console.log('3. 加演前景 OK ->', encoreOutlook(s));

// --- 4. 开唱即扣费锁曲，幕末才出牌补手回体走幕 ---
const id4 = s.hand.find(id => findAct(id).cost <= s.stamina);
const act = findAct(id4);
const before = {scene:s.scene, hand:[...s.hand], deckLen:s.deck.length, stamina:s.stamina};
let live = step(s, {mode:'live', id:id4});
assert.equal(live.stamina, before.stamina - act.cost);          // 立即扣费，不含回复
assert.deepEqual(live.hand, before.hand);                        // 牌还没出
assert.equal(live.deck.length, before.deckLen);                  // 还没补手
assert.equal(live.scene, before.scene);                          // 还没走幕
assert.ok(live.pending && live.pending.stage === 'tapping');
assert.throws(() => step(live, {id:live.hand[0], boosted:false}), /尚未结束/);
assert.throws(() => step(live, {id:null, boosted:false}), /尚未结束/);
assert.throws(() => step(live, {mode:'live', id:live.hand[0]}), /尚未结束/);
console.log('4. 扣费与锁定 OK');

// --- 5. 击拍 -> 亮结果 -> 选加演 -> 原曲结算，整幕一次性收尾 ---
for (const press of [['ring', 100], ['loft', 180], ['floor', 300]]) {
  live = step(live, {mode:'live-press', press});
}
const choice = step(live, {mode:'live-finish'});
assert.equal(choice.pending.stage, 'choice');
const totalOf = crowd => Object.values(crowd).reduce((sum, zone) => sum + zone.total, 0);
assert.equal(totalOf(choice.crowd), totalOf(live.crowd) + 24); // 三区命中各 8 分
const boosted = encoreOutlook(choice) !== 'unavailable';
const resolved = step(choice, {mode:'live-resolve', boosted});
assert.equal(resolved.pending, null);
assert.equal(resolved.scene, before.scene + 1);                    // 此时才走幕
assert.ok(!resolved.hand.includes(id4));                           // 此时才出牌
assert.equal(resolved.hand.length, 4);                             // 补满手牌
assert.equal(resolved.stamina, Math.min(8, live.stamina + program[live.scene].recovery));
assert.equal(resolved.previous, act.style);                        // 下一幕衔接这首曲
assert.equal(resolved.usedEncore, boosted);
const entry = resolved.history.at(-1);
assert.ok(entry.live && entry.live.pressed.length === 3);
assert.equal(entry.live.rhythm.reduce((sum, r) => sum + r.points, 0), 24);
console.log('5. 整幕收尾与衔接 OK，加演 =', boosted);

// --- 6. 击拍把原本不能加演的幕变成可选（第四幕起按应援后热度判）---
let g = start(181);
for (let i = 0; i < 3; i++) g = step(g, {id:g.hand.find(id => findAct(id).cost <= g.stamina), boosted:false});
const eligibleBefore = sections.filter(z => g.crowd[z.id].heat >= 4).length >= 2;
const gid = g.hand.find(id => findAct(id).cost <= g.stamina);
g = step(g, {mode:'live', id:gid});
for (const press of [['ring', 100], ['loft', 180], ['floor', 300]]) g = step(g, {mode:'live-press', press});
g = step(g, {mode:'live-finish'});
const eligibleAfter = sections.filter(z => g.crowd[z.id].heat >= 4).length >= 2;
if (!eligibleBefore) console.log('6. 应援前不满足，应援后满足 =', eligibleAfter);
assert.ok(eligibleAfter); // 全中后按规则必然有足够多的 4 点区
const withEncore = step(g, {mode:'live-resolve', boosted:true});
assert.equal(withEncore.usedEncore, true);
const plain = step(g, {mode:'live-resolve', boosted:false});
assert.equal(score(withEncore.crowd).points - score(plain.crowd).points, 12); // 加演 +3 × 3 区，保底无变化时
console.log('6. 击拍改变加演资格 OK');

// --- 7. 幕内进度存档与恢复：暂停回到最近保存的幕内进度，已支付只生效一次 ---
let p = start(181);
for (let i = 0; i < 2; i++) p = step(p, {id:p.hand.find(id => findAct(id).cost <= p.stamina), boosted:false});
const pid = p.hand[0];
p = step(p, {mode:'live', id:pid});
p = step(p, {mode:'live-press', press:['ring', 100]});
const snap = record(p);
assert.equal(snap.version, 2);
assert.ok(snap.pending && snap.pending.stage === 'tapping');
const restored = replay(snap);
assert.equal(restored.scene, p.scene);
assert.equal(restored.stamina, p.stamina);             // 扣费没有重复发生
assert.deepEqual(restored.pending.pressed, [['ring', 100]]);
assert.equal(restored.hand.includes(pid), true);       // 曲目仍锁定在手牌
// choice 阶段同样可恢复
let q = step(restored, {mode:'live-finish'});
const snap2 = record(q);
const restored2 = replay(snap2);
assert.equal(restored2.pending.stage, 'choice');
assert.deepEqual(restored2.crowd, q.crowd);            // 已兑现的应援只生效一次
const done = step(restored2, {mode:'live-resolve', boosted:false});
assert.equal(done.pending, null);
console.log('7. 暂停恢复与一次性生效 OK');

// --- 8. v2 战报从实演时间与决定复现两段结果 ---
let full = start(777);
for (let i = 0; i < 3; i++) full = step(full, {id:full.hand.find(id => findAct(id).cost <= full.stamina) ?? null, boosted:false});
const fid = full.hand.find(id => findAct(id).cost <= full.stamina);
full = step(full, {mode:'live', id:fid});
for (const press of [['ring', 95], ['loft', 185], ['floor', 350]]) full = step(full, {mode:'live-press', press});
full = step(full, {mode:'live-finish'});
full = step(full, {mode:'live-resolve', boosted:false});
for (let i = full.scene; i < program.length; i++) {
  full = step(full, {id:full.hand.find(id => findAct(id).cost <= full.stamina) ?? null, boosted:false});
}
const rep = replay(record(full));
assert.deepEqual(rep, full);
assert.equal(rep.history.at(-3).live.pressed[0][1], 95);
console.log('8. v2 战报复现 OK');

// --- 9. v1 旧战报按原规则走完全场 ---
const legacy = {version:1, seed:181, commands:[]};
let w = start(181);
for (let i = 0; i < 6; i++) {
  const pick = w.hand.find(id => findAct(id).cost <= w.stamina) ?? null;
  legacy.commands.push({id:pick, boosted:false});
  w = step(w, {id:pick, boosted:false});
}
assert.deepEqual(replay(legacy), w);
assert.throws(() => replay({...record(full), version:3}));
assert.throws(() => replay({version:2, seed:181, commands:'no'}));
console.log('9. v1 旧战报兼容 OK');

// --- 10. 普通演出与实演并存，且实演后仍可普通演出 ---
let m = start(181);
m = step(m, {mode:'live', id:m.hand[0]});
m = step(m, {mode:'live-finish'});
m = step(m, {mode:'live-resolve', boosted:false});
const normalNext = m.hand.find(id => findAct(id).cost <= m.stamina);
m = step(m, {id:normalNext, boosted:false});
assert.equal(m.history.length, 2);
assert.ok(!m.history[0].live === false && !m.history[1].live);
console.log('10. 普通演出与实演并存 OK');

console.log('\n全部新特性验证通过。');
