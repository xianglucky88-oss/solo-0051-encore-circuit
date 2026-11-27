import assert from 'node:assert/strict';
import {start} from '../src/run/start.mjs';
import {step} from '../src/run/step.mjs';
import {record} from '../src/run/record.mjs';
import {replay} from '../src/run/replay.mjs';
import {reconstruct} from '../src/run/reconstruct.mjs';
import {parsePartialRecord} from '../src/run/partial.mjs';
import {shuffle} from '../src/act/shuffle.mjs';
import {findAct} from '../src/act/find.mjs';
import {score} from '../src/hall/score.mjs';

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`✓ ${name}`);
}

function playable(state) {
  return state.hand.find(id => findAct(id).cost <= state.stamina) ?? null;
}

// 1. 完全未知的一幕：所有合法选择都被枚举，休整与演出并列
check('全缺项枚举休整与所有可演曲目', () => {
  const seed = 181;
  const result = reconstruct({version: 2, seed, entries: [{}]});
  assert.ok(['ready', 'diverged'].includes(result.status));
  assert.equal(result.perScene[0].determined, false);
  const ids = result.perScene[0].options.map(command => command.id).sort();
  const initial = start(seed);
  const expected = [...initial.hand, null].sort();
  assert.deepEqual(ids, expected);
  // 初始体力 6，storm 费用 4 仍可演，全部手牌都合法
  assert.equal(ids.length, 5);
  if (result.status === 'diverged') {
    assert.ok(result.differences.length > 0);
  }
});

// 2. 体力观测可确定动作（首幕休整后体力为 8）
check('体力观测把缺项锁定为休整', () => {
  const result = reconstruct({version: 2, seed: 181, entries: [{observation: {stamina: 8}}]});
  assert.equal(result.status, 'ready');
  assert.equal(result.perScene[0].determined, true);
  assert.deepEqual(result.perScene[0].command, {id: null, boosted: false});
});

// 3. 没记曲目不等于休整：给出与休整不符的观测时只剩演出
check('未记曲目不会被当成休整', () => {
  const initial = start(181);
  const played = step(initial, {id: initial.hand[0], boosted: false});
  const result = reconstruct({
    version: 2, seed: 181,
    entries: [{observation: {stamina: played.stamina, zones: {floor: {heat: played.crowd.floor.heat}}}}]
  });
  assert.equal(result.status, 'ready');
  assert.ok(result.perScene[0].options.every(option => option.id !== null));
  assert.ok(result.perScene[0].options.length >= 1);
});

// 4. 显式休整记录
check('显式休整记录只产生休整', () => {
  const result = reconstruct({version: 2, seed: 181, entries: [{rest: true}]});
  assert.equal(result.status, 'ready');
  assert.deepEqual(result.perScene[0].command, {id: null, boosted: false});
});

// 5. 加演独立未知：第三幕（索引2）的选项里加演与否都要出现，且加演在第四幕前全部失败
check('加演标记独立未知，第四幕前加演被规则拒绝', () => {
  const result = reconstruct({version: 2, seed: 181, entries: [{}, {}, {}]});
  assert.ok(['ready', 'diverged'].includes(result.status));
  for (const scene of result.perScene) {
    assert.ok(scene.options.every(option => option.boosted === false));
  }
  // 第四幕（索引3）开放加演，且与不加演并列
  const atFourth = reconstruct({version: 2, seed: 181, entries: [{}, {}, {}, {}]});
  assert.ok(['ready', 'diverged'].includes(atFourth.status));
  const last = atFourth.perScene[3];
  assert.ok(last.options.some(option => option.boosted));
  assert.ok(last.options.some(option => !option.boosted));
});

// 6. 热度/累计/手牌部分观测
check('各区热度与累计分观测参与过滤', () => {
  let state = start(181);
  state = step(state, {id: state.hand[0], boosted: false});
  const snapshot = {
    stamina: state.stamina,
    zones: {
      floor: {heat: state.crowd.floor.heat, total: state.crowd.floor.total},
      ring: {heat: state.crowd.ring.heat}
    },
    hand: [state.hand[0], null, state.hand[2], null]
  };
  const result = reconstruct({version: 2, seed: 181, entries: [{observation: snapshot}]});
  assert.ok(['ready', 'diverged'].includes(result.status));
  assert.ok(result.outcome.every(item => item.state.hand[0] === state.hand[0]));
  assert.ok(result.outcome.every(item => item.state.hand[2] === state.hand[2]));
  assert.ok(result.outcome.every(item => item.state.crowd.floor.heat === state.crowd.floor.heat));
});

// 7. 冲突：第一次接不上的幕与冲突原因
check('无相容演法时报告首次接不上的幕与冲突动作', () => {
  const result = reconstruct({version: 2, seed: 181, entries: [{}, {observation: {stamina: 0}}]});
  assert.equal(result.status, 'conflict');
  assert.equal(result.sceneIndex, 1);
  assert.ok(result.conflicts.length > 0);
  assert.ok(result.conflicts.every(item => item.sceneIndex === 1));
  assert.ok(result.conflicts.some(item => /体力/.test(item.message)));
});

check('未持有曲目的显式记录在首幕即冲突', () => {
  const deck = shuffle(181);
  const initial = start(181);
  const missing = deck.find(id => !initial.hand.includes(id));
  const result = reconstruct({version: 2, seed: 181, entries: [{id: missing}]});
  assert.equal(result.status, 'conflict');
  assert.equal(result.sceneIndex, 0);
  assert.ok(/不在手牌/.test(result.conflicts[0].message));
});

// 8. 多演法但终态一致：可续演，续演状态保留缺项标记
check('状态一致的多种演法允许续演并保留缺项', () => {
  // 走一条真实序列；用每幕末手牌位观测来构造仍有多种演法、但终态被钉死的情形
  let state = start(181);
  for (let i = 0; i < 3; i++) state = step(state, {id: playable(state), boosted: false});
  // 先用较松的观测：允许分歧，分歧时不合并
  const loose = reconstruct({
    version: 2, seed: 181,
    entries: [{}, {}, {observation: {stamina: state.stamina}}]
  });
  assert.ok(['ready', 'diverged'].includes(loose.status));
  if (loose.status === 'diverged') {
    assert.ok(loose.differences.length > 0);
    assert.equal(loose.state, undefined);
  }

  // 强观测：全部区热度/累计 + 完整有序手牌 + 体力，终态唯一（演法仍可能不止一种）
  const full = {
    version: 2, seed: 181,
    entries: [{}, {}, {observation: {
      stamina: state.stamina,
      zones: Object.fromEntries(Object.entries(state.crowd).map(([id, zone]) => [id, {heat: zone.heat, total: zone.total}])),
      hand: state.hand
    }}]
  };
  const result = reconstruct(full);
  assert.equal(result.status, 'ready');
  const resumed = result.state;
  assert.equal(resumed.scene, 3);
  assert.equal(resumed.partial, true);
  // 未确定的幕必须保留缺项标记，已确定的幕落成实录
  for (const scene of result.perScene) {
    if (scene.determined) assert.equal(resumed.history[scene.sceneIndex].unknown, undefined);
    else assert.equal(resumed.history[scene.sceneIndex].unknown, true);
  }
  // 续演：实唱节目照常入实录
  const nextId = playable(resumed);
  const continued = step(resumed, {id: nextId, boosted: false});
  assert.equal(continued.history[3].unknown, undefined);
  assert.equal(continued.history[3].id, nextId);
  assert.equal(continued.scene, 4);
});

// 9. 刷新/导出再读仍区分缺项：record/replay 往返
check('部分战报导出再导入仍能区分缺项', () => {
  // 取一个真实求解结果，把其中已确定的一幕改标为缺项（保留同一终态），专门验证序列化往返
  const anchor = reconstruct({
    version: 2, seed: 181,
    entries: [{}, {observation: {stamina: 8, zones: {floor: {heat: 0}, ring: {heat: 0}, loft: {heat: 0}}}}]
  });
  // 该观测下第二幕必为休整；用第一幕休整路径对应的收敛状态做锚点
  const restedPath = anchor.outcome.find(item => item.commands[0].id === null && item.commands[1].id === null);
  assert.ok(restedPath);
  const partialState = {
    ...restedPath.state,
    partial: true,
    history: [
      {unknown: true, id: null, boosted: null, observation: {stamina: 8, zones: {floor: {heat: 0}, ring: {heat: 0}, loft: {heat: 0}}}},
      restedPath.state.history[1]
    ]
  };
  const exported = record(partialState);
  assert.equal(exported.version, 2);
  assert.deepEqual(exported.entries[1], {rest: true});
  const marker = exported.entries.find(entry => entry.unknown === true);
  assert.ok(marker, '缺项必须带 unknown 标记导出');
  // 重新导入：缺项仍按缺项求解；带休整观测的一幕被唯一确定为休整并落成实录
  const reloaded = replay(exported);
  assert.equal(reloaded.partial, true);
  assert.equal(reloaded.history[0].id, null);
  assert.equal(reloaded.history[1].id, null);
  // 续演后实唱节目照常入实录
  const continued = step(reloaded, {id: playable(reloaded), boosted: false});
  assert.equal(continued.partial, true);
  assert.equal(continued.history.at(-1).unknown, undefined);

  // 无观测的纯缺项导出后再导入：unknown 标记原样保留，且不会被当成显式休整
  const openState = {
    ...restedPath.state,
    partial: true,
    history: [
      {unknown: true, id: null, boosted: null, observation: null},
      restedPath.state.history[1]
    ]
  };
  const openExport = record(openState);
  assert.equal(openExport.entries[0].unknown, true);
  assert.notEqual(openExport.entries[0].rest, true);
  const reparsed = reconstruct(openExport);
  assert.ok(['ready', 'diverged'].includes(reparsed.status));
  if (reparsed.status === 'ready') {
    assert.equal(reparsed.state.history[0].unknown, true);
  }
});

// 10. 完整战报按原规则核查，无效完整战报不降格
check('v1 完整战报严格核查且不降格为缺项', () => {
  let state = start(181);
  for (let i = 0; i < 6; i++) {
    const id = playable(state);
    state = step(state, {id, boosted: false});
  }
  const full = record(state);
  assert.equal(full.version, 1);
  assert.deepEqual(replay(full), state);
  assert.throws(() => replay({...full, version: 2}), /部分战报|版本/);
  // 无效的完整战报：记录了不在手牌的曲目，不能被当成缺项接着演
  const broken = {version: 1, seed: 181, commands: [{id: 'no-such-card', boosted: false}]};
  assert.throws(() => replay(broken), /牌组中没有|不在手牌/);
  // 越版
  assert.throws(() => replay({version: 3, seed: 181, commands: []}), /版本/);
});

// 11. 落幕后不能再动作；部分战报最多六幕
check('落幕与长度规则', () => {
  let state = start(181);
  for (let i = 0; i < 6; i++) state = step(state, {id: playable(state), boosted: false});
  assert.throws(() => step(state, {id: null, boosted: false}), /落幕/);
  assert.throws(() => parsePartialRecord({version: 2, seed: 181, entries: []}), /1 至 6/);
  assert.throws(() => parsePartialRecord({version: 2, seed: 181, entries: [{}, {}, {}, {}, {}, {}, {}]}), /1 至 6/);
});

// 12. 加演热度门槛与一次性规则在求解器中生效
check('加演门槛与一次性规则由原规则裁决', () => {
  // 前三幕先演出，第四幕尝试加演；热度不达标时所有 boosted 选项失败
  let state = start(181);
  for (let i = 0; i < 3; i++) state = step(state, {id: playable(state), boosted: false});
  const hotZones = Object.values(state.crowd).filter(zone => zone.heat >= 4).length;
  const result = reconstruct({
    version: 2, seed: 181,
    entries: [{rest: true}, {rest: true}, {rest: true}, {boosted: true}]
  });
  if (hotZones < 2) {
    assert.equal(result.status, 'conflict');
    assert.ok(result.conflicts.some(item => /热度/.test(item.message)));
  }
  // 连续两幕都要求加演：第二次必然冲突
  const twice = reconstruct({
    version: 2, seed: 181,
    entries: [{}, {}, {}, {boosted: true}, {boosted: true}]
  });
  assert.equal(twice.status, 'conflict');
});

// 13. 分歧场景：观测不足时如实报告差别
check('状态分歧时列出差别且不合并', () => {
  // 两幕全开放，不同命令序列的终态大概率不同
  const result = reconstruct({version: 2, seed: 181, entries: [{}, {}]});
  if (result.status === 'diverged') {
    assert.ok(result.differences.length > 0);
    assert.ok(/体力|热度|累计|手牌|曲风|加演|待抽/.test(result.differences.join('')));
  } else {
    assert.equal(result.status, 'ready');
  }
});

// 14. 解析校验
check('部分战报格式校验', () => {
  assert.throws(() => parsePartialRecord({version: 2, seed: 0, entries: [{}]}), /场次/);
  assert.throws(() => parsePartialRecord({version: 2, seed: 181, entries: [{rest: true, id: 'hush'}]}), /休整/);
  assert.throws(() => parsePartialRecord({version: 2, seed: 181, entries: [{rest: true, boosted: true}]}), /休整不能加演/);
  assert.throws(() => parsePartialRecord({version: 2, seed: 181, entries: [{id: 'ghost'}]}), /牌组/);
  assert.throws(() => parsePartialRecord({version: 2, seed: 181, entries: [{observation: {stamina: 99}}]}), /体力/);
  assert.throws(() => parsePartialRecord({version: 2, seed: 181, entries: [{observation: {zones: {roof: {heat: 1}}}}]}), /看台/);
  assert.throws(() => parsePartialRecord({version: 2, seed: 181, entries: [{observation: {hand: ['ghost']}}]}), /手牌/);
  assert.throws(() => parsePartialRecord({version: 2, seed: 181, entries: [{observation: {hand: []}}]}), /手牌/);
});

// 15. 多种子冒烟：求解器规模可控且结论自洽
check('多种子冒烟与终态观测自洽', () => {
  for (const seed of [1, 7, 42, 181, 999, 20261127]) {
    const result = reconstruct({version: 2, seed, entries: [{}, {}]});
    assert.ok(['ready', 'diverged', 'conflict'].includes(result.status));
    if (result.status === 'ready') {
      assert.ok(result.outcome.every(item => item.state.scene === 2));
    }
  }
});

// 16. 续演后的实录可被完整重放，且分数与直接演算一致
check('续演后一路演满与直接命令序列结果一致', () => {
  const partial = {version: 2, seed: 181, entries: [{rest: true}]};
  const result = reconstruct(partial);
  assert.equal(result.status, 'ready');
  let resumed = result.state;
  const tail = [];
  while (resumed.scene < 6) {
    const id = playable(resumed);
    tail.push({id, boosted: false});
    resumed = step(resumed, {id, boosted: false});
  }
  const fullCommands = [...result.outcome[0].commands, ...tail];
  let direct = start(181);
  for (const command of fullCommands) direct = step(direct, command);
  assert.equal(score(direct.crowd).points, score(resumed.crowd).points);
  assert.deepEqual(direct.crowd, resumed.crowd);
  assert.deepEqual(direct.hand, resumed.hand);
  assert.equal(direct.stamina, resumed.stamina);
});

// 17. 中途接不上：报告第一次失败的幕，而非首幕
check('冲突定位到第一次接不上的幕', () => {
  const result = reconstruct({
    version: 2, seed: 181,
    entries: [{rest: true}, {rest: true}, {observation: {stamina: 1}}]
  });
  assert.equal(result.status, 'conflict');
  assert.equal(result.sceneIndex, 2);
  assert.equal(result.sceneLabel, '第 3 幕 · 织景');
});

// 18. unknown 标记的曲目条目往返后仍按缺项求解
check('unknown 曲目条目录入与往返', () => {
  const initial = start(181);
  const result = reconstruct({version: 2, seed: 181, entries: [{unknown: true, id: initial.hand[0]}]});
  assert.ok(['ready', 'diverged'].includes(result.status));
  // 首幕加演被规则拒绝，因此该曲目只剩不加演一种
  assert.deepEqual(result.perScene[0].options, [{id: initial.hand[0], boosted: false}]);
  // 第四幕的 unknown 条目：若热度达标则加演与否独立保留；休整太多导致热度不足时加演被原规则拒绝
  const atFourth = reconstruct({
    version: 2, seed: 181,
    entries: [{}, {}, {}, {unknown: true}]
  });
  assert.ok(['ready', 'diverged', 'conflict'].includes(atFourth.status));
  if (atFourth.status !== 'conflict') {
    const boostedKinds = new Set(atFourth.perScene[3].options.map(option => option.boosted));
    assert.ok(boostedKinds.has(false));
  }
  // 连休三幕后热度为零，显式要求加演必须在第四幕冲突并说明热度原因
  const coldEncore = reconstruct({
    version: 2, seed: 181,
    entries: [{rest: true}, {rest: true}, {rest: true}, {boosted: true}]
  });
  assert.equal(coldEncore.status, 'conflict');
  assert.equal(coldEncore.sceneIndex, 3);
  assert.ok(coldEncore.conflicts.some(item => /热度|四点/.test(item.message)));
});

console.log(`\n${passed} 项核对全部通过。`);