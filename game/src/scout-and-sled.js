// The scout and the sled: walk the line first, ride to scout ahead.
// On foot you are slow and precise; on the sled you are fast, lay a
// longer line, and the herd hurries — which loads the ice harder.
import { START, SLED_START, WORLD } from "./config.js";
import { iceThickness } from "./ice-field.js";

export class Scout {
  constructor() {
    this.x = START.x; this.y = START.y;
    this.vx = 0; this.vy = 0;
    this.heading = -Math.PI / 2;
    this.riding = false;
    this.sled = { x: SLED_START.x, y: SLED_START.y, heading: -Math.PI / 2 };
    this.stride = 0;
    this.waypoint = null;
  }
  get speed() { return Math.hypot(this.vx, this.vy); }
  nearSled() { return Math.hypot(this.x - this.sled.x, this.y - this.sled.y) < 120; }
  toggleSled() {
    if (this.riding) {
      this.riding = false;
      this.sled.x = this.x; this.sled.y = this.y; this.sled.heading = this.heading;
      this.x += 46;
      return "off";
    }
    if (this.nearSled()) {
      this.riding = true;
      this.x = this.sled.x; this.y = this.sled.y;
      return "on";
    }
    return null;
  }
  // move: {x,y} desired direction (screen-relative), sprint bool.
  step(dt, move, sprint) {
    const thin = iceThickness(this.x, this.y) < 40;
    let top = this.riding ? 252 : sprint ? 152 : 106;
    if (thin && !this.riding) top *= 0.72;      // rotten ice slows boots
    if (thin && this.riding) top *= 0.85;
    const accel = this.riding ? 2.1 : 5.2;
    const tx = move.x * top, ty = move.y * top;
    const blend = Math.min(1, dt * accel);
    this.vx += (tx - this.vx) * blend;
    this.vy += (ty - this.vy) * blend;
    this.x = Math.max(60, Math.min(WORLD.w - 60, this.x + this.vx * dt));
    this.y = Math.max(60, Math.min(WORLD.h - 60, this.y + this.vy * dt));
    if (this.speed > 14) {
      this.heading = Math.atan2(this.vy, this.vx);
      this.stride += dt * this.speed / 30;
    }
    if (this.riding) {
      this.sled.x = this.x; this.sled.y = this.y; this.sled.heading = this.heading;
    }
    if (this.waypoint && Math.hypot(this.x - this.waypoint.x, this.y - this.waypoint.y) < 60) {
      this.waypoint = null;
    }
  }
  // Herd pace multiplier: a riding scout pulls the column faster.
  herdPace() { return this.riding ? 1.34 : 1; }
}
