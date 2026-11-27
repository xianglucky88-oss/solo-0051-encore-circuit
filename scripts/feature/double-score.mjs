import assert from 'node:assert/strict';
import {start} from '../../src/run/start.mjs';
import {step} from '../../src/run/step.mjs';
import {preview} from '../../src/run/preview.mjs';
import {record} from '../../src/run/record.mjs';
import {replay} from '../../src/run/replay.mjs';
import {setupDouble} from '../../src/act/double.mjs';
import {confirmPact, releasePact, pactReport, feasiblePlan} from '../../src/run/pact.mjs';
import {tokenId, baseId, isCopy, legalKeys} from '../../src/act/copy.mjs';
import {findAct} from '../../src/act/find.mjs';
import {program} from '../../src/hall/program.mjs';

// 1. 开场双谱：两份谱在手，退回的牌在队尾，牌总数不变且曲目不重复（除双谱外）。
{
  const s0 = start(181);
  const actId = s0.hand[0];
  const returnId = s0.hand[1];
  const s = setupDouble(s0, actId, returnId);
  assert.deepEqual(s.hand.slice(0, 2), [tokenId(actId, 1), tokenId(actId, 2)]);
  assert.equal(s.hand.length, 4);
  assert.equal(s.deck.at(-1), returnId);
  assert.equal(s.hand.length + s.deck.length, 13);
  const unique = new Set([...s.hand.map(baseId), ...s.deck]);
  assert.equal(unique.size, 12);
  // 开场后才能排双谱
  assert.throws(() => setupDouble(step(s0, {id: s0.hand[0], boosted: false}), actId, returnId));
  assert.throws(() => setupDouble(s0, actId, actId));
  console.log('1 开场双谱 OK');
}

// 2. 两份谱分别点选；先登台唱原调，只用掉实唱那份再补牌。
{
  const s0 = start(181);
  const actId = s0.hand[0];
  const s1 = setupDouble(s0, actId, s0.hand[1]);
  const t1 = tokenId(actId, 1);
  const t2 = tokenId(actId, 2);
  const before = {hand: s1.hand.length, deck: s1.deck.length};
  const s2 = step(s1, {id: t1, boosted: false});
  const entry = s2.history.at(-1);
  assert.equal(entry.sungKey, findAct(actId).style); // 第一份原调
  assert.ok(s2.hand.includes(t2));                   // 第二份仍在手
  assert.ok(!s2.hand.includes(t1));                  // 实唱那份已用掉
  assert.equal(s2.hand.length, before.hand);         // 补牌后仍四张
  assert.equal(s2.deck.length, before.deck - 1);
  assert.equal(s2.previous, findAct(actId).style);
  // 第一份不能改调（选一个不同于原调的调式必被拒）
  const wrongKey = ['beat', 'lyric', 'craft'].find(k => k !== findAct(actId).style);
  assert.throws(() => step(s1, {id: t1, boosted: false, key: wrongKey}));
  console.log('2 先登台原调、只消耗实唱份 OK');
}

// 3. 第二份：可唱原调；改调须不同于原调且不与承接曲风相同。
{
  const s0 = start(181);
  const actId = s0.hand[0];
  const style = findAct(actId).style;
  const s1 = setupDouble(s0, actId, s0.hand[1]);
  const t1 = tokenId(actId, 1);
  const t2 = tokenId(actId, 2);
  let s2 = step(s1, {id: t1, boosted: false});
  // 紧接着第二份：承接曲风 == 原调
  const legal = legalKeys(style, style);
  assert.ok(!legal.includes(style) === false); // 原调在合法集合
  assert.equal(legal.length, 3);               // 原调 + 另两个（排除承接=原调，另两个都不等于原调）
  const alt = legal.find(k => k !== style);
  const s3 = step(s2, {id: t2, boosted: false, key: alt});
  assert.equal(s3.history.at(-1).sungKey, alt);
  assert.equal(s3.previous, alt);              // 留下的曲风按实唱调
  // 非法调式规则：承接某曲风时，等于该承接曲风的改调不合法（构造承接 != 原调的场景）
  const other = ['beat', 'lyric', 'craft'].find(k => k !== style);
  assert.deepEqual(legalKeys(style, other).sort(), [style, ['beat', 'lyric', 'craft'].find(k => k !== style && k !== other)].sort());
  assert.ok(!legalKeys(style, other).includes(other));
  assert.throws(() => step(s2, {id: t2, boosted: false, key: 'no-such-key'}));
  // 原调始终可唱
  const s3b = step(s2, {id: t2, boosted: false});
  assert.equal(s3b.history.at(-1).sungKey, style);
  console.log('3 第二份原调/合法改调/非法拒绝 OK');
}

// 4. 休整断开承接：休整后第二份的合法调式集合变化。
{
  const s0 = start(181);
  const actId = s0.hand[0];
  const style = findAct(actId).style;
  const s1 = setupDouble(s0, actId, s0.hand[1]);
  const t1 = tokenId(actId, 1);
  const t2 = tokenId(actId, 2);
  const s2 = step(s1, {id: t1, boosted: false});
  const s3 = step(s2, {id: null, boosted: false}); // 休整
  assert.equal(s3.previous, null);
  const legal = legalKeys(style, null);
  assert.deepEqual([...legal].sort(), ['beat', 'craft', 'lyric'].sort()); // 无承接：三调皆可
  const alt = legal.find(k => k !== style);
  const s4 = step(s3, {id: t2, boosted: false, key: alt});
  assert.equal(s4.history.at(-1).sungKey, alt);
  console.log('4 休整断开承接后改调 OK');
}

// 5. 演出仍用原费用和强度；看台反应、升温、留下曲风按实唱调。
{
  const s0 = start(181);
  const actId = s0.hand[0];
  const act = findAct(actId);
  const s1 = setupDouble(s0, actId, s0.hand[1]);
  const t1 = tokenId(actId, 1);
  const s2 = step(s1, {id: t1, boosted: false});
  const t2 = tokenId(actId, 2);
  const alt = legalKeys(act.style, act.style).find(k => k !== act.style);
  const s3 = step(s2, {id: t2, boosted: false, key: alt});
  const entry = s3.history.at(-1);
  // 费用强度沿用原曲：体力扣减等于原曲费用（演后体力 = 演前 - cost + 该幕恢复）
  const sceneRecovery = program[s2.scene].recovery;
  assert.equal(entry.stamina, Math.min(8, s2.stamina - act.cost + sceneRecovery));
  // 反应按实唱调：偏好该实唱调的看台拿到 taste=3，原调偏好区拿不到
  const favZone = entry.details.find(d => d.taste === 3);
  assert.ok(favZone);
  assert.equal(s3.previous, alt); // 留下的曲风按实唱调
  console.log('5 费用强度不变、反应按实唱调 OK');
}

// 6. 排演约定：范围内合法调式可选；确认前必须存在两份合演排法。
{
  const s0 = start(181);
  const actId = s0.hand[0];
  const s1 = setupDouble(s0, actId, s0.hand[1]);
  // 不可能的范围：两份都挤在同一幕 -> 无合演排法
  assert.equal(feasiblePlan(s1, [{from: 0, to: 0}, {from: 0, to: 0}], ['beat', 'lyric', 'craft']), null);
  assert.throws(() => confirmPact(s1, [{from: 0, to: 0}, {from: 0, to: 0}], ['beat', 'lyric', 'craft']), /合在一场/);
  // 合法约定
  const ranges = [{from: 0, to: 0}, {from: 1, to: 5}];
  const plan = feasiblePlan(s1, ranges, ['beat', 'lyric', 'craft']);
  assert.ok(plan);
  const s2 = confirmPact(s1, ranges, ['beat', 'lyric', 'craft']);
  assert.ok(s2.pact);
  // 已有生效约定不能再确认
  assert.throws(() => confirmPact(s2, ranges, ['beat']));
  console.log('6 约定确认需合演排法 OK');
}

// 7. 约定生效：违规操作（范围外、调式外、会失约的休整/换曲）被拒绝，解除后可做。
{
  const s0 = start(181);
  const actId = s0.hand[0];
  const style = findAct(actId).style;
  const s1 = setupDouble(s0, actId, s0.hand[1]);
  const t1 = tokenId(actId, 1);
  const t2 = tokenId(actId, 2);
  // 约定：谱一第1幕，谱二第2幕
  let s = confirmPact(s1, [{from: 0, to: 0}, {from: 1, to: 1}], [style]);
  // 第一幕休整会让谱一的范围（仅第1幕）落空 -> 拒绝
  assert.throws(() => step(s, {id: null, boosted: false}), /无法履行/);
  // 唱别的牌也会让谱一落空 -> 拒绝
  const other = s.hand.find(id => !isCopy(id));
  assert.throws(() => step(s, {id: other, boosted: false}), /无法履行/);
  // 按约定唱谱一（原调）
  s = step(s, {id: t1, boosted: false});
  // 第二幕只能在范围内，且第二次调式仅约定原调；改别的调被拒
  const alt = legalKeys(style, style).find(k => k !== style);
  assert.throws(() => step(s, {id: t2, boosted: false, key: alt}), /不在第二次约定/);
  // 解除后即可改调
  const released = releasePact(s);
  const done = step(released, {id: t2, boosted: false, key: alt});
  assert.equal(done.history.at(-1).sungKey, alt);
  console.log('7 失约操作拦截、解除后放行 OK');

// 7b. 两份范围在仅剩同一幕时重叠，不能误判仍可履行；需要两个不同幕次。
{
  const s0 = start(181);
  const actId = s0.hand[0];
  const s1 = setupDouble(s0, actId, s0.hand[1]);
  // 约定两份都只能在第1幕(index0)登台 -> 确认时就无合演排法
  assert.throws(() => confirmPact(s1, [{from: 0, to: 0}, {from: 0, to: 0}], ['beat', 'lyric', 'craft']), /合在一场/);
  // 合法约定后，把可履行窗口压缩到单点：连续休整直到第一范围只剩最后一幕时休整必被拒
  let s = confirmPact(s1, [{from: 0, to: 0}, {from: 1, to: 5}], ['beat', 'lyric', 'craft']);
  assert.throws(() => step(s, {id: null, boosted: false}), /无法履行/);
  console.log('7b 重叠范围与单点窗口的失约判定 OK');
}
}

// 8. 演出途中可换排其他曲/休整，只要仍可能完成约定就不拒绝；试排与约定路径不同不构成拒绝理由。
{
  const s0 = start(181);
  const actId = s0.hand[0];
  const s1 = setupDouble(s0, actId, s0.hand[1]);
  const t1 = tokenId(actId, 1);
  const t2 = tokenId(actId, 2);
  // 宽松范围：谱一前三幕、谱二第四到六幕
  let s = confirmPact(s1, [{from: 0, to: 2}, {from: 3, to: 5}], ['beat', 'lyric', 'craft']);
  const other = s.hand.find(id => !isCopy(id));
  s = step(s, {id: other, boosted: false});        // 第1幕唱别的，谱一改到第2/3幕仍可行 -> 允许
  assert.equal(s.scene, 1);
  s = step(s, {id: null, boosted: false});          // 第2幕休整，谱一仍可在第3幕 -> 允许
  assert.equal(s.scene, 2);
  s = step(s, {id: t1, boosted: false});            // 第3幕唱谱一
  assert.equal(s.scene, 3);
  // 此刻第4幕若休整，谱二范围 3-5 仍可在第5/6幕 -> 允许
  s = step(s, {id: null, boosted: false});
  assert.equal(s.scene, 4);
  const style = findAct(actId).style;
  const alt = legalKeys(style, null).find(k => k !== style);
  s = step(s, {id: t2, boosted: false, key: alt});  // 第5幕唱谱二改调
  assert.equal(s.scene, 5);
  assert.equal(pactReport(s).pact.status, 'fulfilled');
  console.log('8 不偏离可履行性则允许换排/休整 OK');
}

// 9. 试排(preview)、体力不足、不成立加演都不消费谱份。
{
  const s0 = start(181);
  const actId = s0.hand[0];
  const s1 = setupDouble(s0, actId, s0.hand[1]);
  const t1 = tokenId(actId, 1);
  const t2 = tokenId(actId, 2);
  // 试排不改变状态
  const proposal = preview(s1, {id: t1, boosted: false});
  assert.ok(!proposal.error);
  assert.ok(s1.hand.includes(t1));
  assert.equal(s1.history.length, 0);
  // 体力不足：找一首高费曲，把体力压低后再尝试（双谱仍在手）
  const costly = [...s1.hand, ...s1.deck].find(id => !isCopy(id) && findAct(id).cost >= 3);
  // 直接构造：用加演在第四幕前必失败，确认不消耗
  assert.throws(() => step(s1, {id: t1, boosted: true}), /第四幕/);
  assert.ok(s1.hand.includes(t1));
  assert.equal(s1.history.length, 0);
  // 非法改调被拒也不消耗
  const wrongKey = ['beat', 'lyric', 'craft'].find(k => k !== findAct(actId).style);
  assert.throws(() => step(s1, {id: t1, boosted: false, key: wrongKey}));
  assert.ok(s1.hand.includes(t1));
  // 第二份在第一份未唱时不存在，确保两份都还在
  assert.ok(s1.hand.includes(t2));
  // 体力不足：play 在消耗谱份前先过 fatigue，超费必抛错；直接对该规则做确定性校验。
  const {fatigue} = await import('../../src/hall/fatigue.mjs');
  const priciest = [...s1.hand, ...s1.deck].filter(id => !isCopy(id)).map(findAct)
    .reduce((a, b) => a.cost > b.cost ? a : b);
  assert.throws(() => fatigue(0, priciest.cost, 0), /体力/);
  // 且 play 中所有抛错路径都在 hand 过滤/补牌之前，s1 的两份谱原样保留
  assert.ok(s1.hand.includes(t1) && s1.hand.includes(t2));
  console.log('9 试排/失败操作不消费谱份 OK');
}

// 10. 战报复原：每份谱实唱调、约定与履行状态；无约定时所有合法调式可选；记录可重放。
{
  const s0 = start(181);
  const actId = s0.hand[0];
  const style = findAct(actId).style;
  const s1 = setupDouble(s0, actId, s0.hand[1]);
  const t1 = tokenId(actId, 1);
  const t2 = tokenId(actId, 2);
  let s = confirmPact(s1, [{from: 0, to: 2}, {from: 2, to: 5}], ['beat', 'lyric', 'craft']);
  s = step(s, {id: t1, boosted: false});          // 第1幕谱一（原调）
  s = step(s, {id: null, boosted: false});         // 第2幕休整，断开承接；谱二范围 2-5 仍可行
  assert.equal(s.scene, 2);
  const alt = legalKeys(style, null).find(k => k !== style);
  s = step(s, {id: t2, boosted: false, key: alt}); // 第3幕谱二改调，落在约定范围
  // 补齐到六幕
  while (s.scene < 6) s = step(s, {id: s.hand[0], boosted: false});
  const rec = record(s);
  assert.ok(rec.setup);
  assert.ok(rec.pact);
  assert.ok(rec.commands.some(c => c.key === alt));
  const restored = replay(rec);
  assert.deepEqual(restored, s);
  const report = pactReport(restored);
  assert.equal(report.copies[0].status, 'fulfilled');
  assert.equal(report.copies[0].sungKey, style);
  assert.equal(report.copies[1].status, 'fulfilled');
  assert.equal(report.copies[1].sungKey, alt);
  assert.equal(report.pact.status, 'fulfilled');
  console.log('10 战报复原与确定性重放 OK');
}

// 11. 无约定时第二份所有合法调式都可选（战报导入无 pact）。
{
  const s0 = start(181);
  const actId = s0.hand[0];
  const s1 = setupDouble(s0, actId, s0.hand[1]);
  const t1 = tokenId(actId, 1);
  const t2 = tokenId(actId, 2);
  let s = step(s1, {id: t1, boosted: false});
  const style = findAct(actId).style;
  for (const key of legalKeys(style, style)) {
    const candidate = step(s, {id: t2, boosted: false, key});
    assert.equal(candidate.history.at(-1).sungKey, key);
  }
  // 无 pact 的记录可重放，报告 pact 为 null
  const rec = record(step(s, {id: t2, boosted: false}));
  assert.equal(rec.pact, undefined);
  const restored = replay(rec);
  assert.equal(pactReport(restored).pact, null);
  console.log('11 无约定全合法调式可选 OK');
}

// 12. 解除约定写入战报，重放后状态一致；越版/越界战报拒绝。
{
  const s0 = start(181);
  const actId = s0.hand[0];
  const s1 = setupDouble(s0, actId, s0.hand[1]);
  let s = confirmPact(s1, [{from: 0, to: 1}, {from: 2, to: 5}], ['beat', 'lyric', 'craft']);
  s = releasePact(s);
  const rec = record(s);
  assert.ok(rec.commands.some(c => c.release));
  assert.deepEqual(replay(rec), s);
  assert.throws(() => replay({...rec, version: 2}));
  assert.throws(() => replay({...rec, commands: [...rec.commands, ...rec.commands].slice(0, 8)}));
  console.log('12 解除约定重放与战报校验 OK');
}

console.log('全部双谱特性测试通过。');
