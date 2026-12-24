// Tasks: the six-crossing migration chain, landmark discovery, forage,
// camps, and the fork cards that price a route before you commit.
// Pure logic where possible; main.js owns the clock.
import { CROSSINGS, LANDMARKS, FORAGE, CAMPS } from "./config.js";
import { iceThickness, iceLabel } from "./ice-field.js";
import { countWithin } from "./herd-follows-scout.js";

export class Migration {
  constructor() {
    this.crossing = 0;              // index into CROSSINGS
    this.done = [];                 // completed crossing names
    this.found = new Set();         // landmark names discovered
    this.forageLeft = FORAGE.map((f) => ({ ...f, eaten: false }));
    this.forksChosen = 0;
    this.enteredRing = new Set();  // names that have streamed through
    this.distanceWalked = 0;
    this.day = 1;
    this.banner = "";
    this.bannerUntil = 0;
  }
  get target() { return CROSSINGS[this.crossing] || null; }
  get finished() { return this.crossing >= CROSSINGS.length; }
  taskSentence(scout) {
    const t = this.target;
    if (!t) return "North Shore reached — the herd is through";
    const d = Math.round(Math.hypot(scout.x - t.x, scout.y - t.y));
    return `Crossing ${this.crossing + 1}/6 — lead ${t.need} of 18 through ${t.name} · ${d} m`;
  }
  // Check gate, landmarks, forage, camps. Returns event strings.
  check(scout, herd, now, dt = 0) {
    const events = [];
    const t = this.target;
    if (t) {
      // The column streams through: count every mammoth that has
      // entered the ring, not only those inside at one instant.
      for (const m of herd) {
        if (Math.hypot(m.x - t.x, m.y - t.y) < 540) this.enteredRing.add(m.name);
      }
      if (this.enteredRing.size >= t.need) {
        const inside = this.enteredRing.size;
        this.done.push(t.name);
        this.crossing++;
        this.enteredRing = new Set();
        this.day = 1 + Math.floor(this.crossing / 2);
        events.push({ type: "crossing", name: t.name, inside });
      }
    }
    for (const lm of LANDMARKS) {
      if (!this.found.has(lm.name) && Math.hypot(scout.x - lm.x, scout.y - lm.y) < 360) {
        this.found.add(lm.name);
        events.push({ type: "landmark", name: lm.name, count: this.found.size });
      }
    }
    const herdX = herd.reduce((s, m) => s + m.x, 0) / herd.length;
    const herdY = herd.reduce((s, m) => s + m.y, 0) / herd.length;
    for (const f of this.forageLeft) {
      if (!f.eaten && Math.hypot(herdX - f.x, herdY - f.y) < 430) {
        f.eaten = true;
        for (const m of herd) m.stamina = Math.min(100, m.stamina + 26);
        events.push({ type: "forage" });
      }
    }
    for (const c of CAMPS) {
      if (Math.hypot(scout.x - c.x, scout.y - c.y) < 170) {
        for (const m of herd) m.stamina = Math.min(100, m.stamina + 14 * dt);
      }
    }
    return events;
  }
}

// Price two roads to the target: straight cut vs the thick-ice detour.
// Samples the thickness field along each line — the numbers are real.
export function priceFork(scout, target) {
  const sample = (pts) => {
    let dist = 0, worst = 98, sum = 0, n = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1];
      const seg = Math.hypot(b.x - a.x, b.y - a.y);
      dist += seg;
      const steps = Math.max(2, Math.floor(seg / 90));
      for (let s = 0; s <= steps; s++) {
        if (i === 0 && s < steps * 0.18) continue;  // scout already stands here
        const x = a.x + (b.x - a.x) * (s / steps);
        const y = a.y + (b.y - a.y) * (s / steps);
        const t = iceThickness(x, y);
        worst = Math.min(worst, t); sum += t; n++;
      }
    }
    return { dist: Math.round(dist), worst, mean: Math.round(sum / Math.max(1, n)) };
  };
  const midX = (scout.x + target.x) / 2, midY = (scout.y + target.y) / 2;
  const dx = target.x - scout.x, dy = target.y - scout.y;
  const len = Math.hypot(dx, dy) || 1;
  // Detour bows toward whichever side samples thicker.
  // Search both bows at several widths; the thick-ice road is the
  // candidate whose worst plate is highest (mean breaks ties).
  let detour = null;
  for (const bow of [380, 620, 900, 1250]) {
    for (const sign of [1, -1]) {
      const via = { x: Math.max(120, Math.min(5480, midX + sign * (-dy / len) * bow)), y: Math.max(120, Math.min(3880, midY + sign * (dx / len) * bow)) };
      const cand = { ...sample([scout, via, target]), via };
      const score = cand.worst * 2 + cand.mean - cand.dist / 55;
      if (!detour || score > detour.score) detour = { ...cand, score };
    }
  }
  const cut = sample([scout, target]);
  return {
    cut: { ...cut, label: iceLabel(cut.worst) },
    detour: { ...detour, label: iceLabel(detour.worst) },
  };
}
