// Rendering the ice plain: oblique camera, region tints, melt channels,
// the scout's red line, mammoths with hair and tusks, named landmarks
// big enough to pull you forward. All vector drawing, no image assets.
import { WORLD, REGIONS, LANDMARKS, MELT_CHANNELS, CAMPS } from "./config.js";

export const VIEW = { w: 1280, h: 800, squash: 0.8 };

export function makeCamera() { return { x: 900, y: 3300, zoom: 0.92 }; }

export function toScreen(cam, x, y) {
  return {
    x: (x - cam.x) * cam.zoom + VIEW.w / 2,
    y: (y - cam.y) * VIEW.squash * cam.zoom + VIEW.h * 0.54,
  };
}
export function toWorld(cam, sx, sy) {
  return {
    x: (sx - VIEW.w / 2) / cam.zoom + cam.x,
    y: (sy - VIEW.h * 0.54) / (VIEW.squash * cam.zoom) + cam.y,
  };
}

function hash(a, b) {
  let h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

function drawGround(ctx, cam, ice, now) {
  ctx.fillStyle = "#dceef3";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  for (const r of REGIONS) {
    const a = toScreen(cam, r.x, r.y), b = toScreen(cam, r.x + r.w, r.y + r.h);
    if (b.x < 0 || a.x > VIEW.w || b.y < 0 || a.y > VIEW.h) continue;
    ctx.fillStyle = r.tint;
    ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
  }
  // Snow plates and blue ice patches on a deterministic grid.
  const cell = 210;
  const x0 = Math.floor((cam.x - 900) / cell), x1 = Math.floor((cam.x + 900) / cell);
  const y0 = Math.floor((cam.y - 800) / cell), y1 = Math.floor((cam.y + 800) / cell);
  for (let gx = x0; gx <= x1; gx++) {
    for (let gy = y0; gy <= y1; gy++) {
      const h = hash(gx, gy);
      const p = toScreen(cam, gx * cell + h * 120, gy * cell + hash(gy, gx) * 120);
      if (p.x < -160 || p.x > VIEW.w + 160 || p.y < -120 || p.y > VIEW.h + 120) continue;
      if (h < 0.55) {
        ctx.fillStyle = h < 0.2 ? "rgba(255,255,255,0.55)" : "rgba(168,212,228,0.4)";
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, (60 + h * 130) * cam.zoom, (26 + h * 44) * cam.zoom, h * 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (h > 0.82) {
        // Pressure-ridge shards: tilted blue slabs.
        ctx.fillStyle = "#9fd0e4";
        for (let s = 0; s < 3; s++) {
          const sx = p.x + s * 26 * cam.zoom, sy = p.y + (s % 2) * 8;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + 16 * cam.zoom, sy - (30 + h * 26) * cam.zoom);
          ctx.lineTo(sx + 34 * cam.zoom, sy);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#c4e6f2";
        }
      }
    }
  }
  // Melt channels: teal ribbons where the ice runs thin.
  for (const line of MELT_CHANNELS) {
    for (const [width, color] of [[104, "rgba(64,160,184,0.22)"], [56, "rgba(38,140,172,0.42)"], [20, "rgba(120,205,226,0.7)"]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width * cam.zoom;
      ctx.lineJoin = "round"; ctx.lineCap = "round";
      ctx.beginPath();
      line.forEach(([x, y], i) => {
        const p = toScreen(cam, x, y);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }
  }
  // Thaw front: open water eating the south.
  const thaw = toScreen(cam, cam.x, ice.thawY);
  if (thaw.y < VIEW.h + 40) {
    const grad = ctx.createLinearGradient(0, thaw.y - 30, 0, VIEW.h);
    grad.addColorStop(0, "rgba(24,110,150,0.0)");
    grad.addColorStop(0.25, "rgba(24,110,150,0.55)");
    grad.addColorStop(1, "rgba(14,80,120,0.9)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, Math.max(0, thaw.y - 30), VIEW.w, VIEW.h);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 32) {
      const y = thaw.y + Math.sin(x / 90 + now * 1.6) * 7;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // World edge: the shore ridge.
  ctx.strokeStyle = "rgba(90,130,150,0.6)";
  ctx.lineWidth = 5;
  const tl = toScreen(cam, 0, 0), br = toScreen(cam, WORLD.w, WORLD.h);
  ctx.strokeRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
}

function drawCracks(ctx, cam, ice) {
  for (const hole of ice.holes) {
    const p = toScreen(cam, hole.x, hole.y);
    ctx.fillStyle = "#14506e";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, hole.r * cam.zoom, hole.r * 0.62 * cam.zoom, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 4; ctx.stroke();
  }
  for (const c of ice.cracks) {
    const p = toScreen(cam, c.x, c.y);
    const R = (46 + c.level * 120) * cam.zoom;
    ctx.strokeStyle = `rgba(18,58,84,${0.45 + c.level * 0.5})`;
    ctx.lineWidth = 2 + c.level * 3.4;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + hash(c.x, i) * 0.7;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(a) * R * 0.55, p.y + Math.sin(a) * R * 0.34);
      ctx.lineTo(p.x + Math.cos(a + 0.24) * R, p.y + Math.sin(a + 0.24) * R * 0.6);
      ctx.stroke();
    }
  }
}

function drawTrail(ctx, cam, trail, scout) {
  const pts = trail.points;
  if (pts.length < 2) return;
  ctx.strokeStyle = "rgba(216,52,36,0.9)";
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 13]);
  ctx.lineJoin = "round";
  ctx.beginPath();
  const from = Math.max(0, pts.length - 260);
  for (let i = from; i < pts.length; i++) {
    const p = toScreen(cam, pts[i].x, pts[i].y);
    if (i === from) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  const sp = toScreen(cam, scout.x, scout.y);
  ctx.lineTo(sp.x, sp.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function labelPlate(ctx, x, y, text, sub, scale = 1) {
  ctx.font = `800 ${Math.round(21 * scale)}px "Trebuchet MS", Verdana, sans-serif`;
  const w = ctx.measureText(text).width + 26;
  const h = sub ? 52 * scale : 34 * scale;
  ctx.fillStyle = "rgba(255,250,238,0.94)";
  ctx.strokeStyle = "#17384a"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h, w, h, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#17384a";
  ctx.textAlign = "center";
  ctx.fillText(text, x, y - h + 25 * scale);
  if (sub) {
    ctx.font = `700 ${Math.round(17 * scale)}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.fillStyle = "#b4372a";
    ctx.fillText(sub, x, y - 9 * scale);
  }
}

function drawLandmark(ctx, cam, lm, found, scout) {
  const p = toScreen(cam, lm.x, lm.y);
  if (p.x < -260 || p.x > VIEW.w + 260 || p.y < -300 || p.y > VIEW.h + 160) return;
  const z = cam.zoom;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(z, z);
  // Ground shadow
  ctx.fillStyle = "rgba(40,90,115,0.25)";
  ctx.beginPath(); ctx.ellipse(0, 6, 105, 24, 0, 0, Math.PI * 2); ctx.fill();
  if (lm.kind === "arch") {
    ctx.strokeStyle = "#e6d7ae"; ctx.lineWidth = 21; ctx.lineCap = "round";
    for (let i = 0; i < 5; i++) {
      const x = -88 + i * 44;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.quadraticCurveTo(x + 8, -150, x + 38, -178 + Math.abs(i - 2) * 18);
      ctx.stroke();
    }
    ctx.strokeStyle = "#c9b183"; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(-100, -150); ctx.quadraticCurveTo(0, -214, 100, -150); ctx.stroke();
  } else if (lm.kind === "tower" || lm.kind === "cathedral") {
    const tall = lm.kind === "cathedral" ? 300 : 205;
    ctx.fillStyle = "#7fc3de";
    ctx.beginPath();
    ctx.moveTo(-62, 0); ctx.lineTo(-30, -tall); ctx.lineTo(6, -tall - 44);
    ctx.lineTo(44, -tall + 30); ctx.lineTo(66, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#bfe6f4";
    ctx.beginPath();
    ctx.moveTo(-30, -tall); ctx.lineTo(6, -tall - 44); ctx.lineTo(20, -60); ctx.lineTo(-14, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e8f7fc";
    ctx.beginPath(); ctx.moveTo(-62, 0); ctx.lineTo(-30, -tall); ctx.lineTo(-6, -40); ctx.lineTo(-30, 0); ctx.closePath(); ctx.fill();
  } else if (lm.kind === "mast" || lm.kind === "hulk") {
    ctx.fillStyle = "#6e4a2f";
    ctx.beginPath();
    ctx.moveTo(-105, 0); ctx.lineTo(-78, -44); ctx.lineTo(80, -44); ctx.lineTo(108, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8a5f3a"; ctx.fillRect(-78, -58, 158, 16);
    ctx.strokeStyle = "#54371f"; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(-8, -52); ctx.lineTo(6, -215); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-66, -52); ctx.lineTo(-52, -150); ctx.stroke();
    ctx.fillStyle = "rgba(250,244,226,0.92)";
    ctx.beginPath();
    ctx.moveTo(8, -208); ctx.lineTo(74, -140); ctx.lineTo(10, -128); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c33d2c";
    ctx.beginPath(); ctx.moveTo(6, -215); ctx.lineTo(48, -202); ctx.lineTo(7, -190); ctx.closePath(); ctx.fill();
  } else if (lm.kind === "falls") {
    ctx.fillStyle = "#a9d8ea";
    for (let i = 0; i < 6; i++) {
      const x = -85 + i * 34, h = 120 + hash(i, 7) * 90;
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 13, -h); ctx.lineTo(x + 28, 0); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#e6f6fc";
    ctx.beginPath(); ctx.ellipse(0, 2, 115, 20, 0, 0, Math.PI * 2); ctx.fill();
  } else if (lm.kind === "tusks") {
    ctx.strokeStyle = "#efe3c2"; ctx.lineWidth = 13; ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const x = -80 + i * 52;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.quadraticCurveTo(x + 6, -86, x + 46, -104);
      ctx.stroke();
    }
    ctx.fillStyle = "#7a5636";
    ctx.beginPath(); ctx.ellipse(0, -8, 92, 30, 0, Math.PI, Math.PI * 2); ctx.fill();
  } else if (lm.kind === "camp") {
    for (const [x, s, c] of [[-72, 1, "#c33d2c"], [6, 1.25, "#e8e0c8"], [78, 0.9, "#2e7d8c"]]) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x - 52 * s, 0); ctx.lineTo(x, -86 * s); ctx.lineTo(x + 52 * s, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(20,40,55,0.85)";
      ctx.beginPath();
      ctx.moveTo(x - 15 * s, 0); ctx.lineTo(x, -40 * s); ctx.lineTo(x + 15 * s, 0); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#f2a33c";
    ctx.beginPath(); ctx.arc(6, -98, 9, 0, Math.PI * 2); ctx.fill();
  } else if (lm.kind === "mirror") {
    ctx.fillStyle = "rgba(140,215,238,0.85)";
    ctx.beginPath(); ctx.ellipse(0, 0, 128, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-70, -12); ctx.lineTo(30, -20); ctx.stroke();
  } else if (lm.kind === "comb") {
    ctx.fillStyle = "#5d7285";
    for (let i = 0; i < 5; i++) {
      const x = -84 + i * 42, h = 74 + (i % 3) * 38;
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 8, -h); ctx.lineTo(x + 30, -h + 12); ctx.lineTo(x + 34, 0);
      ctx.closePath(); ctx.fill();
    }
  } else { // cairn
    const rows = [[0, 0, 62], [0, -38, 48], [0, -70, 36], [0, -98, 24]];
    for (const [x, y, w] of rows) {
      ctx.fillStyle = "#66798c";
      ctx.beginPath(); ctx.ellipse(x, y - 12, w, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#8ba0b4";
      ctx.beginPath(); ctx.ellipse(x - w * 0.25, y - 20, w * 0.55, 13, -0.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#c33d2c";
    ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(44, -138); ctx.lineTo(0, -126); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#3c4c5c"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, -152); ctx.lineTo(0, -104); ctx.stroke();
  }
  ctx.restore();
  const dist = Math.round(Math.hypot(scout.x - lm.x, scout.y - lm.y));
  if (dist < 820) {
    const ly = Math.max(132, p.y - 190 * z);
    labelPlate(ctx, ly < 340 ? Math.min(p.x, 845) : p.x, ly, (found ? "★ " : "") + lm.name.toUpperCase(), found ? `${dist} m · charted` : `${dist} m`);
  }
}

export function drawMammoth(ctx, cam, m, now) {
  const p = toScreen(cam, m.x, m.y);
  if (p.x < -220 || p.x > VIEW.w + 220 || p.y < -220 || p.y > VIEW.h + 160) return;
  const size = (m.calf ? 0.58 : 1) * cam.zoom;
  const flip = Math.cos(m.heading) < 0 ? -1 : 1;
  const bob = Math.sin(m.phase * 2) * 3;
  ctx.save();
  ctx.translate(p.x, p.y + bob * size);
  ctx.scale(flip * size, size);
  // Shadow
  ctx.fillStyle = "rgba(40,90,115,0.3)";
  ctx.beginPath(); ctx.ellipse(0, 8, 88, 17, 0, 0, Math.PI * 2); ctx.fill();
  // Legs
  ctx.fillStyle = "#4c3421";
  const swing = Math.sin(m.phase * 2) * 13;
  for (const [lx, ph] of [[-52, 0], [-30, Math.PI], [38, Math.PI], [60, 0]]) {
    const off = Math.sin(m.phase * 2 + ph) * 13;
    ctx.fillRect(lx + off - 10, -46, 21, 50);
    ctx.fillStyle = "#3c2817";
    ctx.fillRect(lx + off - 12, -4, 26, 8);
    ctx.fillStyle = "#4c3421";
  }
  void swing;
  // Body with long hair skirt
  const bodyGrad = ctx.createLinearGradient(0, -140, 0, -30);
  bodyGrad.addColorStop(0, "#8a5f3a");
  bodyGrad.addColorStop(0.55, "#6e482a");
  bodyGrad.addColorStop(1, "#4e3018");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-86, -52);
  ctx.quadraticCurveTo(-92, -118, -38, -132);
  ctx.quadraticCurveTo(6, -150, 44, -128);   // shoulder hump
  ctx.quadraticCurveTo(88, -116, 86, -62);
  // hair skirt zigzag
  for (let x = 86; x > -86; x -= 17) {
    ctx.lineTo(x - 8, -34 - hash(x, m.rank) * 14);
    ctx.lineTo(x - 17, -52);
  }
  ctx.closePath(); ctx.fill();
  // Hair streaks
  ctx.strokeStyle = "rgba(46,28,14,0.38)"; ctx.lineWidth = 5;
  for (let i = 0; i < 5; i++) {
    const x = -58 + i * 27;
    ctx.beginPath();
    ctx.moveTo(x, -122 + hash(i, m.rank) * 18);
    ctx.quadraticCurveTo(x + 5, -84, x - 2, -46);
    ctx.stroke();
  }
  // Head
  ctx.fillStyle = "#7a5230";
  ctx.beginPath();
  ctx.ellipse(84, -96, 40, 44, 0.15, 0, Math.PI * 2); ctx.fill();
  // Ear
  ctx.fillStyle = "#5d3d20";
  ctx.beginPath(); ctx.ellipse(62, -104, 15, 20, 0.3, 0, Math.PI * 2); ctx.fill();
  // Trunk, swinging
  const sway = Math.sin(now * 1.7 + m.phase) * 9;
  ctx.strokeStyle = "#6e482a"; ctx.lineWidth = 19; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(112, -88);
  ctx.quadraticCurveTo(136, -52, 126 + sway, -14);
  ctx.stroke();
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(126 + sway, -14);
  ctx.quadraticCurveTo(120 + sway, 4, 104 + sway, 2);
  ctx.stroke();
  // Tusk: the great curve
  ctx.strokeStyle = "#f5ecd2"; ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(104, -66);
  ctx.quadraticCurveTo(158, -52, 164, -104);
  ctx.stroke();
  ctx.strokeStyle = "#e3d3a8"; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(96, -60);
  ctx.quadraticCurveTo(138, -40, 142, -82);
  ctx.stroke();
  // Eye
  ctx.fillStyle = "#1d1208";
  ctx.beginPath(); ctx.arc(92, -108, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(94, -110, 1.8, 0, Math.PI * 2); ctx.fill();
  // Tail
  ctx.strokeStyle = "#4e3018"; ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-88, -96);
  ctx.quadraticCurveTo(-104, -64, -96 + sway * 0.5, -38);
  ctx.stroke();
  ctx.restore();
}

export function drawScout(ctx, cam, scout, now) {
  const p = toScreen(cam, scout.x, scout.y);
  const z = cam.zoom;
  const flip = Math.cos(scout.heading) < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(flip * z, z);
  ctx.fillStyle = "rgba(40,90,115,0.35)";
  ctx.beginPath(); ctx.ellipse(0, 5, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
  const stride = scout.riding ? 0 : Math.sin(scout.stride * 2.2) * 15;
  // Legs + boots
  ctx.strokeStyle = "#31465c"; ctx.lineWidth = 13; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(stride, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(-stride, -4); ctx.stroke();
  ctx.fillStyle = "#26313d";
  ctx.fillRect(stride - 4, -9, 20, 9);
  ctx.fillRect(-stride - 4, -9, 20, 9);
  // Red coat with fur trim
  const coat = ctx.createLinearGradient(0, -104, 0, -40);
  coat.addColorStop(0, "#e0483a"); coat.addColorStop(1, "#b62c20");
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-19, -40); ctx.lineTo(-15, -100); ctx.quadraticCurveTo(0, -110, 16, -100);
  ctx.lineTo(21, -40); ctx.quadraticCurveTo(0, -32, -19, -40);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fdf3dd";
  ctx.fillRect(-19, -46, 40, 8);
  ctx.fillRect(-3, -102, 7, 58);
  // Belt + pouch
  ctx.fillStyle = "#54371f"; ctx.fillRect(-17, -62, 36, 8);
  ctx.fillStyle = "#8a5f3a"; ctx.fillRect(8, -56, 15, 16);
  // Arms: one holds the sounding staff
  ctx.strokeStyle = "#c23325"; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(10, -92); ctx.lineTo(30, -64 + stride * 0.3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -92); ctx.lineTo(-26, -66 - stride * 0.3); ctx.stroke();
  ctx.strokeStyle = "#6e4a2f"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(34, -128); ctx.lineTo(38, -2); ctx.stroke();
  // Staff flag (signal red, matches the trail)
  ctx.fillStyle = "#e0483a";
  const wave = Math.sin(now * 6) * 4;
  ctx.beginPath();
  ctx.moveTo(34, -128); ctx.lineTo(72, -118 + wave); ctx.lineTo(34, -106);
  ctx.closePath(); ctx.fill();
  // Head, fur hat, scarf
  ctx.fillStyle = "#f0c297";
  ctx.beginPath(); ctx.arc(2, -116, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5d4630";
  ctx.beginPath(); ctx.ellipse(2, -128, 19, 12, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-17, -130, 38, 9);
  ctx.fillStyle = "#17384a";
  ctx.beginPath(); ctx.arc(9, -114, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#f2a33c"; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-8, -102);
  ctx.quadraticCurveTo(-34, -96 + wave, -46, -78 + wave * 1.6);
  ctx.stroke();
  ctx.restore();
  // YOU plate
  labelPlate(ctx, p.x, p.y - 148 * z, "YOU · SCOUT", null, 0.82);
}

export function drawSled(ctx, cam, sled, now) {
  const p = toScreen(cam, sled.x, sled.y);
  const z = cam.zoom;
  const flip = Math.cos(sled.heading) < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(flip * z, z);
  ctx.fillStyle = "rgba(40,90,115,0.3)";
  ctx.beginPath(); ctx.ellipse(0, 7, 92, 15, 0, 0, Math.PI * 2); ctx.fill();
  // Runners
  ctx.strokeStyle = "#54371f"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-88, 0); ctx.lineTo(78, 0); ctx.quadraticCurveTo(100, -2, 104, -18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-84, -14); ctx.lineTo(72, -14); ctx.stroke();
  // Slats + crates
  ctx.fillStyle = "#8a5f3a"; ctx.fillRect(-80, -30, 156, 15);
  ctx.fillStyle = "#a97a4c";
  for (let i = 0; i < 6; i++) ctx.fillRect(-76 + i * 26, -30, 19, 15);
  ctx.fillStyle = "#2e7d8c"; ctx.fillRect(-72, -62, 46, 32);
  ctx.fillStyle = "#c9a24d"; ctx.fillRect(-20, -56, 38, 26);
  ctx.strokeStyle = "rgba(20,40,55,0.6)"; ctx.lineWidth = 3;
  ctx.strokeRect(-72, -62, 46, 32); ctx.strokeRect(-20, -56, 38, 26);
  // Mast + sail
  ctx.strokeStyle = "#54371f"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(28, -28); ctx.lineTo(28, -168); ctx.stroke();
  const billow = Math.sin(now * 2.4) * 7;
  ctx.fillStyle = "#fdf3dd";
  ctx.beginPath();
  ctx.moveTo(30, -164);
  ctx.quadraticCurveTo(96 + billow, -118, 34, -66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e0483a";
  ctx.beginPath();
  ctx.moveTo(30, -164);
  ctx.quadraticCurveTo(74 + billow, -136, 33, -104);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawGate(ctx, cam, target, inside, need, now) {
  if (!target) return;
  const p = toScreen(cam, target.x, target.y);
  const R = 540 * cam.zoom;
  ctx.strokeStyle = "rgba(242,163,60,0.95)";
  ctx.lineWidth = 6;
  ctx.setLineDash([26, 18]);
  ctx.lineDashOffset = -now * 40;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, R, R * VIEW.squash, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Gate flags
  for (const side of [-1, 1]) {
    const fx = p.x + side * 150 * cam.zoom, fy = p.y - 40 * cam.zoom;
    ctx.strokeStyle = "#54371f"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(fx, fy + 70 * cam.zoom); ctx.lineTo(fx, fy - 86 * cam.zoom); ctx.stroke();
    ctx.fillStyle = "#f2a33c";
    ctx.beginPath();
    ctx.moveTo(fx, fy - 86 * cam.zoom);
    ctx.lineTo(fx + side * 56 * cam.zoom, fy - 70 * cam.zoom);
    ctx.lineTo(fx, fy - 52 * cam.zoom);
    ctx.closePath(); ctx.fill();
  }
  labelPlate(ctx, Math.min(p.x - 30, 845), p.y - 150 * cam.zoom, target.name.toUpperCase(),
    `${inside}/${need} THROUGH THE RING`, 1.05);
}

export function drawWorld(ctx, G, now) {
  const { cam, ice, trail, scout, herd, migration } = G;
  drawGround(ctx, cam, ice, now);
  drawCracks(ctx, cam, ice);
  // Forage tufts
  for (const f of migration.forageLeft) {
    if (f.eaten) continue;
    const p = toScreen(cam, f.x, f.y);
    if (p.x < -80 || p.x > VIEW.w + 80 || p.y < -80 || p.y > VIEW.h + 80) continue;
    ctx.strokeStyle = "#7d9b4a"; ctx.lineWidth = 5; ctx.lineCap = "round";
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(p.x + i * 9 * cam.zoom, p.y);
      ctx.quadraticCurveTo(p.x + i * 13 * cam.zoom, p.y - 30 * cam.zoom, p.x + i * 17 * cam.zoom, p.y - 44 * cam.zoom);
      ctx.stroke();
    }
    if (Math.hypot(G.scout.x - f.x, G.scout.y - f.y) < 620) labelPlate(ctx, p.x, p.y - 58 * cam.zoom, "FORAGE", null, 0.66);
  }
  // Rest camps: tents and a fire, so stamina has a visible home.
  for (const c of CAMPS) {
    const p = toScreen(cam, c.x, c.y);
    if (p.x < -160 || p.x > VIEW.w + 160 || p.y < -160 || p.y > VIEW.h + 120) continue;
    const z = cam.zoom;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(z, z);
    for (const [x, sc, col] of [[-58, 0.9, "#c33d2c"], [34, 1.05, "#e8e0c8"]]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x - 46 * sc, 0); ctx.lineTo(x, -76 * sc); ctx.lineTo(x + 46 * sc, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(20,40,55,0.85)";
      ctx.beginPath();
      ctx.moveTo(x - 13 * sc, 0); ctx.lineTo(x, -36 * sc); ctx.lineTo(x + 13 * sc, 0);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#f2a33c";
    ctx.beginPath(); ctx.arc(-6, -14, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e0483a";
    ctx.beginPath(); ctx.arc(-6, -20, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (Math.hypot(scout.x - c.x, scout.y - c.y) < 900) {
      labelPlate(ctx, p.x, p.y - 104 * z, c.name.toUpperCase(), "rest · stamina", 0.78);
    }
  }
  drawTrail(ctx, cam, trail, scout);
  if (scout.waypoint) {
    const p = toScreen(cam, scout.waypoint.x, scout.waypoint.y);
    ctx.strokeStyle = "#c23325"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x - 24, p.y); ctx.lineTo(p.x + 24, p.y);
    ctx.moveTo(p.x, p.y - 24); ctx.lineTo(p.x, p.y + 24);
    ctx.stroke();
  }
  // Route ribbon to target (gold, distinct from red trail laid)
  const target = migration.target;
  if (target && G.routeVia !== undefined) {
    ctx.strokeStyle = "rgba(242,163,60,0.85)";
    ctx.lineWidth = 7;
    ctx.setLineDash([4, 22]);
    ctx.lineCap = "round";
    ctx.beginPath();
    const a = toScreen(cam, scout.x, scout.y);
    ctx.moveTo(a.x, a.y);
    if (G.routeVia) {
      const v = toScreen(cam, G.routeVia.x, G.routeVia.y);
      ctx.lineTo(v.x, v.y);
    }
    const b = toScreen(cam, target.x, target.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Fork: both roads drawn on the ice, not just priced on cards.
  if (G.fork) {
    const a = toScreen(cam, scout.x, scout.y);
    const t = migration.target;
    if (t) {
      const b = toScreen(cam, t.x, t.y);
      ctx.lineWidth = 9; ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(216,52,36,0.75)"; ctx.setLineDash([22, 16]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      const v = toScreen(cam, G.fork.detour.via.x, G.fork.detour.via.y);
      ctx.strokeStyle = "rgba(46,139,110,0.8)";
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(v.x, v.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // Depth-sorted actors + landmarks
  const actors = [];
  for (const lm of LANDMARKS) actors.push({ y: lm.y, draw: () => drawLandmark(ctx, cam, lm, migration.found.has(lm.name), scout) });
  for (const m of herd) actors.push({ y: m.y, draw: () => drawMammoth(ctx, cam, m, now) });
  if (!scout.riding) actors.push({ y: scout.sled.y, draw: () => drawSled(ctx, cam, scout.sled, now) });
  if (scout.riding) actors.push({ y: scout.y - 1, draw: () => drawSled(ctx, cam, scout.sled, now) });
  actors.push({ y: scout.y, draw: () => drawScout(ctx, cam, scout, now) });
  actors.sort((a, b) => a.y - b.y);
  for (const a of actors) a.draw();
  drawGate(ctx, cam, target, G.insideRing || 0, target ? target.need : 0, now);
  // Named herd members: the matriarch and the last calf carry the story.
  for (const m of herd) {
    if (m.name !== "Old Mother Bruma" && m.name !== "Pip") continue;
    const p = toScreen(cam, m.x, m.y);
    if (p.x < 60 || p.x > VIEW.w - 60 || p.y < 90 || p.y > VIEW.h - 90) continue;
    labelPlate(ctx, Math.max(112, Math.min(1168, p.x)), p.y - (m.calf ? 92 : 158) * cam.zoom,
      m.calf ? "PIP · LAST CALF" : "OLD MOTHER BRUMA", null, 0.72);
  }
  // Falling snow
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 90; i++) {
    const x = (hash(i, 3) * VIEW.w + now * (26 + hash(i, 5) * 40)) % VIEW.w;
    const y = (hash(i, 7) * VIEW.h + now * (34 + hash(i, 11) * 46)) % VIEW.h;
    ctx.beginPath(); ctx.arc(x, y, 1.6 + hash(i, 13) * 2.2, 0, Math.PI * 2); ctx.fill();
  }
}
