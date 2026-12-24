// The herd: 18 mammoths who follow the scout's exact trail in lanes.
// Spread the lanes (F) to share the ice load; push on bunched and fast
// when the thaw front is close. Pure logic, no DOM.
import { HERD_SIZE, CALVES, MAMMOTH_NAMES, START } from "./config.js";

export class Trail {
  constructor() { this.points = []; }
  lay(x, y) {
    const last = this.points[this.points.length - 1];
    if (!last || Math.hypot(x - last.x, y - last.y) > 24) {
      this.points.push({ x, y });
      if (this.points.length > 1400) this.points.splice(0, 200);
    }
  }
  // Point `back` metres behind the head of the trail, offset sideways.
  pointBehind(back, side) {
    const pts = this.points;
    if (!pts.length) return { x: START.x, y: START.y };
    let acc = 0;
    for (let i = pts.length - 1; i > 0; i--) {
      const a = pts[i], b = pts[i - 1];
      const seg = Math.hypot(a.x - b.x, a.y - b.y);
      if (acc + seg >= back) {
        const t = seg ? (back - acc) / seg : 0;
        const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
        const dx = a.x - b.x, dy = a.y - b.y, len = Math.hypot(dx, dy) || 1;
        return { x: x + (-dy / len) * side, y: y + (dx / len) * side };
      }
      acc += seg;
    }
    const first = pts[0];
    return { x: first.x, y: first.y };
  }
}

export function makeHerd() {
  const herd = [];
  for (let i = 0; i < HERD_SIZE; i++) {
    const calf = i >= HERD_SIZE - CALVES;
    herd.push({
      name: MAMMOTH_NAMES[i],
      calf,
      // Born formed up on the pre-laid line south of camp, in lanes.
      x: START.x - 60 + ((i % 3) - 1) * 95,
      y: START.y + 190 + Math.floor(i / 3) * 108 + (i % 3) * 16,
      vx: 0, vy: 0, heading: -Math.PI / 2,
      lane: (i % 3) - 1,
      rank: i,
      stamina: 100,
      phase: i * 1.7,
      soaked: 0,
    });
  }
  return herd;
}

// One simulation step. spread: 0 bunched .. 1 wide lanes.
// Returns nothing; mutates herd. Holes push mammoths around their rim.
export function stepHerd(herd, trail, dt, spread, holes, pace) {
  const laneWidth = 44 + spread * 158;
  const spacing = 122 + spread * 62;
  for (const m of herd) {
    const back = 170 + Math.floor(m.rank / 3) * spacing + (m.rank % 3) * 14;
    const target = trail.pointBehind(back, m.lane * laneWidth);
    let dx = target.x - m.x, dy = target.y - m.y;
    const dist = Math.hypot(dx, dy);
    // Rubber-band: a scout who rides ahead must not strand the column
    // cutting corners past a gate; far behind means hurrying hooves.
    const rubber = dist > 820 ? 2.7 : dist > 420 ? 1.95 : dist > 240 ? 1.35 : 1;
    const maxSpeed = (m.calf ? 94 : 104) * pace * rubber *
      (1.1 - spread * 0.24) * (0.72 + m.stamina / 360);
    let want = 0;
    if (dist > 26) want = Math.min(maxSpeed, dist * 1.15);
    if (dist > 1) { dx /= dist; dy /= dist; }
    // Separation: nobody walks through a neighbour.
    let sx = 0, sy = 0;
    for (const o of herd) {
      if (o === m) continue;
      const ox = m.x - o.x, oy = m.y - o.y;
      const od = Math.hypot(ox, oy);
      const min = m.calf || o.calf ? 62 : 86;
      if (od > 0.1 && od < min) { sx += (ox / od) * (min - od) * 2.4; sy += (oy / od) * (min - od) * 2.4; }
    }
    // Broken holes: skirt the rim, never step in.
    for (const h of holes) {
      const ox = m.x - h.x, oy = m.y - h.y;
      const od = Math.hypot(ox, oy);
      if (od > 0.1 && od < h.r + 46) { sx += (ox / od) * 120; sy += (oy / od) * 120; }
    }
    const tx = dx * want + sx, ty = dy * want + sy;
    const blend = Math.min(1, dt * 2.6);
    m.vx += (tx - m.vx) * blend;
    m.vy += (ty - m.vy) * blend;
    m.x = Math.max(50, Math.min(5550, m.x + m.vx * dt));
    m.y = Math.max(50, Math.min(3950, m.y + m.vy * dt));
    const sp = Math.hypot(m.vx, m.vy);
    if (sp > 8) m.heading = Math.atan2(m.vy, m.vx);
    m.phase += dt * (2 + sp / 42);
    // Stamina: marching drains, standing and forage restore (in tasks).
    if (sp > 28) m.stamina = Math.max(8, m.stamina - dt * (m.calf ? 1.25 : 0.9));
    else m.stamina = Math.min(100, m.stamina + dt * 1.1);
  }
}

export function herdCentre(herd) {
  let x = 0, y = 0;
  for (const m of herd) { x += m.x; y += m.y; }
  return { x: x / herd.length, y: y / herd.length };
}

export function countWithin(herd, x, y, r) {
  return herd.filter((m) => Math.hypot(m.x - x, m.y - y) < r).length;
}

export function calvesSafe(herd) {
  return herd.filter((m) => m.calf && m.soaked === 0).length;
}
