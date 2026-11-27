import assert from 'node:assert/strict';
import {start} from '../src/run/start.mjs';
import {step} from '../src/run/step.mjs';
import {preview} from '../src/run/preview.mjs';
import {record} from '../src/run/record.mjs';
import {replay} from '../src/run/replay.mjs';
import {score} from '../src/hall/score.mjs';
import {findAct} from '../src/act/find.mjs';
import {shuffle} from '../src/act/shuffle.mjs';
import {openingHand} from '../src/act/hand.mjs';

// 1. 两首须同时在开场手牌里；不同曲目；体力够合计开销才可确认
const seed = 181;
const opening = openingHand(seed);
assert.deepEqual(opening, shuffle(seed).slice(0, 4));
const [frame, moon] = ['frame', 'moon'];
assert.ok(opening.includes(frame) && opening.includes(moon));
assert.notEqual(findAct(frame).id, findAct(moon).id);
let game = start(seed);
const cost = findAct(frame).cost + findAct(moon).cost;
assert.ok(game.stamina >= cost);

// 2. 上台后两张一起离手，按原牌库顺序补手；只走一幕、领一次恢复
const before = start(seed);
const after = step(before, {ids:[frame, moon], boosted:false});
assert.equal(after.scene, before.scene + 1);
assert.ok(!after.hand.includes(frame) && !after.hand.includes(moon));
const expectedHand = before.hand.filter(id => ![frame, moon].includes(id)).concat(before.deck.slice(0, 2));
assert.deepEqual(after.hand, expectedHand);
assert.deepEqual(after.deck, before.deck.slice(2));
assert.equal(after.stamina, Math.min(8, before.stamina - cost + 1)); // 入场 recovery=1，只恢复一次
assert.equal(after.history.length, 1);
assert.deepEqual(after.history[0].ids, [frame, moon]);

// 3. 三区各结一次反应，两种曲风都得影响结果
const entry = after.history[0];
assert.equal(entry.details.length, 3);
for (const zone of entry.details) {
  assert.ok('taste' in zone && 'focus' in zone && 'cooling' in zone);
}
// craft 与 lyric 同时在场：高台(craft偏好)与环廊(lyric偏好)都应拿到曲风分
assert.equal(entry.details.find(z => z.id === 'loft').taste, 3);
assert.equal(entry.details.find(z => z.id === 'ring').taste, 3);
// 池座偏好 beat，两首均非 beat，曲风分为 0 但仍吃到两首合计基础分
const floor = entry.details.find(z => z.id === 'floor');
assert.equal(floor.taste, 0);
const powerSum = findAct(frame).power + findAct(moon).power;
assert.ok(floor.points >= powerSum - floor.cooling);

// 4. 第一首接上一幕，收尾曲风留给下一幕
assert.equal(entry.bridge, 0); // 开场 previous=null
assert.equal(after.previous, findAct(moon).style); // 收尾 lyric

// 5. 对调后入场换幕分相同（均为 0），但至少有一组节目让看台分数因顺序而变
const swapped = step(start(seed), {ids:[moon, frame], boosted:false});
assert.equal(swapped.history[0].bridge, entry.bridge);
// 接第二幕同一首单曲，收尾曲风不同导致桥分与总分变化
const followId = after.hand[0];
const followA = step(after, {id:followId, boosted:false});
const followB = step(swapped, {id:followId, boosted:false});
assert.notEqual(followA.history[1].bridge, followB.history[1].bridge);
assert.notEqual(score(followA.crowd).points, score(followB.crowd).points);
// 双人节目本身（同一幕内）与顺序无关
assert.deepEqual(entry.details, swapped.history[0].details);
assert.equal(score(after.crowd).points, score(swapped.crowd).points);

// 6. 确认前预览与兑现完全对得上
const proposal = preview(start(seed), {ids:[frame, moon], boosted:false});
assert.deepEqual(proposal.last, entry);
assert.equal(proposal.result.points, score(after.crowd).points);

// 7. 试排或整幕被拒时手牌、体力和加演机会都留在原处
const intact = start(seed);
const reject = (command, matcher) => {
  assert.throws(() => step(intact, command), matcher);
  assert.deepEqual(intact.hand, start(seed).hand);
  assert.equal(intact.stamina, 6);
  assert.equal(intact.usedEncore, false);
  assert.equal(intact.history.length, 0);
  assert.equal(preview(intact, command).error !== undefined, true);
};
reject({ids:[frame, 'storm'], boosted:false}, /开场手牌/);       // 第二首不在开场手牌
reject({ids:[frame, frame], boosted:false}, /两首不同/);          // 同一曲目
reject({ids:['storm', 'brass'], boosted:false}, /开场手牌/);      // 都不在开场手牌
// 体力不足：构造高消耗双人节目（storm 4 + brass 3 = 7 先可行，再用休整压低后验证）
const costly = start(seed);
// 直接验证 fatigue 口径：合计开销大于体力即拒
const poor = {...start(seed), stamina:1};
assert.throws(() => step(poor, {ids:[frame, moon], boosted:false}), /体力/);
assert.equal(poor.stamina, 1);
assert.deepEqual(poor.hand, start(seed).hand);
// 加演提前使用拒绝且不消耗机会
reject({ids:[frame, moon], boosted:true}, /第四幕/);

// 8. 加演仍从第四幕起按开场热度判断，每场最多一次，且整幕只算一次
let g = start(seed);
for (const id of ['silk', 'skip', 'echo']) g = step(g, {id, boosted:false}); // 保留 frame/moon 到第四幕
assert.equal(g.scene, 3);
assert.ok(['frame', 'moon'].every(id => g.hand.includes(id)));
assert.ok(Object.values(g.crowd).filter(zone => zone.heat >= 4).length >= 2);
const boosted = step(g, {ids:[frame, moon], boosted:true});
assert.equal(boosted.usedEncore, true);
assert.equal(boosted.scene, 4); // 只走一幕
assert.equal(boosted.history.length, 4);
// 加演分对三个区各生效一次（每区 +3，共 9 分本幕加成）
const plain = step(g, {ids:[frame, moon], boosted:false});
const delta = boosted.history[3].details.map((z, i) => z.points - plain.history[3].details[i].points);
assert.deepEqual(delta, [3, 3, 3]);
assert.throws(() => step(boosted, {id:boosted.hand[0], boosted:true}), /已经使用/);

// 9. 战报重新打开后，双人节目的顺序与后续可出牌能复原
const full = followA;
const rec = record(full);
assert.equal(rec.version, 2);
assert.deepEqual(rec.commands[0], {ids:[frame, moon], boosted:false});
assert.deepEqual(replay(rec), full);

// 10. 旧战报仍按原动作范围核查（v1 不接受双人指令），单曲演出沿用原结算
const legacy = {version:1, seed, commands:[{id:frame, boosted:false}]};
const legacyState = replay(legacy);
assert.deepEqual(legacyState, step(start(seed), {id:frame, boosted:false}));
assert.throws(() => replay({version:1, seed, commands:[{ids:[frame, moon], boosted:false}]}), /指令无效/);
assert.throws(() => replay({version:3, seed, commands:[]}), /指令无效/);
// 超过六幕动作上限的战报拒绝
assert.throws(() => replay({version:2, seed, commands:Array.from({length:7}, () => ({id:null, boosted:false}))}), /指令无效/);
assert.throws(() => replay({version:1, seed, commands:Array.from({length:7}, () => ({id:null, boosted:false}))}), /指令无效/);

console.log('双人节目全部规则验证通过。');
