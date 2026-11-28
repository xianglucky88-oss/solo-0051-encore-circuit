import assert from 'node:assert/strict';
import {start} from '../src/run/start.mjs';
import {step} from '../src/run/step.mjs';
import {preview} from '../src/run/preview.mjs';
import {record} from '../src/run/record.mjs';
import {replay} from '../src/run/replay.mjs';
import {score} from '../src/hall/score.mjs';
import {findAct} from '../src/act/find.mjs';

const affordable = (s, id) => findAct(id).cost <= s.stamina;
const playAny = s => step(s, {type:'play', id:s.hand.find(id => affordable(s, id))});

// 1. 预留：范围是提出时待抽前两首；状态被记录，本幕照常演出。
{
  const a = start(181);
  const anchor = a.hand[0];
  const top2 = a.deck.slice(0, 2);
  const reserved = step(a, {type:'reserve', anchor});
  assert.deepEqual(reserved.reserve.candidates, top2);
  assert.equal(reserved.scene, 0, '预留本身不推进幕');
  assert.deepEqual(reserved.log.at(-1), {type:'reserve', anchor});
  const played = step(reserved, {type:'play', id:anchor});
  assert.equal(played.scene, 1);
  assert.equal(played.reserve, null, '原定曲提前唱掉 → 结束预留');
}

// 2. 至多暂缓一首候补，补牌不缺额；下一幕能看到在手里/候场两种状态。
{
  const a = start(181);
  const anchor = a.hand[0];
  const [c1, c2] = a.deck.slice(0, 2);
  const reserved = step(a, {type:'reserve', anchor});
  // 本幕唱另一张手牌，触发带暂缓的补牌
  const other = reserved.hand.find(id => id !== anchor);
  const next = step(reserved, {type:'play', id:other});
  assert.equal(next.hand.length, 4, '补牌不能少补');
  const inHand = next.reserve.candidates.filter(id => next.hand.includes(id));
  assert.ok(inHand.length <= 1, '至多一首候补补到手');
  assert.ok(next.reserve.candidates.some(id => !next.hand.includes(id)), '至少一首仍在候场');
  if (next.reserve.deferred) {
    assert.ok(next.reserve.candidates.includes(next.reserve.deferred));
    assert.ok(!next.hand.includes(next.reserve.deferred), '暂缓牌没进手牌');
    assert.equal(next.deck.indexOf(next.reserve.deferred), 0, '暂缓牌保持队首原相对位置');
  }
}

// 3. 下一幕成功替演：花掉唯一换曲机会，候选离场，原定曲退队尾，按缺额补牌。
{
  const a = start(181);
  const anchor = a.hand[0];
  const reserved0 = step(a, {type:'reserve', anchor});
  const other = reserved0.hand.find(id => id !== anchor);
  const s1 = step(reserved0, {type:'play', id:other});
  assert.equal(s1.reserve.scene + 1, s1.scene);
  const cand = s1.reserve.candidates.find(id => affordable(s1, id));
  assert.ok(cand, '规则要求至少一首能实际替演（候选未被动过）');
  const before = {hand:[...s1.hand], deck:[...s1.deck], swapUsed:s1.swapUsed};
  const s2 = step(s1, {type:'swap', id:cand});
  assert.equal(s2.swapUsed, true);
  assert.equal(s2.reserve, null);
  assert.ok(!s2.hand.includes(cand), '演过的候补离场');
  assert.ok(!s2.hand.includes(anchor), '原定曲离开手牌');
  assert.equal(s2.deck.at(-1), anchor, '原定曲退到待抽队尾');
  assert.equal(s2.hand.length, 4, '照缺额补牌');
  assert.equal(s2.history.at(-1).swapped, true);
  // 第二次换曲被拒绝
  assert.throws(() => step(s2, {type:'swap', id:s2.deck[0]}), /换曲机会已经使用/);
  void before;
}

// 4. 直接点唱补到手的候补：不花换曲机会、不退原定曲、结束预留。
{
  const a = start(181);
  const anchor = a.hand[0];
  const reserved0 = step(a, {type:'reserve', anchor});
  const other = reserved0.hand.find(id => id !== anchor);
  const s1 = step(reserved0, {type:'play', id:other});
  const inHandCand = s1.reserve.candidates.find(id => s1.hand.includes(id) && affordable(s1, id));
  if (inHandCand) {
    const s2 = step(s1, {type:'play', id:inHandCand});
    assert.equal(s2.swapUsed, false, '直接点唱不花换曲机会');
    assert.ok(s2.hand.includes(anchor) || s2.deck.includes(anchor), '原定曲不被退回');
    assert.equal(s2.reserve, null, '改唱别的曲 → 结束预留');
  }
}

// 5. 下一幕休整：结束预留，暂缓牌回归本幕正常补牌顺序。
{
  const a = start(181);
  const anchor = a.hand[0];
  const reserved0 = step(a, {type:'reserve', anchor});
  const other = reserved0.hand.find(id => id !== anchor);
  const s1 = step(reserved0, {type:'play', id:other});
  const deferred = s1.reserve?.deferred;
  const s2 = step(s1, {type:'rest'});
  assert.equal(s2.reserve, null);
  if (deferred) {
    // 休整不补牌；再演一幕时该牌按原位置可被正常补入
    const s3 = playAny(s2);
    const all = [...s3.hand, ...s3.deck];
    assert.ok(all.includes(deferred), '暂缓牌仍在牌组中，未丢失');
    // 已唱出两张离场，故剩余 10 张且无重复
    assert.equal(all.length, 10);
    assert.equal(new Set(all).size, 10);
  }
}

// 6. 曲风不同撤聚光：替演实唱曲风结算，且 previous 跟随实唱曲风。
{
  const a = start(181);
  const anchor = a.hand[0];
  const anchorStyle = findAct(anchor).style;
  const reserved0 = step(a, {type:'reserve', anchor});
  const other = reserved0.hand.find(id => id !== anchor);
  const s1 = step(reserved0, {type:'play', id:other});
  const diff = s1.reserve.candidates.find(id => affordable(s1, id) && findAct(id).style !== anchorStyle);
  if (diff) {
    const s2 = step(s1, {type:'swap', id:diff});
    const entry = s2.history.at(-1);
    assert.equal(entry.loseFocus, true);
    assert.equal(s2.previous, findAct(diff).style, '后续承接用实唱曲风');
    // 对比：同输入预览与实际一致
    const prop = preview(s1, {type:'swap', id:diff});
    assert.deepEqual(prop.last, entry);
  }
}

// 7. 没预留也可临场换曲，范围仅待抽前两首；预演不耗机会。
{
  const a = start(181);
  const prop = preview(a, {type:'swap', id:a.deck[0]});
  assert.equal(a.swapUsed, false, '预演不改状态');
  assert.ok(prop.last);
  const s1 = step(a, {type:'swap', id:a.deck[0]});
  assert.equal(s1.swapUsed, true);
  assert.throws(() => step(a, {type:'swap', id:a.deck[2]}), /前两首/);
}

// 8. 体力不足的候选替演被拒绝，且不耗机会。
{
  const a = start(181);
  const costly = a.deck.slice(0, 2).find(id => findAct(id).cost > a.stamina);
  if (costly) {
    assert.throws(() => step(a, {type:'swap', id:costly}), /体力/);
    assert.equal(a.swapUsed, false, '失败不耗机会');
  }
}

// 9. 战报：预留指令入战报，刷新/导入后手牌、队列、预留、实唱记录完全重现；兼容旧版指令。
{
  let s = start(181);
  s = step(s, {type:'reserve', anchor:s.hand[0]});
  s = playAny(s);
  const cand = s.reserve?.candidates.find(id => affordable(s, id));
  if (cand) s = step(s, {type:'swap', id:cand});
  while (s.scene < 6) s = affordable(s, s.hand[0]) ? playAny(s) : step(s, {type:'rest'});
  const rep = replay(record(s));
  assert.deepEqual(rep, s);
  // 旧版 {id, boosted} 战报仍可重放
  const legacy = {version:1, seed:181, commands:[{id:null, boosted:false}]};
  const old = replay(legacy);
  assert.equal(old.scene, 1);
  assert.equal(old.log[0].type, 'rest');
  // 越版与落幕动作拒绝
  assert.throws(() => replay({...record(s), version:2}));
  assert.throws(() => step(s, {type:'rest'}), /落幕/);
}

// 10. 预留校验：重复预留、非手牌原定曲、最后一幕均拒绝。
{
  const a = start(181);
  const r = step(a, {type:'reserve', anchor:a.hand[0]});
  assert.throws(() => step(r, {type:'reserve', anchor:r.hand[1]}), /已有/);
  assert.throws(() => step(a, {type:'reserve', anchor:'nope'}), /不在手牌/);
  let last = a;
  for (let i = 0; i < 5; i++) last = affordable(last, last.hand[0]) ? playAny(last) : step(last, {type:'rest'});
  assert.throws(() => step(last, {type:'reserve', anchor:last.hand[0]}), /最后一幕/);
}

// 11. 六幕完整流程不丢牌、不重复。
{
  let s = start(181);
  for (let i = 0; i < 6; i++) {
    if (i < 4 && i % 2 === 0) s = step(s, {type:'reserve', anchor:s.hand[0]});
    s = affordable(s, s.hand[0]) ? playAny(s) : step(s, {type:'rest'});
  }
  assert.equal(new Set([...s.hand, ...s.deck]).size, 6, '六首唱毕离场，剩余六张无重复');
  assert.equal(s.scene, 6);
  assert.ok(score(s.crowd).points >= 0);
}

console.log('全部候补预留/替演规则验证通过。');
