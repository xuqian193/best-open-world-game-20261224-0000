// Seeded screenshot states. Each drives the real simulation objects
// into a mid-migration moment (trail laid, herd in lanes, ice loaded),
// then freezes time so shoot.mjs captures a true render of the game.
import { LANDMARKS } from "./config.js";
import { priceFork } from "./crossings-tasks.js";

function layPath(G, waypoints) {
  G.trail.points = [];
  for (let i = 0; i + 1 < waypoints.length; i++) {
    const [ax, ay] = waypoints[i], [bx, by] = waypoints[i + 1];
    const seg = Math.hypot(bx - ax, by - ay);
    const steps = Math.ceil(seg / 24);
    for (let s = 0; s < steps; s++) {
      G.trail.points.push({ x: ax + (bx - ax) * (s / steps), y: ay + (by - ay) * (s / steps) });
    }
  }
  const end = waypoints[waypoints.length - 1];
  G.trail.points.push({ x: end[0], y: end[1] });
}

function placeColumn(G, spread) {
  G.spread = spread; G.spreadTarget = spread;
  const laneWidth = 44 + spread * 158;
  const spacing = 122 + spread * 62;
  for (const m of G.herd) {
    const back = 190 + Math.floor(m.rank / 3) * spacing + (m.rank % 3) * 16;
    const p = G.trail.pointBehind(back, m.lane * laneWidth);
    m.x = p.x; m.y = p.y;
    m.vx = 70; m.vy = -18;
    m.heading = -0.24 + m.lane * 0.1;
    m.stamina = 68 + ((m.rank * 7) % 30);
    m.phase = m.rank * 1.35;
  }
}

function chart(G, names) {
  G.migration.found = new Set(names);
}
const CHARTED_BY_GATE = [
  "Sunk Sled Camp", "Salt Pan Mirror", "Mast of the Kestrel",
  "Whalebone Arch", "Tusk Graveyard", "Stone Cairn Row",
  "Blue Ice Tower", "Wind Comb Stones", "Frozen Falls",
];

export function applyShot(G, name, { say, hero }) {
  G.mode = "play";
  G.shotFrozen = true;
  G.shotTime = 42;
  G.time = 42;
  G.ice.thawY = 3560;

  if (name === "cover" || name === "map") {
    // Crossing 3 of 6: column spread wide heading east for Whalebone
    // Gate, the arch on the skyline ahead, sled by the scout, ice
    // cracking under the rear ranks.
    G.migration.crossing = 2;
    G.migration.day = 2;
    chart(G, CHARTED_BY_GATE);
    layPath(G, [[420, 2240], [760, 2110], [1080, 1980], [1320, 1880], [1480, 1820]]);
    G.scout.x = 1480; G.scout.y = 1820;
    G.scout.heading = -0.18; G.scout.vx = 150; G.scout.vy = -26;
    G.scout.stride = 3.1;
    G.scout.sled = { x: 1585, y: 1935, heading: -0.1 };
    placeColumn(G, 1.0);
    G.ice.cracks = [
      { x: 1120, y: 1990, level: 0.78 },
      { x: 940, y: 2080, level: 0.6 },
      { x: 1280, y: 1900, level: 0.5 },
    ];
    G.ice.holes = [{ x: 760, y: 2200, r: 80 }];
    G.insideRing = 3;
    G.calvesSafe = 4;
    G.cam.x = 1500; G.cam.y = 1920; G.cam.zoom = 0.58;
    say("THE HERD TREADS WHERE YOU TROD — Whalebone Gate 579 m", 999);
    if (name === "map") G.mode = "map";
  } else if (name === "discovery") {
    // Crossing 4: riding the sled into Pressure Cathedral at day 3.
    G.migration.crossing = 3;
    G.migration.day = 2;
    chart(G, [...CHARTED_BY_GATE, "Pressure Cathedral"]);
    layPath(G, [[3000, 1420], [3320, 1310], [3600, 1220], [3800, 1160]]);
    G.scout.x = 3800; G.scout.y = 1160;
    G.scout.heading = -0.22; G.scout.vx = 320; G.scout.vy = -70;
    G.scout.riding = true;
    G.scout.sled = { x: 3800, y: 1160, heading: -0.22 };
    placeColumn(G, 0.55);
    G.insideRing = 0;
    G.calvesSafe = 4;
    G.cam.x = 3680; G.cam.y = 1210; G.cam.zoom = 0.62;
    hero("PRESSURE CATHEDRAL FOUND — 10/12");
    G.heroUntil = G.time + 3.4;
    say("", 999);
  } else if (name === "fork") {
    // Crossing 5: the fork priced live from the thickness field.
    G.migration.crossing = 4;
    G.migration.day = 3;
    chart(G, [...CHARTED_BY_GATE, "Pressure Cathedral", "Old Ferry Hulk"]);
    G.migration.forksChosen = 3;
    layPath(G, [[2960, 1760], [3300, 1620], [3580, 1500], [3800, 1400]]);
    G.scout.x = 3800; G.scout.y = 1400;
    G.scout.heading = -0.62; G.scout.vx = 96; G.scout.vy = -104;
    G.scout.stride = 5.2;
    G.scout.sled = { x: 3685, y: 1495, heading: -0.4 };
    placeColumn(G, 0.8);
    G.ice.cracks = [{ x: 3520, y: 1560, level: 0.55 }];
    G.insideRing = 0;
    G.calvesSafe = 4;
    G.cam.x = 3880; G.cam.y = 1520; G.cam.zoom = 0.62;
    G.fork = priceFork(G.scout, G.migration.target);
    G.forkUntil = G.time + 999;
    say("Fork ahead — 1 the cut, 2 the thick-ice road", 999);
  }
  G.bannerUntil = G.time + 999;
  if (name !== "discovery") G.heroUntil = 0;
}
