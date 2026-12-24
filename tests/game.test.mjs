// Mechanism tests: ice field, herd trail following, spread load,
// fork pricing, crossing gate. Run: node --test tests/game.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { iceThickness, crackStress, IceField, channelDistance } from "../game/src/ice-field.js";
import { Trail, makeHerd, stepHerd, countWithin, calvesSafe } from "../game/src/herd-follows-scout.js";
import { Migration, priceFork } from "../game/src/crossings-tasks.js";
import { CROSSINGS, LANDMARKS, HERD_SIZE } from "../game/src/config.js";

test("world data is complete: 6 crossings, 12 landmarks, 18 mammoths", () => {
  assert.equal(CROSSINGS.length, 6);
  assert.equal(LANDMARKS.length, 12);
  assert.equal(makeHerd().length, HERD_SIZE);
  assert.equal(calvesSafe(makeHerd()), 4);
});

test("melt channels are thin, plates away from them are thick", () => {
  // On the east-west channel at y=2620 near x=2100.
  const onChannel = iceThickness(2100, 2620);
  const offChannel = iceThickness(2100, 2050);
  assert.ok(channelDistance(2100, 2620) < 60);
  assert.ok(onChannel < 48, `channel ice ${onChannel}`);
  assert.ok(offChannel > onChannel + 18, `plate ${offChannel} vs channel ${onChannel}`);
});

test("spreading the herd lowers crack stress on the same ice", () => {
  const herd = makeHerd();
  // Bunch everyone onto one thin plate.
  herd.forEach((m, i) => { m.x = 2100 + (i % 3) * 22; m.y = 2620 + Math.floor(i / 3) * 22; });
  const bunched = crackStress(2100, 2620, herd);
  // Spread the same herd across 700 m of the same channel.
  herd.forEach((m, i) => { m.x = 1750 + i * 42; m.y = 2620; });
  const spread = crackStress(2100, 2620, herd);
  assert.ok(bunched > 0.25, `bunched stress ${bunched}`);
  assert.ok(spread < bunched * 0.45, `spread ${spread} vs bunched ${bunched}`);
});

test("bunched herd on rotten ice cracks and breaks a plate", () => {
  const herd = makeHerd();
  herd.forEach((m, i) => { m.x = 2100 + (i % 3) * 20; m.y = 2620 + Math.floor(i / 3) * 20; m.vx = 0; m.vy = -80; });
  const ice = new IceField();
  let sawCrack = false, sawBreak = false;
  for (let t = 0; t < 240 && !sawBreak; t++) {
    for (const e of ice.step(0.25, herd, 0)) {
      if (e.type === "crack") sawCrack = true;
      if (e.type === "break") sawBreak = true;
    }
  }
  assert.ok(sawCrack, "crack warning fires before the break");
  assert.ok(sawBreak, "plate eventually breaks");
  assert.equal(ice.breaks, 1);
  assert.equal(ice.holes.length, 1);
});

test("herd follows the scout trail north and stays a column", () => {
  const trail = new Trail();
  const herd = makeHerd();
  // Scout walks 1600 m north laying the line.
  for (let y = 3450; y > 1850; y -= 24) trail.lay(1200, y);
  for (let t = 0; t < 900; t++) stepHerd(herd, trail, 1 / 30, 0.6, [], 1);
  const centreY = herd.reduce((s, m) => s + m.y, 0) / herd.length;
  assert.ok(centreY < 2600, `herd centre moved north to ${Math.round(centreY)}`);
  for (const m of herd) assert.ok(Math.abs(m.x - 1200) < 420, `${m.name} strayed to x=${Math.round(m.x)}`);
});

test("fork pricing: detour is longer and its worst ice is no worse", () => {
  const scout = { x: 3680, y: 1500 };
  const target = CROSSINGS[4];
  const fork = priceFork(scout, target);
  assert.ok(fork.detour.dist > fork.cut.dist, `${fork.detour.dist} > ${fork.cut.dist}`);
  assert.ok(fork.detour.worst >= fork.cut.worst);
  assert.ok(fork.cut.dist > 600 && fork.cut.dist < 1400);
});

test("crossing completes only with enough mammoths in the ring", () => {
  const mig = new Migration();
  const herd = makeHerd();
  const gate = CROSSINGS[0];
  const scout = { x: gate.x, y: gate.y };
  // Herd far away: no completion.
  assert.equal(mig.check(scout, herd, 0).filter((e) => e.type === "crossing").length, 0);
  // 14 inside: completes and advances the chain.
  herd.forEach((m, i) => { if (i < 14) { m.x = gate.x + i * 12; m.y = gate.y; } });
  assert.ok(countWithin(herd, gate.x, gate.y, 430) >= 14);
  const events = mig.check(scout, herd, 1);
  assert.equal(events.filter((e) => e.type === "crossing").length, 1);
  assert.equal(mig.crossing, 1);
  assert.equal(mig.target.name, CROSSINGS[1].name);
});

test("landmark discovery charts once", () => {
  const mig = new Migration();
  const herd = makeHerd();
  const scout = { x: LANDMARKS[1].x, y: LANDMARKS[1].y };
  const first = mig.check(scout, herd, 0).filter((e) => e.type === "landmark");
  const second = mig.check(scout, herd, 1).filter((e) => e.type === "landmark");
  assert.equal(first.length, 1);
  assert.equal(second.length, 0);
  assert.equal(mig.found.size, 1);
});

test("thaw front creeps north over time", () => {
  const ice = new IceField();
  const start = ice.thawY;
  ice.step(60, [], 8);
  assert.ok(ice.thawY < start - 400);
});
