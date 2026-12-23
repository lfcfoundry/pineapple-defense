/* Cannon (v2 design, docs/pineapple-defense-design-v2.md): the physics cannon shot. Tap and the pineapple fires the moment your finger lands, straight at that spot, fast and almost flat,
   at full power every time: no lock-on, no aim line, no distance or power to judge. It hits anything it meets on the way (swept check), knocks the penguin back up its lane, bounces off at
   about half speed, and a tumbling penguin knocks the next one (up to 6 in a chain, "x2!"). A faint ghost of the last shot stays for 1 s. Mechanics and feel only (never art or names) from
   Royal Smash by Cypher Games; see /mnt/project-files/pineapple-defense/shooting-research/SHOOTING-FEEL-RESEARCH-v2-2026.11.19.md. Hit pause and shake follow the game's own settings and Calm. */
var CN_ON = true, CN_CD = 0.35, CN_DECAY = 4.5, CN_CHAIN_MAX = 6;
var CN_DEFS = {
  classic: { name: 'Classic', speed: 2.2, grav: 0.9, bounce: 0.5, life: 0.6, push: 0.55, rb: 0.32, size: 1, blast: 0 },
  bounce: { name: 'Bouncer', speed: 2.2, grav: 0.5, bounce: 0.97, life: 1.3, push: 0.5, rb: 0.32, size: 1, blast: 0 },
  blast: { name: 'Blaster', speed: 1.9, grav: 0.9, bounce: 0.2, life: 0.25, push: 0.75, rb: 0.36, size: 1.25, blast: 1.7 },
  heavy: { name: 'Heavy', speed: 1.3, grav: 1.1, bounce: 0.85, life: 1.0, push: 1.1, rb: 0.52, size: 1.45, blast: 0 },
  dart: { name: 'Dart', speed: 3.8, grav: 0.15, bounce: 0.25, life: 0.4, push: 0.35, rb: 0.22, size: 0.75, blast: 0 }
};
var cnSnow = [], cnBalls = [], cnGhost = null, cnSlow = 0, cnWas = 1, cnFired = 0;   /* cnFired: how many balls were fired (the QA suite counts throws with it) */
function cnReset() { var i; cnPend = []; if (cnSlow > 0) { cnSlow = 0; timeScale = cnWas; } for (i = 0; i < cnBalls.length; i++) cnBalls[i].sh.dead = true; cnBalls = []; cnGhost = null; cnSnow = []; }
function cnBsize(y, ty) { var p = Math.max(0.05, Math.min(1, (y - hy) / (gy - hy))); return Math.min(slingGeom().ps * 0.92 * ty.size, psz(p) * 0.62 * ty.size); }
/* called by throwAt once the game's own checks (cooldown, cost, paused) have passed */
function cnLaunch(ox, oy, dx, dy, ty, kind) {
  var df = CN_DEFS[kind || 'classic'], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = Math.min(-0.05, dy / len), n = Math.hypot(ux, uy), V = df.speed * H;
  if (ty.splash) df = Object.assign({}, df, { blast: Math.max(df.blast, ty.splash), push: Math.max(df.push, 0.7) });   /* Lobber and Mega splash: knock everything near the hit */
  var sh = { ty: ty, s0: cnBsize(oy, ty), x0: ox, y0: oy, xE: ox, yE: oy, pEnd: 0.5, t: 0, T: 1e9, arc: 0, spin: (Math.random() < 0.5 ? -1 : 1) * 14, ph: 0, cheer: false, soft: false };
  shots.push(sh);
  cnBalls.push({ x: ox, y: oy, vx: ux / n * V, vy: uy / n * V, hit: [], life: null, hits: 0, chain: 0, ko: 0, nh: 0, sh: sh, pts: [], def: df, ty: ty });
}
/* a shot: the barrel turns to face it first (a few hundredths of a second), then fires from the real muzzle with a kick, flash and smoke */
var cnPend = [];
function cnFire(ox, oy, dx, dy, ty, kind, tp) {
  var g = cnGeom(), ax = tp ? tp.x : g.px + dx / (Math.hypot(dx, dy) || 1) * H, ay = tp ? tp.y : g.py + dy / (Math.hypot(dx, dy) || 1) * H, a = Math.atan2(ax - g.px, g.py - ay);
  S.cnA = Math.max(-1.2, Math.min(1.2, a));
  cnFired++; cnPend.push({ ox: ox, oy: oy, ax: ax, ay: ay, tp: !!tp, dx: dx, dy: dy, ty: ty, kind: kind, t: 0 });
}
function cnPendStep(dt) {
  var i, p, m, ux, uy, l, d, k = Math.min(1, dt * 34);
  for (i = 0; i < cnPend.length; i++) {
    p = cnPend[i]; p.t += dt; d = S.cnA - S.sa; S.sa += d * k;
    if (Math.abs(S.cnA - S.sa) < 0.035 || p.t > 0.09) {
      S.sa = S.cnA; m = p.exact ? { x: p.ox, y: p.oy } : cnMuzzle(S.sa);
      if (p.tp && !p.exact) { ux = p.ax - m.x; uy = p.ay - m.y; } else { ux = p.dx; uy = p.dy; }
      cnLaunch(m.x, m.y, ux, uy, p.ty, p.kind); cnPend.splice(i--, 1);
      S.rcl = 1; burst(m.x, m.y, 9, ['#fff3d0', '#ffd23f', '#ff8a3d']); burst(m.x, m.y - H * 0.01, 5, SNOW_COL);
    }
  }
  if (S.rcl > 0) S.rcl = Math.max(0, S.rcl - dt / 0.24);
}
function cnTumble(pg, vx, vy, ball, push) { pg.kp = vy / (gy - hy) * push; pg.kx = vx / (FW * sc(pg.p)) * push; pg.kb = ball; }   /* knock a penguin back up its lane (and sideways), in lane units */
function cnLast() { var i, n = Math.max(0, S.toSpawn - S.spawned); for (i = 0; i < penguins.length; i++) if (penguins[i].st === 'walk') n++; return n === 0 && !S.inBoss && S.mode === 'run'; }
function cnSlowmo() { if (cnSlow > 0 || calm) return; cnSlow = 0.175; cnWas = timeScale; timeScale = 0.35; }   /* about half a second of real time; counted in game time so it also ends when time is fast-forwarded */
function cnBounce(b, c, df) {
  var nx = b.x - c.x, ny = b.y - c.y, d = Math.hypot(nx, ny) || 1, dot;
  nx /= d; ny /= d; dot = b.vx * nx + b.vy * ny;
  if (dot < 0) { b.vx = (b.vx - 2 * dot * nx) * df.bounce; b.vy = (b.vy - 2 * dot * ny) * df.bounce; }
  burst(c.x, c.y, 10, SNOW_COL); if (b.life === null) b.life = df.life;
}
function cnBallStep(b, dt) {
  var k, h = dt / 2, i, pg, c, px0, py0, d, dx, dy, t, rb, sp, df = b.def, q, c2, ex, ey, el, bs = S.boss;
  for (k = 0; k < 2; k++) {
    px0 = b.x; py0 = b.y; b.vy += df.grav * H * h; b.x += b.vx * h; b.y += b.vy * h; rb = cnBsize(b.y, b.ty) * df.rb;
    dx = b.x - px0; dy = b.y - py0;
    for (i = cnSnow.length - 1; i >= 0; i--) { q = cnSnow[i]; c2 = cnSnowPos(q); if (Math.hypot(b.x - c2.x, b.y - c2.y) < c2.r + rb) { cnSnow.splice(i, 1); burst(c2.x, c2.y, 14, SNOW_COL); award(14); popText(c2.x, c2.y - c2.r * 2, 'Splat!', '#1d7fa8', 0); } }   /* a pineapple shoots a snowball down */
    if (bs && bossOpen(bs) && b.hit.indexOf(bs) < 0) {   /* a Champion: the shield and the dodge are the puzzle */
      c = penCenter(bs); t = (dx * dx + dy * dy) ? Math.max(0, Math.min(1, ((c.x - px0) * dx + (c.y - py0) * dy) / (dx * dx + dy * dy))) : 0;
      if (Math.hypot(px0 + dx * t - c.x, py0 + dy * t - c.y) < c.s * 0.42 + rb) { b.hit.push(bs); b.hits++; hitBoss(df.blast ? 2 : 1, c); cnBounce(b, c, df); }
    }
    for (i = 0; i < penguins.length; i++) {
      pg = penguins[i]; if (pg.st !== 'walk' || b.hit.indexOf(pg) >= 0) continue;
      c = penCenter(pg); t = (dx * dx + dy * dy) ? Math.max(0, Math.min(1, ((c.x - px0) * dx + (c.y - py0) * dy) / (dx * dx + dy * dy))) : 0;
      d = Math.hypot(px0 + dx * t - c.x, py0 + dy * t - c.y);
      if (d < c.s * 0.42 + rb) {
        b.hit.push(pg); b.hits++; b.nh++; sp = Math.hypot(b.vx, b.vy); curSrc = 2;
        hitPenguin(pg, c.x, c.y - c.s * 0.2);
        if (pg.st === 'hit') { b.ko++; cnTumble(pg, b.vx, b.vy, b, df.push); } else { pg.pop = 1; pg.p = Math.max(0.03, pg.p - 0.03); }
        if (df.blast) {   /* everything close to the impact is knocked outward */
          for (el = 0; el < penguins.length; el++) {
            q = penguins[el]; if (q === pg || q.st !== 'walk') continue; c2 = penCenter(q);
            if (Math.hypot(c2.x - c.x, c2.y - c.y) < c.s * df.blast) {
              ex = c2.x - c.x; ey = c2.y - c.y; d = Math.hypot(ex, ey) || 1; b.hit.push(q); b.nh++; hitPenguin(q, c2.x, c2.y - c2.s * 0.2);
              if (q.st === 'hit') { b.ko++; cnTumble(q, ex / d * sp * 0.6, ey / d * sp * 0.6 - sp * 0.15, b, df.push); } else { q.pop = 1; }
            }
          }
          burst(c.x, c.y, 18, PINE_COL); shakeAdd(0.25); popText(c.x, c.y - c.s * 0.9, 'Boom!', '#d4540a', 1);
        }
        cnBounce(b, c, df);
        if (cnLast()) cnSlowmo();
      }
    }
    if (b.life !== null) b.life -= h;
  }
  b.sh.x0 = b.sh.xE = b.x; b.sh.y0 = b.sh.yE = b.y; b.sh.s0 = cnBsize(b.y, b.ty); b.sh.pEnd = Math.max(0.05, Math.min(1, (b.y - hy) / (gy - hy)));
  if (b.pts.length < 40) b.pts.push({ x: b.x, y: b.y });
  return (b.life !== null && b.life <= 0) || b.y < hy - H * 0.12 || b.y > H * 1.05 || b.x < -W * 0.1 || b.x > W * 1.1;
}
function cnTumbleStep(dt) {
  var i, j, pg, q, c1, c2, sp, f = Math.exp(-CN_DECAY * dt), b;
  for (i = 0; i < penguins.length; i++) {
    pg = penguins[i]; if (pg.kp === undefined) continue;
    if (pg.st !== 'hit') { pg.kp = undefined; continue; }
    pg.p = Math.max(0.03, Math.min(0.95, pg.p + pg.kp * dt)); pg.xn = Math.max(-1.1, Math.min(1.1, pg.xn + pg.kx * dt)); pg.kp *= f; pg.kx *= f;
    sp = Math.hypot(pg.kp * (gy - hy), pg.kx * FW * sc(pg.p)); if (sp < H * 0.3) { pg.kp = undefined; continue; }
    b = pg.kb; if (!b || b.chain >= CN_CHAIN_MAX) continue;
    c1 = penCenter(pg);
    for (j = 0; j < penguins.length; j++) {
      q = penguins[j]; if (q === pg || q.st !== 'walk' || (q.knAt && S.t - q.knAt < 0.6)) continue;
      c2 = penCenter(q);
      if (Math.hypot(c1.x - c2.x, c1.y - c2.y) < (c1.s + c2.s) * 0.36) {
        q.knAt = S.t; b.chain++; b.nh++; curSrc = 2; hitPenguin(q, c2.x, c2.y - c2.s * 0.2);
        if (q.st === 'hit') { b.ko++; q.kp = pg.kp * 0.5; q.kx = pg.kx * 0.5; q.kb = b; } else { q.pop = 1; }
        popText(c2.x, c2.y - c2.s * 0.75, 'x' + (b.chain + 1) + '!', '#d4540a', 1); shakeAdd(0.08);
        if (cnLast()) cnSlowmo();
        if (b.chain >= CN_CHAIN_MAX) break;
      }
    }
  }
}
function cnStep(dt) {
  cnOutCheck(dt); cnSnowStep(dt); cnPendStep(dt);
  var i, b, hit;
  if (cnSlow > 0) { cnSlow -= dt; if (cnSlow <= 0) { cnSlow = 0; timeScale = cnWas; } }
  for (i = cnBalls.length - 1; i >= 0; i--) {
    b = cnBalls[i];
    if (cnBallStep(b, dt)) {
      b.sh.dead = true; cnBalls.splice(i, 1); hit = b.hits > 0;
      cnGhost = { pts: b.pts, t0: performance.now() };
      if (hit) { S.streak++; if (S.streak >= 3) award(1); if (S.streak >= 5) award(7); } else { S.streak = 0; burst(b.x, Math.min(b.y, H * 0.95), 5, PINE_COL); }
      if (b.nh >= 3) award(2);
      if (b.nh > S.maxSp) S.maxSp = b.nh;
      if (b.ko >= 4) { popText(Math.max(W * 0.3, Math.min(W * 0.7, b.x)), Math.max(H * 0.3, b.y), 'x' + b.ko + '! ' + (b.ko >= 6 ? 'Perfect!' : 'Great spot!'), '#d4540a', 1); shakeAdd(0.15); }
    }
  }
  cnTumbleStep(dt);
}
/* a short fading trail behind each pineapple and the faint ghost of the last shot's path (about 1 s), drawn on the game picture */
function cnDraw() {
  var g = ctx, i, j, b, n, a;
  cnSnowDraw();
  g.save(); g.lineCap = 'round'; g.strokeStyle = '#fff7e3';
  for (j = 0; j < cnBalls.length; j++) {
    b = cnBalls[j]; n = b.pts.length;
    for (i = Math.max(1, n - 5); i < n; i++) { g.beginPath(); g.moveTo(b.pts[i - 1].x, b.pts[i - 1].y); g.lineTo(b.pts[i].x, b.pts[i].y); g.lineWidth = Math.max(2, cnBsize(b.pts[i].y, b.ty) * 0.35 * (i - n + 6) / 5); g.globalAlpha = 0.35 * (i - n + 6) / 5; g.stroke(); }
  }
  if (cnGhost) {
    a = 1 - (performance.now() - cnGhost.t0) / 1000;
    if (a > 0 && !calm) { g.globalAlpha = a * 0.5; g.fillStyle = '#fff7e3'; g.strokeStyle = '#7a3a05'; g.lineWidth = 1.5; for (i = 0; i < cnGhost.pts.length; i += 2) { g.beginPath(); g.arc(cnGhost.pts[i].x, cnGhost.pts[i].y, Math.max(2.5, H * 0.008), 0, 6.2832); g.fill(); g.stroke(); } }
    else if (a <= 0) cnGhost = null;
  }
  g.restore();
}
/* tap: fire at the spot the finger landed on (never from below the slingshot or in the sky strip) */
function cnAim(x, y) { var g = cnGeom(), a = Math.atan2(x - g.px, g.py - y); S.sa = Math.max(-1.35, Math.min(1.35, a)); S.cnA = S.sa; }   /* the barrel turns to face where you tap; the ball leaves from the muzzle */
function cnTap(p) {
  var o = pouchPos();
  if (p.y > o.y - H * 0.02 || p.y < H * 0.1) return false;
  throwAt(o.x, o.y, p.x - o.x, p.y - o.y, 1.5, { x: p.x, y: p.y });
  return true;
}
/* swipe: fires once, along the line from where the finger landed to where it is now */
function cnSwipe(mp, d) {
  var o = pouchPos();
  throwAt(o.x, o.y, mp.x - d.sx, mp.y - d.sy, 1.5, null);
}

/* ---------- the cannon itself: a wheeled carriage and a barrel that turns to face the last tap ---------- */
var CN_SIZE = 0.72;   /* cannon and wheels drawn smaller than the old stand's measure (owner 2026.12.23) */
function cnGeom() { var s = slingGeom(), f = s.f * CN_SIZE; return { x: s.x, base: s.base, f: f, px: s.x, py: s.base - f * 0.26, L: f * 0.5 }; }
function cnMuzzle(a) { var g = cnGeom(); return { x: g.px + g.L * Math.sin(a), y: g.py - g.L * Math.cos(a) }; }
/* golden pineapple cannon (owner 2026.12.23): painted once into cached canvases, so it costs the same per frame as the old one */
function cnLeaf(len, wid, bend, dark, mid, light) {
  var g = ctx.createLinearGradient(0, -wid, 0, wid * 0.8), i;
  g.addColorStop(0, light); g.addColorStop(0.48, mid); g.addColorStop(0.52, dark); g.addColorStop(1, mid);
  function path() { ctx.beginPath(); ctx.moveTo(0, wid * 0.25); ctx.bezierCurveTo(len * 0.25, -wid * 1.15, len * 0.7, -wid * 0.85 - bend, len, -bend); ctx.bezierCurveTo(len * 0.7, wid * 0.25 - bend, len * 0.35, wid * 0.85, 0, wid * 0.25); ctx.closePath(); }
  ctx.save(); ctx.shadowColor = 'rgba(10,35,5,.45)'; ctx.shadowBlur = wid * 0.7; ctx.shadowOffsetY = wid * 0.35; path(); ctx.fillStyle = g; ctx.fill(); ctx.restore();
  ctx.save(); path(); ctx.clip();
  ctx.strokeStyle = 'rgba(225,255,170,.28)'; ctx.lineWidth = Math.max(0.5, wid * 0.05);
  for (i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(len * 0.04, wid * (0.25 - i * 0.14)); ctx.quadraticCurveTo(len * 0.5, -wid * (0.25 + i * 0.2), len * 0.96, -bend); ctx.stroke(); ctx.beginPath(); ctx.moveTo(len * 0.04, wid * (0.25 + i * 0.1)); ctx.quadraticCurveTo(len * 0.5, wid * (i * 0.17 - 0.2), len * 0.96, -bend); ctx.stroke(); }
  ctx.restore();
  path(); ctx.strokeStyle = 'rgba(14,44,8,.9)'; ctx.lineWidth = Math.max(0.8, wid * 0.08); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,255,190,.85)'; ctx.lineWidth = Math.max(0.6, wid * 0.07); ctx.beginPath(); ctx.moveTo(len * 0.08, 0); ctx.quadraticCurveTo(len * 0.5, -wid * 0.45, len * 0.9, -bend * 0.95); ctx.stroke();
}
function cnFrond(len, wid) { cnLeaf(len, wid * 1.05, wid * 0.3, '#1f5c12', '#3f9424', '#a6da52'); }
function cnGold(x0, x1) { var g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, '#6b4208'); g.addColorStop(0.18, '#d99a22'); g.addColorStop(0.32, '#fff3b8'); g.addColorStop(0.46, '#f0b838'); g.addColorStop(0.72, '#a86c10'); g.addColorStop(0.9, '#e2ab3a'); g.addColorStop(1, '#5a3605'); return g; }
function cnCarriage(g, front) {
  var f = g.f, w = Math.ceil(f * 1.6), h = Math.ceil(f * 0.66), k = Math.round(f);
  stamp((front ? 'cnF' : 'cnC') + k, g.x, g.base, w, h, w / 2, h - 2, function (ox, oy) {
    var r = f * 0.165, i, j, gr, lw = Math.max(1, f * 0.012), fr = [[-0.1, 0.62], [0.22, 0.6], [0.58, 0.54], [0.95, 0.46], [0.4, 0.42]];
    if (!front) {
      gr = ctx.createRadialGradient(ox, oy - f * 0.03, f * 0.05, ox, oy - f * 0.03, f * 0.55); gr.addColorStop(0, 'rgba(60,30,5,.5)'); gr.addColorStop(1, 'rgba(60,30,5,0)');
      ctx.save(); ctx.translate(ox, oy - f * 0.03); ctx.scale(1, 0.18); ctx.translate(-ox, -(oy - f * 0.03)); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(ox, oy - f * 0.03, f * 0.55, 0, 6.3); ctx.fill(); ctx.restore();
      for (i = -1; i <= 1; i += 2) for (j = 0; j < fr.length; j++) { ctx.save(); ctx.translate(ox + i * f * 0.1, oy - f * 0.07); ctx.scale(i, 1); ctx.rotate(-fr[j][0]); cnFrond(f * fr[j][1], f * 0.085); ctx.restore(); }
      function bed() { ctx.beginPath(); ctx.moveTo(ox - f * 0.36, oy - f * 0.035); ctx.lineTo(ox - f * 0.23, oy - f * 0.23); ctx.quadraticCurveTo(ox, oy - f * 0.2, ox + f * 0.23, oy - f * 0.23); ctx.lineTo(ox + f * 0.36, oy - f * 0.035); ctx.closePath(); }
      bed(); gr = ctx.createLinearGradient(0, oy - f * 0.23, 0, oy); gr.addColorStop(0, '#c9813f'); gr.addColorStop(0.45, '#8c4a1f'); gr.addColorStop(1, '#46200b'); ctx.fillStyle = gr; ctx.fill();
      ctx.save(); bed(); ctx.clip();
      for (i = 0; i < 22; i++) { var yy = oy - f * 0.23 + i * f * 0.0095; ctx.strokeStyle = i % 3 ? 'rgba(50,20,4,.32)' : 'rgba(255,205,140,.28)'; ctx.lineWidth = f * 0.004; ctx.beginPath(); ctx.moveTo(ox - f * 0.4, yy); ctx.bezierCurveTo(ox - f * 0.15, yy + Math.sin(i * 2.1) * f * 0.012, ox + f * 0.1, yy - Math.cos(i * 1.7) * f * 0.014, ox + f * 0.4, yy); ctx.stroke(); }
      ctx.restore(); bed(); ctx.strokeStyle = '#2a1204'; ctx.lineWidth = lw * 1.4; ctx.stroke();
      ctx.fillStyle = cnGold(ox - f * 0.36, ox + f * 0.36); ctx.fillRect(ox - f * 0.33, oy - f * 0.085, f * 0.66, f * 0.035); ctx.strokeStyle = '#4a2c04'; ctx.lineWidth = lw; ctx.strokeRect(ox - f * 0.33, oy - f * 0.085, f * 0.66, f * 0.035);
    }
    if (front) for (i = -1; i <= 1; i += 2) {
      var cx = ox + i * f * 0.34, cy = oy - r;
      ctx.save(); ctx.shadowColor = 'rgba(40,18,0,.55)'; ctx.shadowBlur = f * 0.05; ctx.shadowOffsetY = f * 0.02;
      gr = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.1, cx, cy, r); gr.addColorStop(0, '#e8a860'); gr.addColorStop(0.55, '#97521f'); gr.addColorStop(1, '#4a220a');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.3); ctx.fill(); ctx.restore();
      ctx.fillStyle = 'rgba(30,12,2,.6)'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.68, 0, 6.3); ctx.fill();
      for (j = 0; j < 8; j++) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(j * Math.PI / 4 + 0.2); gr = ctx.createLinearGradient(0, -r * 0.09, 0, r * 0.09); gr.addColorStop(0, '#f0bc78'); gr.addColorStop(1, '#7a3c12'); ctx.fillStyle = gr; ctx.fillRect(0, -r * 0.085, r * 0.72, r * 0.17); ctx.restore(); }
      gr = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r); gr.addColorStop(0, '#fff0b0'); gr.addColorStop(0.4, '#d89a24'); gr.addColorStop(0.7, '#7c4c08'); gr.addColorStop(1, '#e8b445');
      ctx.strokeStyle = gr; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.arc(cx, cy, r * 0.9, 0, 6.3); ctx.stroke(); ctx.lineWidth = r * 0.07; ctx.beginPath(); ctx.arc(cx, cy, r * 0.65, 0, 6.3); ctx.stroke();
      ctx.strokeStyle = '#2a1204'; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.3); ctx.stroke();
      for (j = 0; j < 8; j++) { var b = j * Math.PI / 4; ctx.fillStyle = '#fff3c0'; ctx.beginPath(); ctx.arc(cx + Math.cos(b) * r * 0.9, cy + Math.sin(b) * r * 0.9, r * 0.04, 0, 6.3); ctx.fill(); }
      gr = ctx.createRadialGradient(cx - r * 0.1, cy - r * 0.12, 0, cx, cy, r * 0.3); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.35, '#f3bd3c'); gr.addColorStop(1, '#6e4306'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, r * 0.27, 0, 6.3); ctx.fill(); ctx.stroke();
    }
    if (front) for (i = -1; i <= 1; i += 2) for (j = 0; j < 3; j++) { ctx.save(); ctx.translate(ox + i * f * 0.47, oy - f * 0.025); ctx.scale(i, 1); ctx.rotate(0.12 - j * 0.45); cnFrond(f * (0.27 - j * 0.02), f * 0.048); ctx.restore(); }
  });
}
function cnBarrel(g) {
  var f = g.f, L = g.L, w = Math.ceil(f * 0.9), h = Math.ceil(L + f * 0.58), k = Math.round(f);
  stamp('cnB' + k, 0, 0, w, h, w / 2, h - f * 0.22, function (ox, oy) {
    var rx = f * 0.215, top = oy - L, bot = oy + f * 0.17, i, j, gr, lw = Math.max(1, f * 0.012);
    function body() { ctx.beginPath(); ctx.moveTo(ox - rx * 0.7, top); ctx.bezierCurveTo(ox - rx * 1.38, oy - L * 0.62, ox - rx * 1.27, bot, ox, bot); ctx.bezierCurveTo(ox + rx * 1.27, bot, ox + rx * 1.38, oy - L * 0.62, ox + rx * 0.7, top); ctx.closePath(); }
    function leaf(dx, a, len, wd, c) { ctx.save(); ctx.translate(ox + dx, top + f * 0.035); ctx.rotate(a - Math.PI / 2); cnLeaf(len, wd, wd * 0.35, c[0], c[1], c[2]); ctx.restore(); }
    var back = ['#123f0d', '#2b6e1b', '#6fae34'], fore = ['#1f5c12', '#479c28', '#bfe865'];
    for (i = -3; i <= 3; i++) leaf(i * rx * 0.17, i * 0.3, f * (0.3 - Math.abs(i) * 0.018), f * 0.042, back);
    body(); ctx.fillStyle = '#7a4706'; ctx.fill();
    ctx.save(); body(); ctx.clip();
    /* the eyes: raised diamond scales wrapped round the fruit (narrower toward the sides), each lit from the upper left */
    var rows = 11, cols = 8, H = bot - top, ch = H / rows * 1.55;
    function px(u) { return ox + Math.sin(Math.max(-1.5708, Math.min(1.5708, u))) * rx * 1.14; }
    for (j = 0; j <= rows + 1; j++) for (i = -cols; i <= cols; i++) {
      var du = Math.PI / cols * 0.95, u = i * du + (j % 2 ? du / 2 : 0); if (Math.abs(u) > 1.75) continue;
      var y = top + j * H / rows, x = px(u), x0 = px(u - du / 2), x1 = px(u + du / 2), lit = Math.max(0, Math.cos(u + 0.55)) * (1 - Math.max(0, (y - top) / H - 0.35) * 0.55);
      gr = ctx.createRadialGradient(x - (x1 - x0) * 0.14, y - ch * 0.14, 0, x, y, ch * 0.56);
      gr.addColorStop(0, 'hsl(' + (46 + lit * 6) + ',100%,' + (48 + lit * 34) + '%)'); gr.addColorStop(0.6, 'hsl(' + (36 + lit * 6) + ',92%,' + (30 + lit * 26) + '%)'); gr.addColorStop(1, 'hsl(28,85%,' + (15 + lit * 14) + '%)');
      ctx.beginPath(); ctx.moveTo(x, y - ch / 2); ctx.quadraticCurveTo(x1, y - ch * 0.2, x1, y); ctx.quadraticCurveTo(x1, y + ch * 0.2, x, y + ch / 2); ctx.quadraticCurveTo(x0, y + ch * 0.2, x0, y); ctx.quadraticCurveTo(x0, y - ch * 0.2, x, y - ch / 2); ctx.closePath();
      ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = 'rgba(86,44,2,.75)'; ctx.lineWidth = lw * 0.8; ctx.stroke();
      ctx.fillStyle = 'rgba(92,52,8,.9)'; ctx.beginPath(); ctx.moveTo(x - (x1 - x0) * 0.09, y + ch * 0.05); ctx.lineTo(x, y - ch * 0.1); ctx.lineTo(x + (x1 - x0) * 0.09, y + ch * 0.05); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,248,200,' + (lit * 0.8).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(x - (x1 - x0) * 0.13, y - ch * 0.16, ch * 0.055, 0, 6.3); ctx.fill();
    }
    /* roundness: side shade, a soft gloss stripe and a warm bounce light along the right edge */
    gr = ctx.createLinearGradient(ox - rx * 1.14, 0, ox + rx * 1.14, 0); gr.addColorStop(0, 'rgba(60,25,0,.55)'); gr.addColorStop(0.18, 'rgba(60,25,0,0)'); gr.addColorStop(0.62, 'rgba(60,25,0,0)'); gr.addColorStop(0.92, 'rgba(70,28,0,.62)'); gr.addColorStop(1, 'rgba(255,190,90,.55)');
    ctx.fillStyle = gr; ctx.fillRect(ox - f * 0.45, top, f * 0.9, H);
    ctx.save(); ctx.translate(ox - rx * 0.48, oy - L * 0.5); ctx.scale(0.28, 1); gr = ctx.createRadialGradient(0, 0, 0, 0, 0, H * 0.4); gr.addColorStop(0, 'rgba(255,255,235,.55)'); gr.addColorStop(1, 'rgba(255,255,235,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, H * 0.4, 0, 6.3); ctx.fill(); ctx.restore();
    ctx.restore();
    body(); ctx.strokeStyle = '#3d2103'; ctx.lineWidth = lw * 1.5; ctx.stroke();
    /* gold band with rivets */
    var by = oy - L * 0.02, br = rx * 1.17, bh = f * 0.062;
    ctx.beginPath(); ctx.moveTo(ox - br, by - bh / 2); ctx.quadraticCurveTo(ox, by + bh * 0.25, ox + br, by - bh / 2); ctx.lineTo(ox + br * 0.98, by + bh / 2); ctx.quadraticCurveTo(ox, by + bh * 1.3, ox - br * 0.98, by + bh / 2); ctx.closePath();
    ctx.fillStyle = cnGold(ox - br, ox + br); ctx.fill(); ctx.strokeStyle = '#4a2c04'; ctx.lineWidth = lw; ctx.stroke();
    for (i = -2; i <= 2; i++) { var rvx = ox + i * br * 0.4, rvy = by + bh * 0.4 * (1 - i * i / 6); gr = ctx.createRadialGradient(rvx - bh * 0.08, rvy - bh * 0.08, 0, rvx, rvy, bh * 0.22); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(1, '#7c4c08'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(rvx, rvy, bh * 0.2, 0, 6.3); ctx.fill(); }
    /* gilded muzzle lip with a deep opening */
    var mr = rx * 0.82;
    ctx.fillStyle = cnGold(ox - mr, ox + mr); ctx.beginPath(); ctx.ellipse(ox, top + f * 0.022, mr, mr * 0.42, 0, 0, 6.3); ctx.fill(); ctx.strokeStyle = '#4a2c04'; ctx.lineWidth = lw; ctx.stroke();
    ctx.fillStyle = cnGold(ox + mr, ox - mr); ctx.beginPath(); ctx.ellipse(ox, top, mr, mr * 0.42, 0, 0, 6.3); ctx.fill(); ctx.stroke();
    gr = ctx.createRadialGradient(ox, top + mr * 0.14, 0, ox, top, mr * 0.75); gr.addColorStop(0, '#0d0602'); gr.addColorStop(0.7, '#2a1505'); gr.addColorStop(1, '#8a5a12'); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(ox, top, mr * 0.72, mr * 0.27, 0, 0, 6.3); ctx.fill(); ctx.stroke();
    /* crown leaves in front, hanging off the two sides of the lip */
    for (i = -1; i <= 1; i += 2) { leaf(i * mr * 0.95, i * 1.55, f * 0.2, f * 0.036, fore); leaf(i * mr * 0.9, i * 0.95, f * 0.22, f * 0.04, fore); leaf(i * mr * 0.85, i * 0.35, f * 0.16, f * 0.03, fore); }
  });
}
/* cannon effects: firing glow, sparks and smoke. Sprites are painted once; no new objects per frame. Calm turns them off. */
var cnShotAt = -1e9, cnRclWas = 0;
function cnNow() { return performance.now(); }
function cnCloud(f) {
  var k = 'cnCl' + Math.round(f), s = f * 0.6;
  if (!SPR[k]) stamp(k, -9999, -9999, s, s, s / 2, s / 2, function (ox, oy) { var i, g, P = [[0, 0.02, 0.34], [-0.19, 0.08, 0.23], [0.2, 0.06, 0.24], [-0.09, -0.17, 0.22], [0.13, -0.15, 0.21], [0.02, 0.19, 0.22]]; for (i = 0; i < P.length; i++) { var x = ox + P[i][0] * s, y = oy + P[i][1] * s, r = P[i][2] * s; g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r); g.addColorStop(0, 'rgba(238,233,226,1)'); g.addColorStop(0.55, 'rgba(176,164,152,.92)'); g.addColorStop(1, 'rgba(150,138,126,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); } });
  return SPR[k];
}
function cnSpr(key, w, h, fn) {
  var c = SPR[key], c0;
  if (!c) { c = document.createElement('canvas'); c.width = Math.ceil(w * DPR); c.height = Math.ceil(h * DPR); c0 = ctx; ctx = c.getContext('2d'); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); fn(w, h); ctx = c0; SPR[key] = c; }
  return c;
}
function cnPoly(cx, cy, pts, fill) { var i, a, n = pts.length; ctx.fillStyle = fill; ctx.beginPath(); for (i = 0; i < n; i++) { a = i / n * 6.2832; ctx.lineTo(cx + Math.cos(a) * pts[i], cy + Math.sin(a) * pts[i]); } ctx.closePath(); ctx.fill(); }
/* a tapered comet, head to the right: white-hot tip, gold body, orange tail fading out */
function cnComet(f) {
  return cnSpr('cnCm' + Math.round(f), f * 0.36, f * 0.1, function (w, h) {
    var y = h / 2, gr;
    function drop(x0, r, c0, c1, c2) { gr = ctx.createLinearGradient(x0, 0, w - h * 0.2, 0); gr.addColorStop(0, c0); gr.addColorStop(0.6, c1); gr.addColorStop(1, c2); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo(w * 0.75, y - r * 1.15, w - h * 0.5, y - r); ctx.arc(w - h * 0.5, y, r, -1.5708, 1.5708); ctx.quadraticCurveTo(w * 0.75, y + r * 1.15, x0, y); ctx.fill(); }
    drop(0, h * 0.46, 'rgba(255,60,0,0)', 'rgba(255,96,0,.8)', 'rgba(255,120,0,.95)');
    drop(w * 0.3, h * 0.27, 'rgba(255,190,30,0)', '#ffc21a', '#ffe066');
    drop(w * 0.62, h * 0.14, 'rgba(255,255,220,0)', '#fff6c8', '#ffffff');
  });
}
function cnStar(f) {
  return cnSpr('cnSt' + Math.round(f), f * 0.2, f * 0.2, function (w) {
    var c = w / 2, R = w / 2, gr = ctx.createRadialGradient(c, c, 0, c, c, R);
    gr.addColorStop(0, 'rgba(255,190,40,.8)'); gr.addColorStop(1, 'rgba(255,110,0,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, w, w);
    cnPoly(c, c, [R, R * 0.14, R * 0.75, R * 0.14, R, R * 0.14, R * 0.75, R * 0.14], '#ff9d00');
    cnPoly(c, c, [R * 0.72, R * 0.1, R * 0.52, R * 0.1, R * 0.72, R * 0.1, R * 0.52, R * 0.1], '#fff7c4');
  });
}
/* the flash at the muzzle: a ragged burst, longest straight ahead (to the right in the sprite) */
function cnFlash(f) {
  return cnSpr('cnFl' + Math.round(f), f * 0.9, f * 0.7, function (w, h) {
    var x = w * 0.36, y = h / 2, u = f * 0.5;
    function burst(k, L, fill) { var i, a, r, n = L.length; ctx.fillStyle = fill; ctx.beginPath(); for (i = 0; i < n * 2; i++) { a = i / n * 3.14159; r = u * k * (i % 2 ? 0.26 : L[i / 2]); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); }
    var L = [1.12, 0.62, 0.78, 0.4, 0.56, 0.3, 0.52, 0.42, 0.82, 0.58];
    burst(1, L, 'rgba(255,92,0,.92)'); burst(0.72, L, '#ffc414'); burst(0.45, L, '#fff1a0');
    var gr = ctx.createRadialGradient(x, y, 0, x, y, u * 0.3); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, 'rgba(255,255,230,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, u * 0.3, 0, 6.3); ctx.fill();
  });
}
/* bits blown out with the shot: golden pineapple eyes and slivers of leaf */
function cnChip(f, leaf) {
  return cnSpr((leaf ? 'cnLf' : 'cnEy') + Math.round(f), f * (leaf ? 0.14 : 0.08), f * (leaf ? 0.05 : 0.08), function (w, h) {
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.quadraticCurveTo(w / 2, -h * 0.25, w, h / 2); ctx.quadraticCurveTo(w / 2, h * 1.25, 0, h / 2); ctx.closePath();
    ctx.fillStyle = leaf ? '#4fa82a' : '#ffc531'; ctx.fill(); ctx.strokeStyle = leaf ? '#1d4d0d' : '#7a4303'; ctx.lineWidth = Math.max(0.8, f * 0.008); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.15, h / 2); ctx.lineTo(w * 0.85, h / 2); ctx.strokeStyle = leaf ? '#c6ee72' : '#fff3b0'; ctx.stroke();
  });
}
var cnSeed = 0;
function cnRnd(i) { var v = Math.sin(i * 127.1 + cnSeed * 311.7) * 43758.5453; return v - Math.floor(v); }   /* the same shot keeps its pattern, the next one differs; no lists to allocate */
function cnBit(img, x, y, rot, sx, sy) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(img, -sx / 2, -sy / 2, sx, sy); ctx.restore(); }
function cnFx(g, ang) {
  var f = g.f, age = (cnNow() - cnShotAt) / 1000, m, i, k, e, sa, dist, x, y, vx, vy, z;
  if (age > 1.3) return;
  m = cnMuzzle(ang);
  var a = ctx.globalAlpha, cl = cnCloud(f);
  /* smoke: one pre-painted cloud of many puffs that rolls out, swells and drifts up */
  k = age / 1.3; e = 1 - (1 - k) * (1 - k); z = f * (0.34 + e * 0.72); dist = f * (0.08 + e * 0.34); ctx.globalAlpha = Math.min(1, (1 - k) * 1.5); ctx.drawImage(cl, m.x + Math.sin(ang) * dist - z / 2, m.y - Math.cos(ang) * dist - e * f * 0.22 - z / 2, z, z);
  if (age < 0.12) { k = age / 0.12; z = f * (0.8 + 0.45 * k); ctx.globalAlpha = 1 - k * k; ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(ang - 1.5708 + (cnRnd(1) - 0.5) * 0.3); ctx.drawImage(cnFlash(f), -z * 0.36, -z * 0.39, z, z * 0.78); ctx.restore(); }
  if (age < 0.75) {
    var cm = cnComet(f), st = cnStar(f);
    ctx.globalAlpha = 1;
    for (i = 0; i < 16; i++) {   /* comets: thrown in a cone, slowing and curving down */
      k = age / (0.26 + cnRnd(i) * 0.3); if (k >= 1) continue;
      sa = ang + (cnRnd(i + 20) - 0.5) * 2; e = f * (0.55 + cnRnd(i + 40) * 0.95); dist = e * (1 - (1 - k) * (1 - k)) + f * 0.06;
      x = m.x + Math.sin(sa) * dist; y = m.y - Math.cos(sa) * dist + f * 0.42 * k * k;
      vx = Math.sin(sa) * e * 2 * (1 - k); vy = -Math.cos(sa) * e * 2 * (1 - k) + f * 0.84 * k;
      z = f * (0.34 * (1 - k) + 0.07); cnBit(cm, x, y, Math.atan2(vy, vx), z, f * 0.085 * (1 - k * 0.6));
    }
    for (i = 0; i < 7; i++) {   /* twinkling stars left hanging in the smoke */
      k = (age - 0.05 - cnRnd(i + 60) * 0.12) / 0.55; if (k <= 0 || k >= 1) continue;
      sa = ang + (cnRnd(i + 70) - 0.5) * 2.4; dist = f * (0.25 + cnRnd(i + 80) * 0.75) * (0.6 + 0.4 * k);
      z = f * 0.22 * (1 - k) * (0.55 + 0.45 * Math.abs(Math.sin(age * 34 + i * 2))); ctx.drawImage(st, m.x + Math.sin(sa) * dist - z / 2, m.y - Math.cos(sa) * dist + f * 0.2 * k * k - z / 2, z, z);
    }
  }
  if (age < 0.8) {
    ctx.globalAlpha = Math.min(1, (0.8 - age) * 4);
    for (i = 0; i < 8; i++) {   /* pineapple eyes and leaf slivers tumbling out and falling */
      var leaf = i % 2; sa = ang + (cnRnd(i + 90) - 0.5) * 2.6; e = f * (0.45 + cnRnd(i + 100) * 0.7); dist = e * (1 - Math.exp(-age * 5));
      cnBit(cnChip(f, leaf), m.x + Math.sin(sa) * dist, m.y - Math.cos(sa) * dist + f * 1.5 * age * age, age * (cnRnd(i + 110) - 0.5) * 24 + i, f * (leaf ? 0.14 : 0.08), f * (leaf ? 0.05 : 0.08) * (0.45 + 0.55 * Math.abs(Math.cos(age * 14 + i))));
    }
  }
  ctx.globalAlpha = a;
}
/* the whole contraption is one ready picture, repainted only when the barrel turns: each frame is one plain copy instead of three large layers, one of them turned.
   The kick moves that picture as a whole (the cart jumps back), and the loaded pineapple is placed on top */
var cnStill = null, cnStillFor = null, cnStillKey = '';
function drawCannon(g, ang, r, et) {
  var pim = et.pic || IMG[et.img].back, rcl = S.rcl || 0, q = calm ? 0 : rcl, f = g.f, w = f * 2, h = f * 1.46, x = Math.round((g.px - f) * DPR) / DPR, y = Math.round((g.base - f * 1.36) * DPR) / DPR, key = Math.round(f) + '|' + ang.toFixed(3) + '|' + DPR, c, c0;
  if (rcl > cnRclWas + 0.3) { cnShotAt = cnNow(); cnSeed++; } cnRclWas = rcl;
  if (cnStillFor !== SPR || cnStillKey !== key) {
    if (!cnStill) cnStill = document.createElement('canvas');
    if (cnStill.width !== Math.ceil(w * DPR) || cnStill.height !== Math.ceil(h * DPR)) { cnStill.width = Math.ceil(w * DPR); cnStill.height = Math.ceil(h * DPR); }
    c = cnStill.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cnStill.width, cnStill.height); c.setTransform(DPR, 0, 0, DPR, -x * DPR, -y * DPR);
    c0 = ctx; ctx = c;
    cnCarriage(g, false); ctx.save(); ctx.translate(g.px, g.py); ctx.rotate(ang); cnBarrel(g); ctx.restore(); cnCarriage(g, true);
    ctx = c0; cnStillFor = SPR; cnStillKey = key;
  }
  var back = q * q * f * 0.1, sq = 1 - q * q * 0.06, bh = cnStill.height / DPR;
  if (r >= 0.35 && pim) { var pop = Math.min(1, (r - 0.35) / 0.4), z = f * 0.3 * et.size * (calm ? 1 : (0.55 + 0.45 * pop)), m = cnMuzzle(ang); ctx.save(); ctx.translate(m.x, m.y + back); ctx.rotate(ang); ctx.drawImage(mip(pim, z), -z / 2, -z * 0.5, z, z); ctx.restore(); }
  ctx.drawImage(cnStill, x, y + back + (g.base - y) * (1 - sq), cnStill.width / DPR, bh * sq);
  if (!calm) cnFx(g, ang);
}

function g_cnTip(mp, d) { var g = cnGeom(), dx = mp.x - d.sx, dy = mp.y - d.sy, l = Math.hypot(dx, dy) || 1; return { x: g.px + dx / l * H, y: g.py + dy / l * H }; }

/* ---------- finite pineapples, stars and the Champion pocket (design sections 8 and 9) ---------- */
function cnQaOpen() { return location.hash.indexOf('qa') >= 0 && !window.__qaAmmo; }   /* the QA suite throws thousands of times: only under the #qa hash is the pool unlimited */
var CN_POOL_K = 1;   /* pineapples per penguin: the design says 0.4 to 0.5 once waves are huddles and stacks that chain; with today's single-file waves one knock per shot needs about 1 */
function cnPool(st) {
  var sum = 0, i; for (i = 0; i < NWAVES; i++) sum += WAVE_N[i];
  S.ammo = cnQaOpen() ? 9999 : Math.ceil(sum * CN_POOL_K) + 3; S.ammo0 = S.ammo; S.left = 0; S.outT = 0;
  gameEl.setAttribute('data-v2', '1'); $('ammoPill').hidden = false;
}
function cnBossPocket() { S.left = S.ammo; S.ammo = cnQaOpen() ? 9999 : 10 + 2 * S.stage; S.ammo0 = S.ammo; S.outT = 0; }
function cnStars() {
  var tot = 0, w, kept = S.kos | 0, fr; for (w = 0; w < NWAVES; w++) tot += WAVE_N[w]; fr = Math.min(1, kept / tot);  /* knocked out, out of every penguin the stage plans */
  var n = fr >= 1 ? (S.left >= 3 ? 3 : 2) : (fr >= 0.5 ? 1 : 0), bonus = S.left > 999 ? 0 : S.left * 5, k;
  if (bonus > 0) earn(bonus);
  k = 'sr' + S.stage; if (n > (sv[k] | 0)) sv[k] = n;
  return '\u2605'.repeat(n) + '\u2606'.repeat(3 - n) + ' ' + (bonus > 0 ? bonus + ' Golden Pineapples for ' + S.left + ' spare pineapples. ' : '');
}
/* out of pineapples: the stage still moves on (never stuck) once the last ones have landed */
function cnOutCheck(dt) {
  if (S.over || S.ammo > 0 || S.mode === 'bossIntro' || cnBalls.length) { S.outT = 0; return; }
  S.outT += dt; if (S.outT > 2.2) { S.outT = 0; endStage(true); }
}

/* the lineup: each stage fires its pineapples in a set order, shown in the Shots pill as the next kind (design section 6) */
var CN_LINE = { 1: ['classic'], 2: ['classic', 'classic', 'bounce'], 3: ['classic', 'blast', 'classic', 'bounce'], 4: ['classic', 'heavy', 'classic', 'blast', 'bounce'], 5: ['classic', 'dart', 'heavy', 'bounce', 'blast', 'classic'] };
function cnNext() { var l = CN_LINE[S.stage] || CN_LINE[1]; return l[(S.used | 0) % l.length]; }
function cnNextName() { var k = cnNext(); return k === 'classic' ? 'Shots' : 'Next: ' + CN_DEFS[k].name; }

/* ---------- snowballs (owner idea 2026.11.20): from stage 3 and in Champion fights, penguins throw them at the cannon.
   Shoot one down (costs the pineapple) or a one-use shield soaks it; a hit only freezes the cannon for 1.5 s ---------- */
function cnSnowPos(q) {
  var g = cnGeom(), t = Math.min(1, q.t / q.T), x = q.sx + (g.px - q.sx) * t, y = q.sy + (g.py - g.f * 0.1 - q.sy) * t - Math.sin(t * Math.PI) * H * 0.07;
  return { x: x, y: y, r: q.r0 + (H * 0.032 - q.r0) * t };
}
function cnSnowStep(dt) {
  var i, q, pg, c, g, list, k;
  if (S.over || !(S.stage >= 3) || !(S.mode === 'run' || S.mode === 'boss')) { if (S.over) cnSnow.length = 0; return; }
  S.snT = (S.snT === undefined ? 3 : S.snT) - dt;
  if (S.snT <= 0 && cnSnow.length < 2) {
    list = []; for (k = 0; k < penguins.length; k++) { pg = penguins[k]; if (pg.st === 'walk' && pg.p > 0.3 && pg.p < 0.68) list.push(pg); }
    if (list.length) { pg = list[Math.floor(Math.random() * list.length)]; c = penCenter(pg); pg.pop = 1; cnSnow.push({ sx: c.x, sy: c.y - c.s * 0.3, t: 0, T: Math.max(1.6, 2.5 - 0.15 * S.stage), r0: Math.max(3, c.s * 0.1) }); }
    S.snT = (S.inBoss ? 4 : 8 - S.stage) * (0.8 + Math.random() * 0.5);
  } else if (S.snT <= 0) S.snT = 1;
  for (i = cnSnow.length - 1; i >= 0; i--) {
    q = cnSnow[i]; q.t += dt;
    if (q.t >= q.T) {
      cnSnow.splice(i, 1); g = cnGeom(); c = cnSnowPos({ sx: q.sx, sy: q.sy, t: q.T, T: q.T, r0: q.r0 });
      if (sv.sh > 0) { sv.sh--; saveSoon(); burst(g.px, g.py, 16, ['#8fe8ff', '#ffffff']); popText(g.px, g.py - g.f, 'Shield!', '#1d7fa8', 1); }
      else { S.frz = 1.5; S.cd = Math.max(S.cd, 1.5); S.cdMax = Math.max(S.cdMax || 0, 1.5); burst(g.px, g.py - g.f * 0.2, 14, SNOW_COL); popText(g.px, g.py - g.f, 'Brr!', '#1d7fa8', 1); }
    }
  }
  if (S.frz > 0) S.frz -= dt;
}
function cnSnowDraw() {
  var i, q, c, g = ctx, gr;
  for (i = 0; i < cnSnow.length; i++) {
    q = cnSnow[i]; c = cnSnowPos(q);
    gr = g.createRadialGradient(c.x - c.r * 0.35, c.y - c.r * 0.4, c.r * 0.1, c.x, c.y, c.r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#a9c8e8');
    g.fillStyle = gr; g.strokeStyle = '#5f8fbf'; g.lineWidth = Math.max(1.5, c.r * 0.12); g.beginPath(); g.arc(c.x, c.y, c.r, 0, 6.3); g.fill(); g.stroke();
    if (q.T - q.t < 0.9 && !calm) { g.strokeStyle = 'rgba(224,72,58,' + (0.5 + 0.4 * Math.sin(q.t * 18)).toFixed(2) + ')'; g.lineWidth = Math.max(2, c.r * 0.2); g.beginPath(); g.arc(c.x, c.y, c.r * 1.5, 0, 6.3); g.stroke(); }   /* it is about to land: a red ring (no sound in this game) */
  }
  if (S.frz > 0) { var gm = cnGeom(); g.fillStyle = 'rgba(160,220,255,' + Math.min(0.55, S.frz * 0.5).toFixed(2) + ')'; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.beginPath(); g.ellipse(gm.px, gm.py + gm.f * 0.05, gm.f * 0.55, gm.f * 0.4, 0, 0, 6.3); g.fill(); g.stroke(); }
}

function cnPendFlush() { var i; for (i = 0; i < cnPend.length; i++) { cnPend[i].t = 1; cnPend[i].exact = true; } cnPendStep(0); }   /* the QA suite fires and looks at the ball in the same breath */
