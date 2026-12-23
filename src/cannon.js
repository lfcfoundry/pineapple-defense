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
function cnReset() { var i; cnHeat = 0; cnPend = []; if (cnSlow > 0) { cnSlow = 0; timeScale = cnWas; } for (i = 0; i < cnBalls.length; i++) cnBalls[i].sh.dead = true; cnBalls = []; cnGhost = null; cnSnow = []; }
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
      var hk = cnHotness(); if (hk > 0 && !p.exact) { var wob = (Math.random() * 2 - 1) * CN_WOBBLE * hk, wc = Math.cos(wob), ws = Math.sin(wob), wx = ux * wc - uy * ws; uy = ux * ws + uy * wc; ux = wx; }
      cnHeat = Math.min(1, cnHeat + CN_HEAT_SHOT);
      cnLaunch(m.x, m.y, ux, uy, p.ty, p.kind); cnPend.splice(i--, 1);
      S.rcl = 1;
    }
  }
  if (S.rcl > 0) S.rcl = Math.max(0, S.rcl - dt / 0.24);
  if (cnHeat > 0) cnHeat = Math.max(0, cnHeat - dt * CN_COOL);   /* game time: it does not cool while paused */
}
/* barrel heat (owner 2026.12.23): builds with continuous fire, fades when you stop. Glow and drift start together at CN_WARM */
var cnHeat = 0, CN_HEAT_SHOT = 0.19, CN_COOL = 0.2, CN_WARM = 0.3, CN_WOBBLE = 0.14;   /* radians of drift at full heat, about 8 degrees either way */
function cnHotness() { return Math.max(0, (cnHeat - CN_WARM) / (1 - CN_WARM)); }
/* the turned barrel again, tinted from the muzzle down: more of the metal and brighter as it heats. Repainted only when the heat moves a step or the aim changes */
var cnHot = null, cnHotKey = '';
function cnHotBarrel(g, ang, hk) {
  var step = Math.ceil(hk * 6), key = step + '|' + cnTurnKey, c, gr, ux = Math.sin(ang), uy = -Math.cos(ang), ox = -cnTX, oy = -cnTY, top = g.L, len = g.L * (0.55 + 0.13 * step);
  if (cnHotKey !== key || !cnHot) {
    if (!cnHot) cnHot = document.createElement('canvas');
    cnHot.width = cnTurn.width; cnHot.height = cnTurn.height; c = cnHot.getContext('2d');
    c.drawImage(cnTurn, 0, 0); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.globalCompositeOperation = 'source-in';
    gr = c.createLinearGradient(ox + ux * (top + g.f * 0.1), oy + uy * (top + g.f * 0.1), ox + ux * (top - len), oy + uy * (top - len));
    gr.addColorStop(0, step > 4 ? '#ffe9a0' : step > 2 ? '#ffa51e' : '#ff4a12'); gr.addColorStop(0.32, step > 3 ? '#ff4d00' : '#e81800'); gr.addColorStop(0.68, 'rgba(215,6,0,.92)'); gr.addColorStop(1, 'rgba(150,0,0,0)');
    c.fillStyle = gr; c.fillRect(0, 0, cnHot.width, cnHot.height); cnHotKey = key;
  }
  return cnHot;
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
    if (front) for (i = -1; i <= 1; i += 2) for (j = 0; j < 3; j++) { ctx.save(); ctx.translate(ox + i * f * 0.47, oy - f * 0.025); ctx.scale(i, 1); ctx.rotate(0.12 - j * 0.45); cnFrond(f * (0.27 - j * 0.02), f * 0.048); ctx.restore(); }
  });
}
/* one wheel, painted once; drawn twice and turned, so the cart can roll */
function cnWheel(f) {
  var r = f * 0.165, s = r * 2.5;
  return cnSpr('cnWh' + Math.round(f), s, s, function () {
    var cx = s / 2, cy = s / 2, j, gr, lw = Math.max(1, f * 0.012);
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
function cnCloud(f) {   /* one soft billow: many faint puffs that melt into each other (no hard balls) */
  var k = 'cnCl' + Math.round(f), s = f * 0.6;
  if (!SPR[k]) stamp(k, -9999, -9999, s, s, s / 2, s / 2, function (ox, oy) { var i, g, a, d, x, y, r; for (i = 0; i < 26; i++) { a = i * 2.4; d = Math.sqrt(i / 26) * 0.3; x = ox + Math.cos(a) * d * s; y = oy + Math.sin(a) * d * s * 0.85; r = (0.2 - d * 0.25) * s; g = ctx.createRadialGradient(x, y - r * 0.25, 0, x, y, r); g.addColorStop(0, i % 3 ? 'rgba(215,206,194,.55)' : 'rgba(255,250,240,.6)'); g.addColorStop(0.6, 'rgba(182,170,156,.3)'); g.addColorStop(1, 'rgba(160,148,136,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); } });
  return SPR[k];
}
function cnSpr(key, w, h, fn) {
  var c = SPR[key], c0;
  if (!c) { c = document.createElement('canvas'); c.width = Math.ceil(w * DPR); c.height = Math.ceil(h * DPR); c0 = ctx; ctx = c.getContext('2d'); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); fn(w, h); ctx = c0; SPR[key] = c; }
  return c;
}
/* engine-style firing particles on the graphics chip (WebGL): every particle's path is worked out in the shader from a fixed random seed and the shot's age,
   so the processor does nothing per particle. Without WebGL the canvas embers below are used instead. */
var cnGl = null, cnGlOff = false;
var CN_VS = 'attribute vec2 q;attribute vec4 s;attribute vec4 o;uniform vec2 res,m,dir;uniform float age,f,seed,time,kind;varying vec2 uv;varying vec4 col;varying float soft;' +
'float h(float n){return fract(sin(n)*43758.5453);}' +
'vec3 heat(float t){vec3 c=mix(vec3(.93,.95,1.),vec3(1.,.82,.38),smoothstep(0.,.28,t));c=mix(c,vec3(1.,.36,.03),smoothstep(.2,.6,t));return mix(c,vec3(.72,.28,.1),smoothstep(.55,1.,t));}' +
'void main(){vec4 r=vec4(h(s.x+seed),h(s.y+seed*1.7),h(s.z+seed*2.3),h(s.w+seed*3.1));float life,t=age,sz,spread,sp,drag,grav,turb,str;vec2 p=m,v=vec2(0.);col=vec4(0.);uv=q;soft=2.;' +
'if(kind<.5){life=.35+r.x*.95;spread=1.15;sp=5.+r.z*r.z*19.;drag=5.;grav=.5+r.w*.7;turb=.09;sz=(.007+.014*r.w*r.w);str=.45;}' +             /* embers: slow to die, swirl, flicker */
'else if(kind<1.5){life=.16+r.x*.36;spread=.95;sp=12.+r.z*22.;drag=7.;grav=.4;turb=.014;sz=.006+.007*r.w;str=2.;}' +                       /* sparks: fast streaks */
'else if(kind<2.5){life=.1+r.x*.24;spread=.5;sp=1.+r.z*21.;drag=9.;grav=0.;turb=.035;sz=.045+.085*r.w*r.w+.0055*r.z*21.;str=.3;}' +                       /* the fireball */
'else if(kind<3.5){life=.75+r.x*.95;spread=1.1;sp=1.8+r.z*5.4;drag=4.4;grav=-.2;turb=.07;sz=.12+.14*r.w;str=0.;t=age-r.y*.08;}' +                /* smoke */
'else{life=1.;spread=0.;sp=0.;drag=1.;grav=0.;turb=0.;sz=0.;str=0.;}' +
'if(kind>5.5){float tt=age-r.x*.35,k=tt/(.55+r.y*.5);if(k>0.&&k<1.){p=m-dir*f*1.1+vec2((r.z-.5)*f*.08+sin(tt*7.+r.w*9.)*f*.05*k,-f*(.5*tt+.1*k));float z=f*(.05+.16*k);p+=q*z;float a=.4*min(1.,k*6.)*(1.-k);col=vec4(vec3(.82,.82,.86)*a,a);soft=-2.;}}' +
'else ' +
'if(kind>3.5){if(kind<4.5){float k=age/.13;if(k<1.){float z=f*(.55+.9*k);if(s.x>.5){z*=.45;}p=m+dir*f*.12+q*z;col=vec4(mix(vec3(1.,.93,.7),vec3(1.,.45,.05),k),1.)*(1.-k*k);soft=1.4;}}' +
'else{float k=age/.3;if(k<1.){float e=1.-(1.-k)*(1.-k)*(1.-k),z=f*(.15+1.15*e);vec2 a=vec2(-dir.y,dir.x);p=m+dir*f*.1*e+a*q.x*z+dir*q.y*z*.55;col=vec4(1.,.8,.45,.55)*(1.-k)*(1.-k)*.45;soft=-1.;}}}' +
'else{float k=t/life;if(k>0.&&k<1.){float an=(r.y-.5)*spread*(.35+.65*h(s.w+seed*5.));vec2 d=vec2(dir.x*cos(an)-dir.y*sin(an),dir.x*sin(an)+dir.y*cos(an));float ex=exp(-drag*t);' +
'p+=d*f*sp*(1.-ex)/drag;p.y+=f*grav*t*t*.5;vec2 w=vec2(sin(p.y/f*7.+r.x*30.+t*5.)+sin(p.y/f*13.+r.z*17.-t*8.),cos(p.x/f*8.+r.w*23.+t*6.));p+=w*f*turb*min(t*3.,1.);' +
'v=d*sp*ex+vec2(0.,grav*t);float z=f*sz;' +
'if(kind<2.5){z*=1.-k*.65;float fl=kind<.5?.6+.4*sin(time*31.+r.x*80.):1.;float dist=length(p-m)/f;col=vec4(heat(kind>1.5?clamp(dist*.4-.2+k*.5,0.,1.):k),1.)*fl*min(1.,(1.-k)*2.5);if(kind>1.5)col*=.6;}' +
'else{z*=1.05+1.9*k;vec3 lit=mix(vec3(1.,.58,.22),vec3(.46,.38,.4),smoothstep(.1,.5,k));lit=mix(lit,vec3(.7,.68,.72),smoothstep(.45,1.,k));float a=.68*min(1.,k*9.)*(1.-k)*(1.-k*.4);col=vec4(lit*a,a);soft=-2.;}' +
'vec2 ax=length(v)>.05?normalize(v):vec2(1.,0.);float ln=1.+str*length(v)*.55;float rot=kind>2.5&&kind<3.5?r.x*6.28+t*(r.y-.5)*3.:0.;vec2 c=vec2(q.x*cos(rot)-q.y*sin(rot),q.x*sin(rot)+q.y*cos(rot));p+=kind>2.5?c*z:(ax*c.x*ln+vec2(-ax.y,ax.x)*c.y)*z*2.2;}}' +
'gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.);}';
var CN_TVS = 'attribute vec2 q;attribute vec4 s;attribute vec4 o;uniform vec2 res;uniform float f,time;varying vec2 uv;varying vec4 col;varying float soft;' +
'void main(){float t=time-o.z,life=.22+o.w*.3,k=t/life;uv=q;soft=2.;col=vec4(0.);vec2 p=o.xy;if(k>=0.&&k<1.){p+=vec2(s.x-.5,s.y-.5)*f*(.05+t*.9)+vec2(sin(t*14.+s.z*9.),t*t*14.)*f*.04;float z=f*(.012+.05*s.w*s.w)*(1.-k*.7)*2.;p+=q*z;' +
'vec3 c=mix(vec3(1.,.96,.7),vec3(1.,.66,.08),smoothstep(0.,.35,k));c=mix(c,vec3(.95,.25,.02),smoothstep(.4,1.,k));col=vec4(c,1.)*(1.-k)*(.6+.4*sin(time*40.+s.z*60.));}gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.);}';
var CN_FRAG = 'precision mediump float;varying vec2 uv;varying vec4 col;varying float soft;' +
'float n(vec2 p){return sin(p.x*5.3+sin(p.y*4.1))*sin(p.y*6.7+sin(p.x*3.9));}' +
'void main(){float d=length(uv)*2.;if(soft<-1.5){d+=n(uv*.95+col.r*3.)*.14;float a=smoothstep(1.,0.,d);float li=1.+.1*n(uv*1.4+col.g*5.)-uv.y*.6;gl_FragColor=vec4(col.rgb*li*a,col.a*a);return;}' +
'if(soft<0.){float a=smoothstep(.16,0.,abs(d-.82));gl_FragColor=col*a;return;}' +
'float a=max(0.,1.-d);a=pow(a,soft);float core=smoothstep(.45,0.,d);vec3 c=col.rgb*(a+core*.7);gl_FragColor=vec4(c,col.a*(a*.85+core*.3));}';
var CN_LAYERS = [[6, 10], [3, 32], [2, 130], [4, 2], [5, 1], [1, 220], [0, 340]], CN_Q = [1, 0.7, 0.45], CN_FXS = 0.5   /* size of the whole effect (owner 2026.12.23: half, it is only a little pineapple) */, CN_TRAIL = 700;   /* [kind, how many]; smoke first, then the light that adds up over it */
function cnGlMake() {
  var c = document.createElement('canvas'), gl = null, i, k, v, g = { c: c, last: 0, tn: 0, live: 0, shown: false };
  try { gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) {}
  if (!gl) return null;
  function sh(t, src) { var o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (gl.getShaderParameter(o, gl.COMPILE_STATUS)) return o; console.warn(gl.getShaderInfoLog(o)); return null; }
  function prog(vs) { var a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, CN_FRAG), p = gl.createProgram(); if (!a || !b) return null; gl.attachShader(p, a); gl.attachShader(p, b); gl.bindAttribLocation(p, 0, 'q'); gl.bindAttribLocation(p, 1, 's'); gl.bindAttribLocation(p, 2, 'o'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; var u = {}; ['res', 'm', 'dir', 'age', 'f', 'seed', 'time', 'kind'].forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); return { p: p, u: u }; }
  g.burst = prog(CN_VS); g.trail = prog(CN_TVS); if (!g.burst || !g.trail) return null;
  var N = CN_TRAIL, Q = [-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5], data = new Float32Array(N * 40), idx = new Uint16Array(N * 6), rnd = 1;
  function r() { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; }
  for (i = 0; i < N; i++) { var s0 = r(), s1 = r(), s2 = r(), s3 = r(); for (v = 0; v < 4; v++) { k = (i * 4 + v) * 10; data[k] = Q[v * 2]; data[k + 1] = Q[v * 2 + 1]; data[k + 2] = s0; data[k + 3] = s1; data[k + 4] = s2; data[k + 5] = s3; data[k + 8] = -1e6; } idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); }
  g.data = data; g.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.vb); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  g.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  for (i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 40, 8); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24);
  gl.enable(gl.BLEND); g.gl = gl;
  c.setAttribute('aria-hidden', 'true'); c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none';
  c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); cnGlOff = true; c.remove(); });
  return g;
}
function cnGlReady() {
  if (cnGlOff) return null;
  if (!cnGl) { cnGl = cnGlMake(); if (!cnGl) { cnGlOff = true; return null; } var base = ctx.canvas; base.parentNode.insertBefore(cnGl.c, base.nextSibling); }
  return cnGl;
}
/* called every drawn frame: m the muzzle, age of the last shot */
function cnGlDraw(G, m, ang, f, age) {
  var g = cnGl, gl = g.gl, now = cnNow() / 1000 % 3600, i, j, b, a, k, n, u, scale = 1, w = Math.round(W * scale), h = Math.round(H * scale), first = -1, count = 0;
  for (j = 0; j < cnBalls.length; j++) {   /* the glowing trail: new particles along the stretch each flying pineapple covered since the last frame */
    b = cnBalls[j]; var px = b.tx === undefined ? b.x : b.tx, py = b.ty0 === undefined ? b.y : b.ty0, d = Math.hypot(b.x - px, b.y - py), add = Math.min(28, Math.ceil(d / (f * 0.035)));
    for (i = 0; i < add; i++) { k = (i + 1) / add; n = g.tn; g.tn = (g.tn + 1) % CN_TRAIL; for (a = 0; a < 4; a++) { var o = (n * 4 + a) * 10; g.data[o + 6] = px + (b.x - px) * k; g.data[o + 7] = py + (b.y - py) * k; g.data[o + 8] = now - (1 - k) * 0.016; g.data[o + 9] = g.data[o + 2 + (i % 4)]; } if (first < 0) first = n; count++; }
    b.tx = b.x; b.ty0 = b.y; if (add) g.live = now + 0.6;
  }
  if (age > 1.8 && now > g.live) { if (g.shown) { gl.clear(gl.COLOR_BUFFER_BIT); g.shown = false; } return; }
  if (g.c.width !== w || g.c.height !== h) { g.c.width = w; g.c.height = h; }
  if (count) { if (first + count > CN_TRAIL) gl.bufferSubData(gl.ARRAY_BUFFER, 0, g.data); else gl.bufferSubData(gl.ARRAY_BUFFER, first * 160, g.data.subarray(first * 40, (first + count) * 40)); }
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); g.shown = true;
  if (now < g.live) { u = g.trail.u; gl.useProgram(g.trail.p); gl.uniform2f(u.res, W, H); gl.uniform1f(u.f, f * CN_FXS); gl.uniform1f(u.time, now); gl.blendFunc(gl.ONE, gl.ONE); gl.drawElements(gl.TRIANGLES, CN_TRAIL * 6, gl.UNSIGNED_SHORT, 0); }
  if (age <= 1.8) {
    u = g.burst.u; gl.useProgram(g.burst.p); gl.uniform2f(u.res, W, H); gl.uniform2f(u.m, m.x, m.y); gl.uniform2f(u.dir, Math.sin(ang), -Math.cos(ang)); gl.uniform1f(u.age, age); gl.uniform1f(u.f, f * CN_FXS); gl.uniform1f(u.seed, (cnSeed % 97) * 0.317); gl.uniform1f(u.time, now);
    for (i = 0; i < CN_LAYERS.length; i++) {
      k = CN_LAYERS[i][0]; n = CN_LAYERS[i][1]; if (n > 2) n = Math.round(n * CN_Q[qLevel]);   /* a slow phone gets fewer particles (the game's own quality governor) */
      if ((k === 3 && age > 1.8) || (k === 2 && age > 0.36) || (k === 4 && age > 0.13) || (k === 5 && age > 0.3) || (k === 1 && age > 0.56)) continue;
      gl.uniform1f(u.kind, k); gl.blendFunc(gl.ONE, k === 3 || k === 6 ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0);
    }
  }
}
/* small ready pictures for the flash and the canvas fallback */
function cnDot(key, d, stops) {
  return cnSpr(key + Math.round(d), d, d, function (w) { var c = w / 2, i, gr = ctx.createRadialGradient(c, c, 0, c, c, c); for (i = 0; i < stops.length; i += 2) gr.addColorStop(stops[i], stops[i + 1]); ctx.fillStyle = gr; ctx.fillRect(0, 0, w, w); });
}
var cnSeed = 0;
function cnRnd(i) { var v = Math.sin(i * 127.1 + cnSeed * 311.7) * 43758.5453; return v - Math.floor(v); }   /* the same shot keeps its pattern, the next one differs; no lists to allocate */
function cnPut(img, x, y, w, h, a) { ctx.globalAlpha = a; ctx.drawImage(img, x - w / 2, y - h / 2, w, h); }
function cnAt(img, x, y, rot, w, h, a) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); cnPut(img, 0, 0, w, h, a); ctx.restore(); }
function cnFx(g, ang) {
  var f = g.f, age = (cnNow() - cnShotAt) / 1000, m, i, k, e, sa, d, x, y, vx, vy, z, al = ctx.globalAlpha, ux, uy;
  if (cnGlReady()) cnGlDraw(g, cnMuzzle(ang), ang, f, age);
  if (age > 1.3) return;
  m = cnMuzzle(ang); ux = Math.sin(ang); uy = -Math.cos(ang);
  var cl = cnCloud(f), glow = cnDot('cnGw', f * 0.8, [0, 'rgba(255,255,235,1)', 0.22, 'rgba(255,214,90,.9)', 0.55, 'rgba(255,120,10,.35)', 1, 'rgba(255,90,0,0)']);
  if (cnGlReady()) {
    if (age < 0.3) { var dim = cnDot('cnDm', f * 2, [0, 'rgba(40,14,30,.6)', 0.5, 'rgba(40,14,30,.34)', 1, 'rgba(40,14,30,0)']), dz = f * 1.6; cnPut(dim, m.x + ux * f * 0.6, m.y + uy * f * 0.6, dz, dz, Math.min(1, age / 0.03) * (1 - age / 0.3) * 0.5); }
    if (age < 0.22) { k = 1 - age / 0.22; var op = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; cnPut(glow, m.x, m.y + f * 0.1, f * 0.8, f * 0.8, k * k * 0.75); ctx.globalCompositeOperation = op; }
  } else {
    k = age / 1.3; e = 1 - (1 - k) * (1 - k); z = f * (0.3 + e * 0.6); cnPut(cl, m.x + ux * f * 0.3 * e, m.y + uy * f * 0.3 * e - f * 0.25 * e, z, z, (1 - k) * 0.75);
    if (age < 0.16) { k = age / 0.16; var fl = cnDot('cnFt', f * 0.5, [0, '#ffffff', 0.3, '#ffe27a', 0.62, 'rgba(255,110,0,.85)', 1, 'rgba(200,30,0,0)']); cnAt(fl, m.x + ux * f * (0.16 + 0.2 * k), m.y + uy * f * (0.16 + 0.2 * k), ang, f * (0.34 - 0.16 * k), f * (0.6 + 0.5 * k), 1 - k * k); cnPut(glow, m.x, m.y, f * 1.1, f * 1.1, 1 - k); }
    var em = cnDot('cnEm', f * 0.1, [0, '#fffbe0', 0.28, '#ffc21a', 0.6, 'rgba(255,80,0,.9)', 1, 'rgba(180,20,0,0)']);
    for (i = 0; age > 0.045 && i < 26; i++) {
      k = age / (0.4 + cnRnd(i) * 0.7); if (k >= 1) continue;
      sa = ang + (cnRnd(i + 30) - 0.5) * 1.5; e = f * (0.35 + cnRnd(i + 60) * 1.05); d = 1 - Math.pow(1 - k, 3);
      x = m.x + Math.sin(sa) * e * d + Math.sin(age * 9 + i) * f * 0.025 * k; y = m.y - Math.cos(sa) * e * d - f * 0.16 * k * k;
      vx = Math.sin(sa) * (1 - k) * (1 - k); vy = -Math.cos(sa) * (1 - k) * (1 - k);
      z = f * (0.035 + cnRnd(i + 90) * 0.04) * (1 - k * 0.6); cnAt(em, x, y, Math.atan2(vx, -vy), z, z * (1 + 6 * (vx * vx + vy * vy)), Math.min(1, (1 - k) * 2.5));
    }
  }
  ctx.globalAlpha = al;
}
/* the barrel, already turned to its aim, repainted only when the aim changes: each frame is one plain copy */
var cnTurn = null, cnTurnFor = null, cnTurnKey = '', cnTX = 0, cnTY = 0;
function cnTurned(g, ang) {
  var f = g.f, key = Math.round(f) + '|' + ang.toFixed(3) + '|' + DPR, i, x, y, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, c, c0, W2 = f * 0.47, up = g.L + f * 0.36, down = f * 0.24, co = Math.cos(ang), si = Math.sin(ang);
  if (cnTurnFor === SPR && cnTurnKey === key) return;
  for (i = 0; i < 4; i++) { x = i % 2 ? W2 : -W2; y = i < 2 ? -up : down; var rx = x * co - y * si, ry = x * si + y * co; x0 = Math.min(x0, rx); x1 = Math.max(x1, rx); y0 = Math.min(y0, ry); y1 = Math.max(y1, ry); }
  if (!cnTurn) cnTurn = document.createElement('canvas');
  cnTurn.width = Math.ceil((x1 - x0) * DPR); cnTurn.height = Math.ceil((y1 - y0) * DPR); cnTX = x0; cnTY = y0;
  c = cnTurn.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, -x0 * DPR, -y0 * DPR); c.rotate(ang);
  c0 = ctx; ctx = c; cnBarrel({ f: f, px: 0, py: 0, L: g.L }); ctx = c0; cnTurnFor = SPR; cnTurnKey = key;
}
/* the contraption moves: a shot throws the cart back on its wheels (they spin), the barrel bounces on it like a spring and both settle; at rest the barrel breathes and a fuse flickers */
function drawCannon(g, ang, r, et) {
  var pim = et.pic || IMG[et.img].back, rcl = S.rcl || 0, f = g.f, t = calm ? 0 : cnNow() / 1000, age, back = 0, hop = 0, sq = 1, roll = 0, i, wr;
  if (rcl > cnRclWas + 0.3) { cnShotAt = cnNow(); cnSeed++; } cnRclWas = rcl;
  age = (cnNow() - cnShotAt) / 1000;
  if (!calm && age < 0.9) {
    back = f * 0.17 * (age < 0.05 ? age / 0.05 : Math.exp(-(age - 0.05) * 5.5) * Math.cos((age - 0.05) * 13));
    hop = f * 0.07 * Math.exp(-age * 7) * Math.sin(age * 34);
    sq = 1 - 0.13 * Math.exp(-age * 9) * Math.cos(age * 30);
    roll = back / (f * 0.165) * 2.2;
  }
  var breathe = calm ? 0 : Math.sin(t * 2.6), by = g.base + back * 0.75;
  ctx.save(); ctx.translate(0, back * 0.75); cnCarriage(g, false); ctx.restore();
  if (!calm && age < 0.5) { var du = cnCloud(f), k = age / 0.5, z = f * (0.16 + 0.3 * k); for (i = -1; i <= 1; i += 2) cnPut(du, g.x + i * f * (0.4 + 0.22 * k), g.base - f * (0.03 + 0.08 * k), z, z * 0.6, (1 - k) * 0.8); ctx.globalAlpha = 1; }
  cnTurned(g, ang);
  var bx = g.px, byy = g.py + back + hop + breathe * f * 0.008, syy = sq * (1 + breathe * 0.012);
  if (r >= 0.35 && pim) { var pop = Math.min(1, (r - 0.35) / 0.4), z2 = f * 0.3 * et.size * (calm ? 1 : (0.55 + 0.45 * pop)), lift = (g.L + z2 * 0.38 - z2 / 2) * syy; ctx.save(); ctx.translate(bx + Math.sin(ang) * lift, byy - Math.cos(ang) * lift); ctx.rotate(ang); ctx.drawImage(mip(pim, z2), -z2 / 2, -z2 / 2, z2, z2); ctx.restore(); }
  ctx.drawImage(cnTurn, bx + cnTX * (2 - syy), byy + cnTY * syy, cnTurn.width / DPR * (2 - syy), cnTurn.height / DPR * syy);
  var hk = cnHotness();
  if (hk > 0) {
    var flick = calm ? 1 : 0.93 + 0.07 * Math.sin(t * 17), gz = f * (0.45 + 0.5 * hk), mx0 = bx + Math.sin(ang) * g.L * syy, my0 = byy - Math.cos(ang) * g.L * syy;
    ctx.globalAlpha = Math.min(1, 0.55 + hk * 0.55) * flick; ctx.drawImage(cnHotBarrel(g, ang, hk), bx + cnTX * (2 - syy), byy + cnTY * syy, cnTurn.width / DPR * (2 - syy), cnTurn.height / DPR * syy);
    ctx.globalCompositeOperation = 'lighter'; cnPut(cnDot('cnHg', f * 0.8, [0, 'rgba(255,150,40,.9)', 0.35, 'rgba(255,60,0,.45)', 1, 'rgba(200,0,0,0)']), mx0, my0, gz, gz, hk * 0.8 * flick); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  wr = f * 0.165;
  var wh = cnWheel(f), ws = wr * 2.5;
  for (i = -1; i <= 1; i += 2) cnAt(wh, g.x + i * f * 0.34, by - wr, i * -roll + ang * 1.6, ws, ws, 1);
  ctx.save(); ctx.translate(0, back * 0.75); cnCarriage(g, true); ctx.restore();
  if (!calm) {   /* the lit fuse at the breech */
    var fx = -f * 0.19, fy = -f * 0.13, co = Math.cos(ang), si = Math.sin(ang), px = bx + fx * co - fy * si, py = byy + fx * si + fy * co, tx = px - f * 0.14, ty = py - f * 0.11, fz = f * 0.12 * (0.8 + 0.2 * Math.sin(t * 23) + 0.15 * Math.sin(t * 37));
    ctx.strokeStyle = '#5a3a18'; ctx.lineWidth = Math.max(1.5, f * 0.018); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px - f * 0.11, py - f * 0.01, tx, ty); ctx.stroke();
    cnPut(cnDot('cnFz', f * 0.16, [0, '#ffffff', 0.25, '#ffe066', 0.55, 'rgba(255,100,0,.8)', 1, 'rgba(255,60,0,0)']), tx, ty - fz * 0.1, fz, fz * 1.25, 1);
    ctx.globalAlpha = 1;
    cnFx(g, ang);
  }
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
