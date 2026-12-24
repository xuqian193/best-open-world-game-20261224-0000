// Keyboard and mouse: WASD/arrows walk, Shift hurry, E sled, F spread
// or bunch the herd, M migration map, P pause, N mute, R restart.
// Click sets a waypoint the scout walks toward; any key cancels it.
export class Input {
  constructor(canvas, onAction) {
    this.keys = new Set();
    this.onAction = onAction;
    this.click = null;
    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (!e.repeat) {
        if (k === "e") onAction("sled");
        if (k === "f") onAction("spread");
        if (k === "m") onAction("map");
        if (k === "p" || k === "escape") onAction("pause");
        if (k === "n") onAction("mute");
        if (k === "r") onAction("restart");
        if (k === "enter" || k === " ") onAction("confirm");
        if (k === "1") onAction("fork-cut");
        if (k === "2") onAction("fork-detour");
      }
      this.keys.add(k);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener("blur", () => this.keys.clear());
    canvas.addEventListener("pointerdown", (e) => {
      const r = canvas.getBoundingClientRect();
      this.click = {
        x: (e.clientX - r.left) * (canvas.width / r.width),
        y: (e.clientY - r.top) * (canvas.height / r.height),
      };
      onAction("click");
    });
  }
  moveVector() {
    let x = 0, y = 0;
    if (this.keys.has("a") || this.keys.has("arrowleft")) x -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) x += 1;
    if (this.keys.has("w") || this.keys.has("arrowup")) y -= 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) y += 1;
    const len = Math.hypot(x, y);
    return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }
  get sprint() { return this.keys.has("shift"); }
}
