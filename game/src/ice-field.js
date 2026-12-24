// The ice itself: a thickness field, melt channels, crack stress under
// hoof load, and the thaw front creeping north. Pure logic, no DOM.
import { MELT_CHANNELS, WORLD, START } from "./config.js";

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx, cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

export function channelDistance(x, y) {
  let best = Infinity;
  for (const line of MELT_CHANNELS) {
    for (let i = 0; i + 1 < line.length; i++) {
      const d = distToSegment(x, y, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]);
      if (d < best) best = d;
    }
  }
  return best;
}

// Thickness 18..98 (percent). Broad safe plates, thin melt channels,
// thinner again toward the southern thaw.
export function iceThickness(x, y) {
  let t = 74
    + 14 * Math.sin(x / 620 + y / 900)
    + 10 * Math.cos(y / 480 - x / 1100)
    + 6 * Math.sin((x + y) / 260);
  const d = channelDistance(x, y);
  if (d < 340) t -= (340 - d) / 340 * 60;
  t -= Math.max(0, (y - 2900) / 1100) * 16;
  t += Math.max(0, (900 - y) / 900) * 10;
  const campD = Math.hypot(x - START.x, y - START.y);
  if (campD < 760) t += (760 - campD) / 760 * 38;  // the home plate holds
  return Math.max(18, Math.min(98, Math.round(t)));
}

export function iceLabel(thickness) {
  if (thickness >= 72) return "thick ice";
  if (thickness >= 52) return "fair ice";
  if (thickness >= 38) return "thin ice";
  return "rotten ice";
}

// Hoof load: how much weight the plate under (x,y) carries right now.
// Adults count 1, calves 0.45; neighbours within 150 m share the plate.
export function plateLoad(x, y, herd) {
  let load = 0;
  for (const m of herd) {
    const d = Math.hypot(m.x - x, m.y - y);
    if (d < 150) load += (m.calf ? 0.45 : 1) * (1 - d / 220);
  }
  return load;
}

// Stress rate per second at a point: load against thickness.
// Spread wide and the same herd is safe; bunch on a channel and it goes.
export function crackStress(x, y, herd) {
  const thick = iceThickness(x, y);
  const load = plateLoad(x, y, herd);
  return Math.max(0, load * 11.5 - thick) / 130;
}

export class IceField {
  constructor() {
    this.cracks = [];       // {x,y,level} level 0..1, 1 = broken hole
    this.holes = [];        // broken plates the herd must skirt
    this.thawY = WORLD.h + 260;  // thaw front, creeps north (y falls)
    this.breaks = 0;
  }
  // Advance cracks under the herd. Returns events: [{type:'crack'|'break',x,y}]
  step(dt, herd, thawSpeed) {
    const events = [];
    this.thawY -= thawSpeed * dt;
    for (const m of herd) {
      if (m.calf) continue;
      // Dynamic load: a standing herd rests on the plate; marching
      // hooves are what crack it. Waiting at a gate is safe.
      const speedFactor = Math.min(1, Math.hypot(m.vx || 0, m.vy || 0) / 55);
      const s = crackStress(m.x, m.y, herd) * speedFactor;
      if (s <= 0) continue;
      let c = this.cracks.find((k) => Math.hypot(k.x - m.x, k.y - m.y) < 120);
      if (!c) { c = { x: m.x, y: m.y, level: 0 }; this.cracks.push(c); }
      const before = c.level;
      c.level = Math.min(1, c.level + s * dt);
      if (before < 0.45 && c.level >= 0.45) events.push({ type: "crack", x: c.x, y: c.y });
      if (before < 1 && c.level >= 1) {
        this.breaks++;
        this.holes.push({ x: c.x, y: c.y, r: 95 });
        events.push({ type: "break", x: c.x, y: c.y });
      }
    }
    this.cracks = this.cracks.filter((c) => c.level < 1);
    return events;
  }
  // Worst plate under the herd right now, for the HUD gauge.
  worstPlate(herd) {
    // Mean of the three thinnest plates under hooves: one stray calf on
    // a channel edge should not read as the whole herd on rotten ice.
    const sorted = herd
      .map((m) => ({ thickness: iceThickness(m.x, m.y), x: m.x, y: m.y }))
      .sort((a, b) => a.thickness - b.thickness);
    const thin = sorted.slice(0, 3);
    const mean = Math.round(thin.reduce((s, t) => s + t.thickness, 0) / thin.length);
    return { thickness: mean, x: thin[0].x, y: thin[0].y };
  }
  inThaw(x, y) { return y > this.thawY; }
}
