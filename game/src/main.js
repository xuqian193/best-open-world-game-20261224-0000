// TUSKLINE — scout the ice, the herd follows your line.
// Game loop and state: menu over a marching herd, six crossings,
// fork pricing, discovery, thaw pressure, receipt. Static files only.
import { Scout } from "./scout-and-sled.js";
import { Trail, makeHerd, stepHerd, countWithin, calvesSafe, herdCentre } from "./herd-follows-scout.js";
import { IceField } from "./ice-field.js";
import { Migration, priceFork } from "./crossings-tasks.js";
import { Input } from "./input.js";
import { IceAudio } from "./audio-wind-trumpet.js";
import { VIEW, makeCamera, drawWorld, toWorld } from "./render-ice-world.js";
import { drawHud, drawFullMap, drawMenu, drawReceipt, drawDiscoveryHero } from "./render-hud-map.js";
import { applyShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = VIEW.w; canvas.height = VIEW.h;

const audio = new IceAudio();
let G = null;

function newGame() {
  const scout = new Scout();
  const trail = new Trail();
  // Pre-lay the line south of camp so the column starts formed up.
  for (let y = 3980; y >= scout.y; y -= 24) trail.lay(scout.x - 60, y);
  trail.lay(scout.x, scout.y);
  return {
    mode: "menu",           // menu | play | map | pause | receipt
    scout, trail,
    herd: makeHerd(),
    ice: new IceField(),
    migration: new Migration(),
    cam: makeCamera(),
    spread: 0.35,
    spreadTarget: 0.35,
    banner: "", bannerUntil: 0,
    hero: "", heroUntil: 0,
    fork: null, forkUntil: 0, forkCooldownUntil: 0,
    routeVia: null,
    insideRing: 0,
    calvesSafe: 4,
    time: 0,
    lastCrunch: 0,
    shot: null,
  };
}
G = newGame();
window.__game = G;

function say(msg, seconds = 4.5) {
  G.banner = msg;
  G.bannerUntil = G.time + seconds;
}
function hero(msg) {
  G.hero = msg;
  G.heroUntil = G.time + 4.2;
}

const input = new Input(canvas, (action) => {
  audio.ensure();
  if (action === "confirm" && G.mode === "menu") startPlay();
  else if (action === "confirm" && G.mode === "receipt") restart();
  else if (action === "click") {
    if (G.mode === "menu") startPlay();
    else if (G.mode === "play" && input.click) {
      const wp = toWorld(G.cam, input.click.x, input.click.y);
      wp.x = Math.max(80, Math.min(5520, wp.x));
      wp.y = Math.max(80, Math.min(3920, wp.y));
      G.scout.waypoint = wp;
      say("Waypoint set — the line bends there", 2.4);
    } else if (G.mode === "map") G.mode = "play";
    else if (G.mode === "receipt") restart();
  }
  else if (action === "sled" && G.mode === "play") {
    const r = G.scout.toggleSled();
    if (r === "on") { say("ON THE SLED — scout the thick road, herd hurries"); audio.trumpet(); }
    else if (r === "off") say("On foot — lay the line where hooves can follow");
    else say("The sled is where you left it — walk back to it", 3);
  }
  else if (action === "spread" && G.mode === "play") {
    G.spreadTarget = G.spreadTarget > 0.6 ? 0.12 : 0.95;
    say(G.spreadTarget > 0.6
      ? "SPREAD WIDE — 18 share the plate, ice holds"
      : "BUNCHED — faster column, heavier ice", 3.4);
    audio.trumpet();
  }
  else if (action === "map") {
    if (G.mode === "play") G.mode = "map";
    else if (G.mode === "map") G.mode = "play";
    else if (G.mode === "receipt") restart();
  }
  else if (action === "pause") {
    if (G.mode === "play") G.mode = "pause";
    else if (G.mode === "pause" || G.mode === "map") G.mode = "play";
  }
  else if (action === "mute") say(audio.toggleMute() ? "Sound off" : "Sound on", 1.8);
  else if (action === "restart" && (G.mode === "play" || G.mode === "receipt" || G.mode === "pause")) restart();
  else if ((action === "fork-cut" || action === "fork-detour") && G.mode === "play" && G.fork && G.time < G.forkUntil) {
    chooseFork(action === "fork-detour");
  }
});

function restart() {
  const shot = G.shot;
  G = newGame(); G.shot = shot; window.__game = G;
  startPlay();
}
function startPlay() {
  G.mode = "play";
  say("Walk north — the herd treads your red line", 5);
  audio.trumpet();
}

function chooseFork(detour) {
  G.migration.forksChosen++;
  G.routeVia = detour ? G.fork.detour.via : null;
  say(detour
    ? `THICK-ICE ROAD — ${G.fork.detour.dist} m, worst ice ${G.fork.detour.worst}%`
    : `THE CUT — ${G.fork.cut.dist} m, worst ice ${G.fork.cut.worst}%, spread them wide`, 5);
  if (!detour) G.spreadTarget = 0.95;
  G.fork = null; G.forkUntil = 0;
  G.forkCooldownUntil = G.time + 18;
  audio.chime();
}

function step(dt) {
  if (G.shot) return;
  if (G.mode === "map" || G.mode === "pause" || G.mode === "receipt") return;
  G.time += dt;
  const { scout, herd, ice, migration, trail } = G;
  // Menu: herd idles in a slow circle behind the panel (attract mode).
  if (G.mode === "menu") {
    scout.x += Math.cos(G.time * 0.16) * 26 * dt;
    scout.y += Math.sin(G.time * 0.16) * 20 * dt;
    scout.heading = Math.atan2(Math.cos(G.time * 0.16), -Math.sin(G.time * 0.16));
    trail.lay(scout.x, scout.y);
    stepHerd(herd, trail, dt, 0.5, ice.holes, 0.55);
    updateCamera(dt);
    return;
  }
  if (G.mode !== "play") return;

  let move = input.moveVector();
  if ((move.x !== 0 || move.y !== 0) && scout.waypoint) scout.waypoint = null;
  if (move.x === 0 && move.y === 0 && scout.waypoint) {
    const dx = scout.waypoint.x - scout.x, dy = scout.waypoint.y - scout.y;
    const len = Math.hypot(dx, dy) || 1;
    move = { x: dx / len, y: dy / len };
  }
  const beforeX = scout.x, beforeY = scout.y;
  scout.step(dt, move, input.sprint);
  migration.distanceWalked += Math.hypot(scout.x - beforeX, scout.y - beforeY);
  trail.lay(scout.x, scout.y);
  if (scout.speed > 60 && G.time - G.lastCrunch > 0.34) {
    G.lastCrunch = G.time;
    if (!scout.riding) audio.crunch();
  }

  G.spread += (G.spreadTarget - G.spread) * Math.min(1, dt * 1.8);
  stepHerd(herd, trail, dt, G.spread, ice.holes, scout.herdPace());

  // Thaw front: faster on later days, always behind a well-led herd.
  const thawSpeed = 10 + migration.crossing * 2.6;
  const events = ice.step(dt, herd, thawSpeed);
  for (const e of events) {
    if (e.type === "crack") { say("ICE CRACKING under the column — press F, spread them!", 4); audio.crack(); }
    if (e.type === "break") {
      say("PLATE BROKEN — the herd skirts the hole, calves kept clear", 5);
      audio.breakIce(); audio.trumpet();
      for (const m of herd) if (m.calf && Math.hypot(m.x - e.x, m.y - e.y) < 190) m.soaked = Math.min(1, m.soaked + 0.34);
    }
  }
  // Thaw catches the tail: stamina drains, trumpet warning.
  const tail = Math.max(...herd.map((m) => m.y));
  if (tail > ice.thawY - 120) {
    for (const m of herd) if (m.y > ice.thawY - 160) m.stamina = Math.max(8, m.stamina - dt * 2.4);
    if (G.time > (G.thawWarnedUntil || 0)) {
      G.thawWarnedUntil = G.time + 14;
      say("THAW AT THE TAIL — bunch them and move, or ride ahead", 4.5);
      audio.trumpet();
    }
  }

  const found = migration.check(scout, herd, G.time, dt);
  for (const e of found) {
    if (e.type === "crossing") {
      hero(`${e.name.toUpperCase()} — ${migration.crossing}/6`);
      say(`${e.inside} through the ring. Next crossing marked gold`, 5.5);
      audio.gate(); audio.trumpet();
      G.routeVia = null;
      if (migration.finished) { G.mode = "receipt"; }
    } else if (e.type === "landmark") {
      hero(`${e.name.toUpperCase()} FOUND — ${e.count}/12`);
      say(`Charted on the migration map · ${e.count} of 12 landmarks`, 4);
      audio.chime();
    } else if (e.type === "forage") {
      say("FORAGE — the herd feeds, stamina restored", 3.6);
      audio.chime();
    }
  }

  const target = migration.target;
  if (G.routeVia && Math.hypot(scout.x - G.routeVia.x, scout.y - G.routeVia.y) < 200) {
    G.routeVia = null;
    say("Thick-ice road joined — now straight for the ring", 3.4);
  }
  G.insideRing = target ? migration.enteredRing.size : 18;
  G.calvesSafe = calvesSafe(herd);

  // Fork pricing when a real choice is near: target far, cut is thin.
  if (target && G.time > G.forkCooldownUntil && !G.fork) {
    const d = Math.hypot(scout.x - target.x, scout.y - target.y);
    if (d > 620) {
      const fork = priceFork(scout, target);
      if (fork.cut.worst < 58 && fork.detour.mean > fork.cut.mean + 4) {
        G.fork = fork;
        G.forkUntil = G.time + 11;
        say("Fork ahead — 1 the cut, 2 the thick-ice road", 4);
      } else {
        G.forkCooldownUntil = G.time + 12;
      }
    }
  }
  if (G.fork && G.time >= G.forkUntil) { G.fork = null; G.forkCooldownUntil = G.time + 20; }

  if (target && migration.enteredRing.size > 0 &&
      migration.enteredRing.size < target.need &&
      Math.hypot(scout.x - target.x, scout.y - target.y) < 560 &&
      G.time > (G.ringHintUntil || 0)) {
    G.ringHintUntil = G.time + 20;
    say("Keep walking through — the tail streams after your line", 4.5);
  }
  updateCamera(dt);
}

function updateCamera(dt) {
  const centre = herdCentre(G.herd);
  // Frame scout + front of herd; look toward the target a little.
  let tx = G.scout.x * 0.62 + centre.x * 0.38;
  let ty = G.scout.y * 0.62 + centre.y * 0.38;
  const target = G.migration.target;
  if (target && G.mode === "play") {
    tx += Math.max(-170, Math.min(170, (target.x - G.scout.x) * 0.12));
    ty += Math.max(-150, Math.min(150, (target.y - G.scout.y) * 0.12));
  }
  const blend = Math.min(1, dt * 2.4);
  G.cam.x += (tx - G.cam.x) * blend;
  G.cam.y += (ty - G.cam.y) * blend;
  G.cam.zoom += ((G.scout.riding ? 0.64 : 0.72) - G.cam.zoom) * Math.min(1, dt * 1.6);
}

function frame(nowMs) {
  const now = nowMs / 1000;
  if (!G.lastMs) G.lastMs = nowMs;
  let dt = Math.min(0.05, (nowMs - G.lastMs) / 1000);
  G.lastMs = nowMs;
  if (G.shotFrozen) dt = 0;
  step(dt);
  drawWorld(ctx, G, G.shot ? G.shotTime : G.time);
  if (G.mode === "menu") drawMenu(ctx, G, now);
  else {
    drawHud(ctx, G, G.time);
    drawDiscoveryHero(ctx, G, G.time);
    if (G.mode === "map") drawFullMap(ctx, G);
    if (G.mode === "pause") {
      ctx.fillStyle = "rgba(18,44,62,0.55)"; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
      ctx.font = '800 72px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = "#fffaf0"; ctx.textAlign = "center";
      ctx.fillText("PAUSED ON THE ICE", 640, 390);
      ctx.font = '700 27px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText("P resume · WASD walk · E sled · F spread · M map", 640, 448);
    }
    if (G.mode === "receipt") {
      drawReceipt(ctx, G, G.ice.breaks === 0 ? "CLEAN ICE" : G.calvesSafe === 4 ? "HERD THROUGH" : "THROUGH, SOAKED");
    }
  }
  requestAnimationFrame(frame);
}

// Seeded screenshot states (?shot=cover|map|discovery|fork) drive the
// real simulation into a mid-migration moment, then freeze it.
const params = new URLSearchParams(location.search);
if (params.has("shot")) {
  applyShot(G, params.get("shot"), { say, hero });
  G.shot = params.get("shot");
  window.__game = G;
  window.__shotReady = true;
}
requestAnimationFrame(frame);
