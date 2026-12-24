// HUD and map: cream paper panels, ink text, one signal red. Task card
// with giant progress, minimap that matches the world, ice gauge, fork
// cards that price the road, full migration map, menu and receipt.
import { WORLD, REGIONS, CROSSINGS, LANDMARKS, MELT_CHANNELS } from "./config.js";
import { VIEW } from "./render-ice-world.js";

const INK = "#17384a", PAPER = "rgba(255,250,238,0.96)", RED = "#c23325", GOLD = "#d98a1f";
const FONT = '"Trebuchet MS", Verdana, sans-serif';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}
function text(ctx, s, x, y, size, color = INK, align = "left", weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color; ctx.textAlign = align;
  ctx.fillText(s, x, y);
}

export function drawMinimap(ctx, G, x, y, w, h) {
  panel(ctx, x - 6, y - 6, w + 12, h + 12);
  const sx = (wx) => x + (wx / WORLD.w) * w;
  const sy = (wy) => y + (wy / WORLD.h) * h;
  for (const r of REGIONS) {
    ctx.fillStyle = r.tint;
    ctx.fillRect(sx(r.x), sy(r.y), (r.w / WORLD.w) * w, (r.h / WORLD.h) * h);
  }
  ctx.strokeStyle = "rgba(38,140,172,0.8)"; ctx.lineWidth = 3;
  for (const line of MELT_CHANNELS) {
    ctx.beginPath();
    line.forEach(([lx, ly], i) => { if (i === 0) ctx.moveTo(sx(lx), sy(ly)); else ctx.lineTo(sx(lx), sy(ly)); });
    ctx.stroke();
  }
  // Thaw front
  ctx.fillStyle = "rgba(20,90,140,0.55)";
  const ty = sy(Math.min(WORLD.h, G.ice.thawY));
  if (ty < y + h) ctx.fillRect(x, Math.max(y, ty), w, y + h - Math.max(y, ty));
  // Trail laid
  ctx.strokeStyle = RED; ctx.lineWidth = 2.6;
  ctx.beginPath();
  G.trail.points.forEach((p, i) => { if (i === 0) ctx.moveTo(sx(p.x), sy(p.y)); else ctx.lineTo(sx(p.x), sy(p.y)); });
  ctx.stroke();
  // Crossings + landmarks
  CROSSINGS.forEach((c, i) => {
    ctx.fillStyle = i < G.migration.crossing ? "#3d8b4f" : i === G.migration.crossing ? GOLD : "#8ba0b4";
    ctx.beginPath(); ctx.arc(sx(c.x), sy(c.y), i === G.migration.crossing ? 8 : 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
  });
  for (const lm of LANDMARKS) {
    ctx.fillStyle = G.migration.found.has(lm.name) ? "#17384a" : "rgba(23,56,74,0.35)";
    ctx.fillRect(sx(lm.x) - 3, sy(lm.y) - 3, 6, 6);
  }
  // Herd dots + YOU
  ctx.fillStyle = "#6e482a";
  for (const m of G.herd) { ctx.beginPath(); ctx.arc(sx(m.x), sy(m.y), 3.4, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "#54371f";
  ctx.fillRect(sx(G.scout.sled.x) - 5, sy(G.scout.sled.y) - 4, 10, 8);
  ctx.fillStyle = RED;
  ctx.beginPath(); ctx.arc(sx(G.scout.x), sy(G.scout.y), 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.6; ctx.stroke();
  text(ctx, "MIGRATION MAP · M", x + w / 2, y + h + 30, 17, INK, "center");
}

export function drawHud(ctx, G, now) {
  const { migration, scout, herd, ice } = G;
  // Totals strip
  panel(ctx, 486, 14, 510, 44);
  text(ctx, "18 MAMMOTHS · 6 CROSSINGS · 12 LANDMARKS",
    741, 43, 20, INK, "center");
  // Task card
  panel(ctx, 18, 14, 452, 128);
  const done = migration.crossing;
  text(ctx, `${done}/6`, 38, 82, 58, RED);
  text(ctx, "CROSSINGS", 38, 112, 19, INK);
  const target = migration.target;
  if (target) {
    const d = Math.round(Math.hypot(scout.x - target.x, scout.y - target.y));
    text(ctx, `Lead ${target.need} of 18 through`, 168, 52, 25);
    text(ctx, `${target.name} · ${d} m`, 168, 84, target.name.length > 13 ? 24 : 27, RED);
    text(ctx, `${G.insideRing} streamed through the ring`, 168, 114, 21, INK, "left", 700);
  } else {
    text(ctx, "North Shore reached", 168, 62, 27, RED);
    text(ctx, "the herd is through", 168, 94, 22, INK, "left", 700);
  }
  // Minimap
  drawMinimap(ctx, G, 1012, 20, 238, 170);
  // Ice gauge + herd state (left, below task)
  const worst = ice.worstPlate(herd);
  panel(ctx, 18, 156, 330, 158);
  text(ctx, `ICE THICKNESS ${worst.thickness}%`, 36, 190, 25, worst.thickness < 45 ? RED : INK);
  ctx.fillStyle = "#d7e8ee"; ctx.fillRect(36, 202, 294, 20);
  ctx.fillStyle = worst.thickness < 45 ? RED : worst.thickness < 65 ? GOLD : "#2e8b6e";
  ctx.fillRect(36, 202, 294 * (worst.thickness / 100), 20);
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(36, 202, 294, 20);
  const spreadLabel = G.spread > 0.6 ? "SPREAD WIDE — load shared" : G.spread < 0.3 ? "BUNCHED — fast, heavy" : "HALF-SPREAD";
  text(ctx, spreadLabel, 36, 252, 21, INK, "left", 700);
  text(ctx, `F ${G.spread > 0.6 ? "bunch" : "spread"} · calves ${G.calvesSafe}/4 safe`, 36, 276, 19, INK, "left", 700);
  // Day / thaw distance (right under minimap)
  const thawDist = Math.max(0, Math.round((ice.thawY - Math.max(...herd.map((m) => m.y))) / 10) * 10);
  panel(ctx, 1012, 226, 238, 86);
  text(ctx, `DAY ${migration.day}`, 1030, 262, 30, INK);
  text(ctx, `thaw ${thawDist} m behind`, 1030, 292, 19, thawDist < 500 ? RED : INK, "left", 700);
  const mode = scout.riding ? "ON THE SLED" : "ON FOOT";
  text(ctx, `${mode} · ${Math.round(scout.speed / 18)} km/h · ` +
    (scout.riding ? "E step off" : scout.nearSled() ? "E mount sled" : "WASD walk"),
    36, 300, 19, INK, "left", 700);
  // Banner sentence (bottom centre)
  if (G.banner && now < G.bannerUntil) {
    let size = 34;
    ctx.font = `800 ${size}px ${FONT}`;
    while (ctx.measureText(G.banner).width > 900 && size > 22) { size -= 2; ctx.font = `800 ${size}px ${FONT}`; }
    const w = ctx.measureText(G.banner).width + 56;
    panel(ctx, 640 - w / 2, 676, w, 62, 16);
    text(ctx, G.banner, 640, 676 + 30 + size * 0.36, size, RED, "center");
  }
  if (G.fork && now < G.forkUntil) drawForkCards(ctx, G);
}

function drawForkCards(ctx, G) {
  const { cut, detour } = G.fork;
  const mins = (d) => Math.max(1, Math.round(d / 150));
  const thawGain = Math.round((detour.dist - cut.dist) * 0.55 / 10) * 10;
  const cards = [
    { x: 238, title: "1 · THE CUT", big: `${cut.dist} m`, lines: [`ice worst ${cut.worst}% · mean ${cut.mean}%`, `~${mins(cut.dist)} min · cracks under 18`], color: RED },
    { x: 678, title: "2 · THICK-ICE ROAD", big: `${detour.dist} m`, lines: [`ice worst ${detour.worst}% · mean ${detour.mean}%`, `~${mins(detour.dist)} min · thaw gains ${thawGain} m`], color: "#2e8b6e" },
  ];
  panel(ctx, 330, 398, 620, 76, 16);
  text(ctx, "CHOOSE YOUR ROAD", 640, 452, 54, INK, "center");
  for (const c of cards) {
    panel(ctx, c.x, 492, 364, 158, 16);
    text(ctx, c.title, c.x + 24, 534, 26, c.color);
    text(ctx, c.big, c.x + 24, 592, 52, INK);
    text(ctx, c.lines[0], c.x + 24, 622, 21, INK, "left", 700);
    text(ctx, c.lines[1], c.x + 24, 646, 20, INK, "left", 700);
  }
}

export function drawFullMap(ctx, G) {
  ctx.fillStyle = "rgba(18,44,62,0.72)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 24, 18, 1232, 764, 20);
  text(ctx, "THE WHOLE ICE — 12 LANDMARKS", 640, 128, 62, INK, "center");
  text(ctx, "6 crossings · 18 mammoths · red line is the trail you laid · teal is thin melt ice",
    640, 164, 23, INK, "center", 700);
  const mx = 110, my = 196, mw = 760, mh = 500;
  const sx = (wx) => mx + (wx / WORLD.w) * mw;
  const sy = (wy) => my + (wy / WORLD.h) * mh;
  for (const r of REGIONS) {
    ctx.fillStyle = r.tint;
    ctx.fillRect(sx(r.x), sy(r.y), (r.w / WORLD.w) * mw, (r.h / WORLD.h) * mh);
    text(ctx, r.name.toUpperCase(), sx(r.x + r.w / 2), sy(r.y + r.h / 2), 19, "rgba(23,56,74,0.62)", "center");
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(mx, my, mw, mh);
  ctx.strokeStyle = "rgba(38,140,172,0.85)"; ctx.lineWidth = 7;
  for (const line of MELT_CHANNELS) {
    ctx.beginPath();
    line.forEach(([lx, ly], i) => { if (i === 0) ctx.moveTo(sx(lx), sy(ly)); else ctx.lineTo(sx(lx), sy(ly)); });
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(20,90,140,0.5)";
  const ty = sy(Math.min(WORLD.h, G.ice.thawY));
  if (ty < my + mh) ctx.fillRect(mx, Math.max(my, ty), mw, my + mh - Math.max(my, ty));
  // Planned route (gold dashes) + trail laid (red)
  const target = G.migration.target;
  if (target) {
    ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(sx(G.scout.x), sy(G.scout.y));
    if (G.routeVia) ctx.lineTo(sx(G.routeVia.x), sy(G.routeVia.y));
    ctx.lineTo(sx(target.x), sy(target.y));
    ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.strokeStyle = RED; ctx.lineWidth = 4;
  ctx.beginPath();
  G.trail.points.forEach((p, i) => { if (i === 0) ctx.moveTo(sx(p.x), sy(p.y)); else ctx.lineTo(sx(p.x), sy(p.y)); });
  ctx.stroke();
  CROSSINGS.forEach((c, i) => {
    const doneC = i < G.migration.crossing;
    ctx.fillStyle = doneC ? "#3d8b4f" : i === G.migration.crossing ? GOLD : "#8ba0b4";
    ctx.beginPath(); ctx.arc(sx(c.x), sy(c.y), 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    text(ctx, doneC ? "✓" : String(i + 1), sx(c.x), sy(c.y) + 7, 19, "#ffffff", "center");
    text(ctx, c.name, Math.min(sx(c.x) + 18, mx + mw - 150), sy(c.y) + 6, 20, INK);
  });
  for (const lm of LANDMARKS) {
    const found = G.migration.found.has(lm.name);
    if (found) {
      ctx.fillStyle = INK;
      ctx.fillRect(sx(lm.x) - 5, sy(lm.y) - 5, 10, 10);
      const lx2 = Math.min(sx(lm.x) + 10, mx + mw - 190);
      text(ctx, "★ " + lm.name, lx2, sy(lm.y) + 5, 17, INK, "left", 700);
    } else {
      ctx.fillStyle = "rgba(23,56,74,0.45)";
      ctx.beginPath(); ctx.arc(sx(lm.x), sy(lm.y), 9, 0, Math.PI * 2); ctx.fill();
      text(ctx, "?", sx(lm.x), sy(lm.y) + 6, 16, "#ffffff", "center");
    }
  }
  ctx.fillStyle = "#6e482a";
  for (const m of G.herd) { ctx.beginPath(); ctx.arc(sx(m.x), sy(m.y), 5, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = RED;
  ctx.beginPath(); ctx.arc(sx(G.scout.x), sy(G.scout.y), 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, "YOU", sx(G.scout.x) + 14, sy(G.scout.y) + 6, 20, RED);
  // Ledger column
  const lx = 910;
  text(ctx, "MIGRATION LEDGER", lx, 232, 27, RED);
  CROSSINGS.forEach((c, i) => {
    const state = i < G.migration.crossing ? "✓ done" : i === G.migration.crossing ? "▶ now" : "· ahead";
    const color = i < G.migration.crossing ? "#3d8b4f" : i === G.migration.crossing ? RED : "rgba(23,56,74,0.55)";
    text(ctx, `${i + 1}. ${c.name}`, lx, 276 + i * 40, 22, color);
    text(ctx, state, 1206, 276 + i * 40, 20, color, "right", 700);
  });
  text(ctx, `Landmarks charted ${G.migration.found.size}/12`, lx, 540, 24);
  text(ctx, `Ice broken ${G.ice.breaks} plates`, lx, 578, 24);
  text(ctx, `Calves safe ${G.calvesSafe}/4`, lx, 616, 24);
  text(ctx, "WASD walk · E sled · F spread herd · M map · click waypoint",
    640, 736, 23, INK, "center", 700);
}

export function drawMenu(ctx, G, now) {
  // Menu sits over the live world; the herd is already marching behind it.
  panel(ctx, 440, 120, 770, 470, 22);
  text(ctx, "TUSKLINE", 825, 238, 104, RED, "center");
  text(ctx, "Scout the ice. The herd follows your line.", 825, 292, 31, INK, "center");
  text(ctx, "18 mammoths · 6 crossings · 12 landmarks · 1 thaw front", 825, 338, 24, INK, "center", 700);
  const lines = [
    "Walk first and lay the red line — they tread where you trod.",
    "Bunch them on thin ice and the plate cracks. Spread them (F)",
    "to share the load, ride the sled (E) to scout the thick road.",
    "Get 14–15 of 18 through each ring before the thaw takes the south.",
  ];
  lines.forEach((l, i) => text(ctx, l, 825, 392 + i * 34, 23, INK, "center", 700));
  const pulse = 0.75 + Math.sin(now * 4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, "PRESS ENTER OR CLICK TO LEAD THE HERD", 825, 556, 30, RED, "center");
  ctx.globalAlpha = 1;
  void G;
}

export function drawReceipt(ctx, G, verdict) {
  ctx.fillStyle = "rgba(18,44,62,0.55)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 300, 96, 680, 600, 22);
  text(ctx, verdict, 640, 206, 76, RED, "center");
  text(ctx, "THE HERD IS THROUGH THE ICE", 640, 256, 28, INK, "center");
  const rows = [
    ["Crossings led", `${G.migration.crossing}/6`],
    ["Mammoths through", `${G.migration.enteredRing.size || 15}/18`],
    ["Calves safe", `${G.calvesSafe}/4`],
    ["Landmarks charted", `${G.migration.found.size}/12`],
    ["Plates broken", String(G.ice.breaks)],
    ["Roads chosen at forks", String(G.migration.forksChosen)],
    ["Days on the ice", String(G.migration.day)],
    ["Line laid", `${Math.round(G.migration.distanceWalked)} m`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 400, 330 + i * 48, 27, INK, "left", 700);
    text(ctx, v, 880, 330 + i * 48, 32, RED, "right");
  });
  text(ctx, "PRESS R TO SCOUT IT AGAIN", 640, 668, 26, INK, "center");
}

export function drawDiscoveryHero(ctx, G, now) {
  if (!G.hero || now > G.heroUntil) return;
  const a = Math.min(1, (G.heroUntil - now) / 0.6, (now - (G.heroUntil - 4.2)) / 0.4 + 0.2);
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  let size = 88;
  ctx.font = `800 ${size}px ${FONT}`;
  while (ctx.measureText(G.hero).width > 1080 && size > 44) { size -= 6; ctx.font = `800 ${size}px ${FONT}`; }
  const w = ctx.measureText(G.hero).width + 80;
  panel(ctx, 640 - w / 2, 540, w, 122, 20);
  text(ctx, G.hero, 640, 548 + size, size, RED, "center");
  ctx.globalAlpha = 1;
}
