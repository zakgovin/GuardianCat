// Вступительный мультфильм «Кот-хранитель». 1080x1080, 30 fps.
// Intro.frame(i) рисует кадр i и возвращает JPEG dataURL. Intro.cues — звуковые события.
(() => {
  'use strict';
  const W = 1080, H = 1080, FPS = 30;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; document.body.appendChild(cv);
  const c = cv.getContext('2d');
  const LANG = window.INTRO_LANG === 'en' ? 'en' : 'ru';
  const TITLE = LANG === 'en' ? 'Guardian Cat' : 'Кот-хранитель';
  const OUT = '#1b1326';
  const FLOOR = 700;
  let T = 0;

  // ---------- утилиты ----------
  const clamp01 = k => Math.max(0, Math.min(1, k));
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (t, a, b) => clamp01((t - a) / (b - a));
  const ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function mix(a, b, k) { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`; }
  function srand(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function rr(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
  function ell(x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
  function fs(fill, lw = 5) { c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = OUT; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } }
  function limb(x1, y1, x2, y2, w, col) {
    c.lineCap = 'round';
    c.strokeStyle = OUT; c.lineWidth = w + 9; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  function arm(sx, sy, hx, hy, up, lo, bend, col, w) {
    const dx = hx - sx, dy = hy - sy; let d = Math.hypot(dx, dy);
    const maxd = up + lo - 0.01; if (d > maxd) { hx = sx + dx / d * maxd; hy = sy + dy / d * maxd; d = maxd; }
    const a = Math.acos(Math.max(-1, Math.min(1, (up * up + d * d - lo * lo) / (2 * up * d))));
    const base = Math.atan2(hy - sy, hx - sx) + a * bend;
    const ex = sx + Math.cos(base) * up, ey = sy + Math.sin(base) * up;
    limb(sx, sy, ex, ey, w, col); limb(ex, ey, hx, hy, w, col);
    return [hx, hy];
  }
  function cam(cx, cy, z, ox = 0, oy = 0) { c.setTransform(z, 0, 0, z, W / 2 - cx * z + ox, H / 2 - cy * z + oy); }

  // ---------- комната ----------
  const R = srand(77);
  const wallDots = Array.from({ length: 140 }, () => [R() * 2200 - 300, R() * 680 - 300]);
  const stars = Array.from({ length: 40 }, () => [520 + R() * 220, 170 + R() * 260, 0.8 + R() * 1.8, R() * 6]);

  function drawRoom(st) {
    // стена
    c.fillStyle = '#b79bd0'; c.fillRect(-500, -600, 2600, FLOOR + 600);
    c.fillStyle = '#a98cc4';
    for (let x = -480; x < 2100; x += 90) c.fillRect(x, -600, 34, FLOOR + 600);
    c.fillStyle = '#c9b2de'; for (const [x, y] of wallDots) { ell(x, y, 4, 4); c.fill(); }
    // пол
    c.fillStyle = '#a7754f'; c.fillRect(-500, FLOOR, 2600, 900);
    c.strokeStyle = '#835838'; c.lineWidth = 4;
    for (let i = 0; i < 9; i++) { const y = FLOOR + 22 + i * i * 9 + i * 22; c.beginPath(); c.moveTo(-500, y); c.lineTo(2100, y); c.stroke(); }
    for (let i = -8; i < 30; i++) { const x = i * 120; c.beginPath(); c.moveTo(x, FLOOR); c.lineTo(760 + (x - 760) * 2.2, FLOOR + 700); c.stroke(); }
    // плинтус
    c.fillStyle = '#6b4c86'; c.fillRect(-500, FLOOR - 22, 2600, 22); c.fillStyle = OUT; c.fillRect(-500, FLOOR - 2, 2600, 4);
    // окно
    rr(508, 158, 244, 284, 10); fs('#efe6f7', 5);
    c.save(); rr(522, 172, 216, 256, 4); c.clip();
    const sky = c.createLinearGradient(0, 172, 0, 428); sky.addColorStop(0, '#1d2350'); sky.addColorStop(1, '#3d3b7a');
    c.fillStyle = sky; c.fillRect(520, 170, 220, 260);
    c.restore();
    c.fillStyle = '#efe6f7'; c.fillRect(626, 172, 8, 256); c.fillRect(522, 296, 216, 8);
    // шторы
    const sw = Math.sin(T * 0.9) * 4;
    c.beginPath(); c.moveTo(488, 140); c.lineTo(560, 140); c.quadraticCurveTo(548 + sw, 300, 576, 470); c.lineTo(478, 470); c.closePath(); fs('#5d7fc4');
    c.beginPath(); c.moveTo(772, 140); c.lineTo(700, 140); c.quadraticCurveTo(712 - sw, 300, 684, 470); c.lineTo(782, 470); c.closePath(); fs('#5d7fc4');
    rr(470, 128, 320, 18, 9); fs('#6b4c86', 4);
    // картина с котом
    rr(418, 250, 70, 86, 6); fs('#d9a65a', 4); rr(428, 260, 50, 66, 3); fs('#f3e6c8', 3);
    ell(453, 304, 14, 12); c.fillStyle = '#7d7a8c'; c.fill();
    c.beginPath(); c.moveTo(443, 296); c.lineTo(445, 284); c.lineTo(451, 294); c.moveTo(463, 296); c.lineTo(461, 284); c.lineTo(455, 294); c.fill();
    // шкаф
    drawWardrobe(st.door, st);
    // тумбочка и лампа
    rr(850, 588, 104, 114, 8); fs('#8f5d3f'); rr(862, 618, 80, 30, 5); fs('#a46d4b', 4); ell(902, 633, 5, 5); fs('#e8c070', 3);
    rr(880, 576, 44, 14, 6); fs('#e0a85a', 4);
    limb(902, 576, 902, 530, 6, '#e0a85a');
    c.beginPath(); c.moveTo(872, 532); c.lineTo(932, 532); c.lineTo(916, 470); c.lineTo(888, 470); c.closePath(); fs(st.L > 0.5 ? '#ffe2a0' : '#d9b97a');
    c.strokeStyle = OUT; c.lineWidth = 3; c.beginPath(); c.moveTo(922, 532); c.lineTo(922, 560 + st.chain * 8); c.stroke(); ell(922, 563 + st.chain * 8, 4, 4); fs('#e8c070', 3);
    // кровать
    rr(958, 418, 46, 290, [24, 24, 6, 6]); fs('#6c4a8c');
    rr(1000, 640, 430, 48, 8); fs('#6c4a8c');
    rr(1010, 688, 16, 18, 3); fs('#4f3568', 4); rr(1404, 688, 16, 18, 3); fs('#4f3568', 4);
    rr(1000, 586, 430, 62, 14); fs('#ece4f6');
  }

  function drawWardrobe(door, st) {
    rr(98, 178, 304, 528, 10); fs('#8a5a3c');
    rr(90, 166, 320, 28, 8); fs('#6a4029');
    rr(120, 206, 130, 476, 6); fs('#94633f', 4);
    rr(136, 226, 98, 190, 5); fs('#9f6c48', 3); rr(136, 440, 98, 222, 5); fs('#9f6c48', 3);
    ell(238, 444, 6, 6); fs('#e8c070', 3);
    // правая дверь приоткрыта
    const gap = 130 * door * 0.82;
    c.fillStyle = '#0a0712'; c.fillRect(252, 208, 130, 472);
    if (st.inside) st.inside(252, 208, gap);
    const dx = 252 + gap, w = 130 - gap;
    const lean = 22 * door;
    c.beginPath(); c.moveTo(dx - lean * 0.2, 206 - lean); c.lineTo(382, 206); c.lineTo(382, 682); c.lineTo(dx - lean * 0.2, 682 + lean); c.closePath(); fs('#94633f', 4);
    if (w > 30) { ell(dx + 14, 444, 6, 6); fs('#e8c070', 3); }
    if (st.fingers > 0) drawFingers(dx - lean * 0.2, st.fingers);
  }
  function drawFingers(x, k) {
    for (let i = 0; i < 4; i++) {
      const y = 420 + i * 22, len = 26 * k * (1 - i * 0.12);
      c.strokeStyle = '#1a0f28'; c.lineWidth = 12; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - 6, y); c.quadraticCurveTo(x + len * 0.7, y - 10, x + len, y + 4); c.stroke();
      c.strokeStyle = '#3b2457'; c.lineWidth = 6; c.stroke();
    }
  }

  function drawRug() {
    ell(640, 890, 270, 58); fs('#7d3f84', 5);
    ell(640, 890, 236, 46); c.setLineDash([14, 10]); c.lineWidth = 4; c.strokeStyle = '#c07ac8'; c.stroke(); c.setLineDash([]);
    ell(640, 890, 120, 22); c.fillStyle = '#93509a'; c.fill();
  }

  function drawBlanketAndPillow(owner) {
    rr(1006, 546, 118, 48, 22); fs('#f6f0ff');
    if (owner) owner();
    c.beginPath(); c.moveTo(1090, 600); c.bezierCurveTo(1110, 560, 1300, 548, 1436, 582); c.lineTo(1440, 672); c.lineTo(1086, 672); c.closePath(); fs('#4a6fc0');
    c.fillStyle = '#f3d36b';
    for (const [x, y] of [[1160, 600], [1240, 630], [1320, 596], [1390, 640], [1200, 655], [1290, 660]]) { star(x, y, 9); c.fill(); }
    rr(1084, 590, 70, 20, 10); fs('#ece4f6', 4);
  }
  function star(x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); } c.closePath(); }

  // ---------- освещение ----------
  function lighting(L) {
    c.save();
    c.globalCompositeOperation = 'multiply';
    const g = c.createRadialGradient(902, 500, 40, 902, 500, 1250);
    g.addColorStop(0, mix('#fff3dc', '#4a4f96', 1 - L));
    g.addColorStop(0.45, mix('#d9c2e6', '#2e2f66', 1 - L));
    g.addColorStop(1, mix('#5e4a86', '#1a1838', 1 - L));
    c.fillStyle = g; c.fillRect(-600, -700, 2800, 2300);
    c.restore();
    // лунный луч
    c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.18 + (1 - L) * 0.22;
    const b = c.createLinearGradient(600, 430, 900, 980); b.addColorStop(0, '#8fa0e8'); b.addColorStop(1, 'rgba(143,160,232,0)');
    c.fillStyle = b; c.beginPath(); c.moveTo(522, 430); c.lineTo(738, 430); c.lineTo(1040, 1000); c.lineTo(760, 1000); c.closePath(); c.fill();
    c.restore();
  }
  function emissiveRoom(L) {
    // луна и звёзды в окне
    c.save(); rr(522, 172, 216, 256, 4); c.clip();
    for (const [x, y, r, p] of stars) { c.globalAlpha = 0.5 + 0.5 * Math.sin(T * 2 + p); c.fillStyle = '#fff'; ell(x, y, r, r); c.fill(); }
    c.globalAlpha = 1; c.shadowColor = '#fff4c8'; c.shadowBlur = 40; c.fillStyle = '#fff4c8'; ell(580, 230, 30, 30); c.fill();
    c.shadowBlur = 0; c.fillStyle = '#e8dcae'; ell(570, 222, 6, 6); c.fill(); ell(590, 240, 4, 4); c.fill();
    c.restore();
    c.fillStyle = '#efe6f7'; c.globalAlpha = 0.25 * (1 - L); c.fillRect(626, 172, 8, 256); c.fillRect(522, 296, 216, 8); c.globalAlpha = 1;
    if (L > 0) {
      c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = L;
      const g = c.createRadialGradient(902, 520, 10, 902, 520, 260); g.addColorStop(0, 'rgba(255,214,140,.75)'); g.addColorStop(1, 'rgba(255,214,140,0)');
      c.fillStyle = g; c.fillRect(600, 250, 600, 560); c.restore();
    }
  }

  // ---------- хозяйка ----------
  const SKIN = '#f6cfb0', HAIR = '#6b3f2a', PJ = '#b8d8f8', PJ2 = '#9cc4ef';
  function face(p) {
    // p: eyes 'open'|'closed'|'squeeze', yawn 0..1, blink
    c.strokeStyle = OUT; c.lineWidth = 4; c.lineCap = 'round';
    if (p.eyes === 'open' && !p.blink) { c.fillStyle = OUT; ell(-20, -4, 6, 8); c.fill(); ell(20, -4, 6, 8); c.fill(); c.fillStyle = '#fff'; ell(-18, -7, 2, 2); c.fill(); ell(22, -7, 2, 2); c.fill(); }
    else if (p.eyes === 'squeeze') { c.beginPath(); c.moveTo(-28, -8); c.lineTo(-14, -2); c.lineTo(-28, 4); c.stroke(); c.beginPath(); c.moveTo(28, -8); c.lineTo(14, -2); c.lineTo(28, 4); c.stroke(); }
    else { c.beginPath(); c.arc(-20, -4, 9, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); c.beginPath(); c.arc(20, -4, 9, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
    c.fillStyle = 'rgba(255,120,140,.35)'; ell(-32, 14, 10, 6); c.fill(); ell(32, 14, 10, 6); c.fill();
    if (p.yawn > 0.05) { ell(0, 26, 10 + 6 * p.yawn, 6 + 16 * p.yawn); fs('#8a2f45', 4); ell(0, 32 + 6 * p.yawn, 7, 4 * p.yawn); c.fillStyle = '#e07a8a'; c.fill(); }
    else { c.beginPath(); c.arc(0, 18, 9, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); }
  }
  function head(p) {
    ell(0, -6, 74, 70); fs(HAIR);
    ell(0, 6, 60, 58); fs(SKIN);
    c.beginPath(); c.moveTo(-64, 0); c.quadraticCurveTo(-60, -62, 0, -64); c.quadraticCurveTo(60, -62, 64, 0); c.quadraticCurveTo(40, -36, 6, -30); c.quadraticCurveTo(-30, -40, -64, 0); fs(HAIR);
    face(p);
  }
  function ownerStand(x, fy, p) {
    c.save(); c.translate(x, fy);
    const bob = Math.abs(Math.sin(p.walk || 0)) * 8;
    const lsw = Math.sin(p.walk || 0) * 16;
    c.translate(0, -bob);
    // ноги
    rr(-40 + lsw * 0.4, -160, 34, 160, 16); fs(PJ2); rr(6 - lsw * 0.4, -160, 34, 160, 16); fs(PJ2);
    ell(-24 + lsw * 0.4, -4, 32, 14); fs('#f59ab5'); ell(24 - lsw * 0.4, -4, 32, 14); fs('#f59ab5');
    // руки за телом не нужны — тело
    const st = p.stretch || 0;
    const lh = [lerp(-86, -64, st), lerp(-150, -500, st)], rh = [lerp(86, 64, st), lerp(-150, -500, st)];
    rr(-64, -330, 128, 186, 44); fs(PJ);
    c.fillStyle = '#ffffff99'; for (const [dx, dy] of [[-30, -290], [20, -250], [-12, -200], [30, -180], [-36, -230]]) { ell(dx, dy, 6, 6); c.fill(); }
    for (let i = 0; i < 3; i++) { ell(0, -300 + i * 42, 5, 5); fs('#f3d36b', 3); }
    arm(-54, -310, lh[0], lh[1], 80, 80, -1, PJ, 24); ell(lh[0], lh[1], 13, 13); fs(SKIN, 4);
    arm(54, -310, rh[0], rh[1], 80, 80, 1, PJ, 24); ell(rh[0], rh[1], 13, 13); fs(SKIN, 4);
    c.translate(0, -392); c.rotate((p.tilt || 0)); head(p);
    c.restore();
  }
  function ownerLying(p) {
    c.save(); c.translate(1066, 546); c.rotate(-0.22); c.scale(0.74, 0.74); head(p); c.restore();
  }
  function ownerArm(k) {
    if (k <= 0) return;
    const sx = 1112, sy = 612;
    const hx = lerp(1112, 922, ease(k)), hy = lerp(612, 572, ease(k));
    arm(sx, sy, hx, hy, 90, 90, 1, PJ, 20); ell(hx, hy, 11, 11); fs(SKIN, 4);
  }

  // ---------- кот ----------
  const FUR = '#9a99ad', FUR2 = '#7f7e94', WHITE = '#f1eff7';
  function catSit(x, y, p, pass) {
    c.save(); c.translate(x, y); c.scale(p.sx * 1.25, 1.25 * (p.sy || 1));
    const hx = 34, hy = -124;
    if (pass === 'body') {
      const sw = Math.sin(T * 2.2) * 14;
      c.lineCap = 'round';
      c.strokeStyle = OUT; c.lineWidth = 24; c.beginPath(); c.moveTo(-46, -12); c.bezierCurveTo(-110, -6, -96 + sw, -80, -70 + sw, -110); c.stroke();
      c.strokeStyle = FUR; c.lineWidth = 15; c.stroke();
      c.beginPath(); c.moveTo(-58, 0); c.bezierCurveTo(-76, -60, -40, -112, 6, -112); c.bezierCurveTo(46, -112, 58, -50, 52, 0); c.closePath(); fs(FUR);
      c.beginPath(); c.moveTo(4, -96); c.bezierCurveTo(30, -90, 40, -40, 30, -4); c.lineTo(0, -4); c.bezierCurveTo(-6, -40, -8, -80, 4, -96); c.fillStyle = WHITE; c.fill();
      c.strokeStyle = FUR2; c.lineWidth = 5; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-50 + i * 12, -70 + i * 14); c.quadraticCurveTo(-36 + i * 12, -60 + i * 14, -30 + i * 12, -70 + i * 14); c.stroke(); }
      rr(4, -44, 22, 46, 10); fs(WHITE, 4); rr(28, -44, 22, 46, 10); fs(WHITE, 4);
      ell(-34, -2, 30, 12); fs(FUR, 4);
      // голова
      c.save(); c.translate(hx, hy); c.rotate(p.tilt || 0);
      const eb = p.earBack || 0;
      c.save(); c.translate(-26, -34); c.rotate(-0.25 - eb * 0.9); c.beginPath(); c.moveTo(-14, 10); c.lineTo(0, -34); c.lineTo(16, 10); c.closePath(); fs(FUR); c.beginPath(); c.moveTo(-6, 6); c.lineTo(0, -20); c.lineTo(8, 6); c.fillStyle = '#f1a3b4'; c.fill(); c.restore();
      c.save(); c.translate(26, -34); c.rotate(0.25 + eb * 0.9); c.beginPath(); c.moveTo(-16, 10); c.lineTo(0, -34); c.lineTo(14, 10); c.closePath(); fs(FUR); c.beginPath(); c.moveTo(-8, 6); c.lineTo(0, -20); c.lineTo(6, 6); c.fillStyle = '#f1a3b4'; c.fill(); c.restore();
      ell(0, 0, 50, 44); fs(FUR);
      c.strokeStyle = FUR2; c.lineWidth = 5; for (const dx of [-10, 0, 10]) { c.beginPath(); c.moveTo(dx, -42); c.lineTo(dx, -28); c.stroke(); }
      ell(8, 22, 22, 15); c.fillStyle = WHITE; c.fill();
      eyes(p, false);
      c.beginPath(); c.moveTo(4, 14); c.lineTo(14, 14); c.lineTo(9, 20); c.closePath(); fs('#f39aa8', 3);
      c.strokeStyle = OUT; c.lineWidth = 3; c.beginPath(); c.moveTo(9, 20); c.quadraticCurveTo(4, 28, -2, 25); c.moveTo(9, 20); c.quadraticCurveTo(14, 28, 20, 25); c.stroke();
      c.strokeStyle = '#ffffffcc'; c.lineWidth = 2;
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(9 + s * 16, 20 + i * 4); c.quadraticCurveTo(9 + s * 44, 14 + i * 8, 9 + s * 70, 18 + i * 12); c.stroke(); }
      c.restore();
    } else {
      c.save(); c.translate(hx, hy); c.rotate(p.tilt || 0); eyes(p, true); c.restore();
    }
    c.restore();
  }
  function eyes(p, glow) {
    const pw = lerp(3.5, 12, p.pupil || 0);
    for (const ex of [-17, 23]) {
      if (p.blink) { if (!glow) { c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.arc(ex, -4, 11, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); } continue; }
      if (glow) {
        if ((p.glow || 0) <= 0) continue;
        c.globalAlpha = p.glow; c.shadowColor = '#c8ff7a'; c.shadowBlur = 26;
        ell(ex, -4, 14, 16); c.fillStyle = '#d8ff8a'; c.fill(); c.shadowBlur = 0;
        ell(ex + (p.look || 0), -4, pw, 13); c.fillStyle = '#0d1a06'; c.fill();
        c.globalAlpha = 1;
      } else {
        ell(ex, -4, 14, 16); fs('#cdf08a', 4);
        ell(ex + (p.look || 0), -4, pw, 13); c.fillStyle = OUT; c.fill();
        c.fillStyle = '#fff'; ell(ex + 4, -10, 3.5, 3.5); c.fill();
      }
    }
  }
  function catArch(x, y, p, pass) {
    // стоит дугой мордой влево, шерсть дыбом
    c.save(); c.translate(x, y); c.scale(-1.25 * p.pop, 1.25 * (2 - p.pop));
    const a = p.arch, f = p.puff;
    const hump = lerp(40, 92, a);
    const HX = 96, HY = -96;
    if (pass === 'body') {
      const tw = 13 + 16 * f;
      c.lineCap = 'round';
      c.strokeStyle = OUT; c.lineWidth = tw + 10;
      c.beginPath(); c.moveTo(-70, -86); c.bezierCurveTo(-120, -110, -96, -190, -110 + Math.sin(T * 7) * 3, -228); c.stroke();
      c.strokeStyle = FUR; c.lineWidth = tw; c.stroke();
      if (f > 0.2) { c.strokeStyle = FUR; c.lineWidth = 4; for (let i = 0; i < 6; i++) { const yy = -110 - i * 20, xx = -104 + Math.sin(i) * 4; c.beginPath(); c.moveTo(xx - tw / 2, yy); c.lineTo(xx - tw / 2 - 9 * f, yy - 6); c.moveTo(xx + tw / 2, yy); c.lineTo(xx + tw / 2 + 9 * f, yy - 6); c.stroke(); } }
      for (const [lx, col] of [[-56, FUR2], [44, '#dcdae6'], [-34, FUR], [64, WHITE]]) limb(lx, -78, lx + (lx > 0 ? 6 : -6), -6, 17, col);
      for (const lx of [-62, -40, 50, 70]) { ell(lx, -4, 13, 7); fs(lx > 0 ? WHITE : FUR, 4); }
      c.beginPath(); c.moveTo(-84, -76);
      const n = 16;
      for (let i = 0; i <= n; i++) {
        const k = i / n, px = lerp(-84, 80, k), py = -84 - Math.sin(k * Math.PI) * hump;
        c.lineTo(px, py - (i % 2 ? f * 12 : 0));
      }
      c.quadraticCurveTo(84, -60, 60, -62); c.quadraticCurveTo(0, -50, -84, -76); c.closePath(); fs(FUR);
      c.strokeStyle = FUR2; c.lineWidth = 5; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-30 + i * 22, -84 - hump * 0.8); c.lineTo(-24 + i * 22, -70 - hump * 0.4); c.stroke(); }
      c.save(); c.translate(HX, HY);
      c.save(); c.translate(-24, -28); c.rotate(-1.15); c.beginPath(); c.moveTo(-13, 9); c.lineTo(0, -28); c.lineTo(14, 9); c.closePath(); fs(FUR); c.restore();
      c.save(); c.translate(24, -28); c.rotate(1.15); c.beginPath(); c.moveTo(-14, 9); c.lineTo(0, -28); c.lineTo(13, 9); c.closePath(); fs(FUR); c.restore();
      ell(0, 0, 46, 40); fs(FUR); ell(8, 20, 21, 14); c.fillStyle = WHITE; c.fill();
      c.strokeStyle = OUT; c.lineWidth = 5; c.beginPath(); c.moveTo(-32, -24); c.lineTo(-8, -13); c.moveTo(44, -24); c.lineTo(22, -13); c.stroke();
      eyes({ pupil: 0.1, glow: p.glow, look: 3 }, false);
      if (p.hiss > 0) {
        ell(9, 28, 14, 4 + 11 * p.hiss); fs('#8a2f45', 4);
        c.fillStyle = '#fff'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(9 + s * 10, 24); c.lineTo(9 + s * 7, 24 + 9 * p.hiss); c.lineTo(9 + s * 4, 24); c.fill(); }
      } else { c.beginPath(); c.moveTo(4, 14); c.lineTo(14, 14); c.lineTo(9, 20); c.closePath(); fs('#f39aa8', 3); }
      c.strokeStyle = '#ffffffcc'; c.lineWidth = 2;
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(9 + s * 18, 18 + i * 4); c.quadraticCurveTo(9 + s * 44, 10 + i * 8, 9 + s * 66, 12 + i * 12); c.stroke(); }
      c.restore();
    } else {
      c.save(); c.translate(HX, HY); eyes({ pupil: 0.1, glow: p.glow, look: 3 }, true); c.restore();
    }
    c.restore();
  }

  // ---------- кошмары ----------
  function nmBody(n) {
    const t = T + n.ph, s = n.s || 1;
    c.save(); c.translate(n.x, n.y); c.scale(s * (n.flip || 1), s);
    if (n.type === 'shadow') {
      c.beginPath(); c.moveTo(-50, 0); c.quadraticCurveTo(-54, -100, 0, -104 + Math.sin(t * 4) * 4); c.quadraticCurveTo(54, -100, 50, 0);
      for (let i = 0; i < 4; i++) { const xx = 50 - (i + 1) * 25; c.quadraticCurveTo(xx + 12, 14 + Math.sin(t * 6 + i) * 6, xx, 0); }
      fs('#3b2457');
    } else if (n.type === 'spider') {
      c.strokeStyle = OUT; c.lineWidth = 6; c.lineCap = 'round';
      for (let i = 0; i < 4; i++) { const a = Math.sin(t * 12 + i * 1.7) * 8; c.beginPath(); c.moveTo(0, -24); c.lineTo(-30 + i * 20, -58 + a); c.lineTo(-44 + i * 28, 0); c.stroke(); }
      ell(4, -26, 30, 22); fs('#1f1230');
    } else if (n.type === 'creaker') {
      const wob = Math.sin(t * 8) * 0.06;
      c.rotate(wob); rr(-46, -96, 92, 96, 10); fs('#5a3a24');
      c.strokeStyle = '#2d1a0e'; c.lineWidth = 4; for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(-46, -96 + i * 32); c.lineTo(46, -96 + i * 32); c.stroke(); }
      c.strokeStyle = '#ffb04a'; c.lineWidth = 4; c.beginPath(); c.moveTo(-24, -30); for (let i = 1; i <= 6; i++) c.lineTo(-24 + i * 8, -30 + (i % 2 ? -8 : 6)); c.stroke();
    } else if (n.type === 'bogey') {
      c.beginPath(); for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, rad = 120 + (i % 2 ? 14 : 0) + Math.sin(t * 2 + i) * 4; c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad * 0.9); } c.closePath(); fs('#1f2a22');
      c.fillStyle = '#c8c0a0'; c.beginPath(); c.moveTo(-70, -80); c.lineTo(-100, -170); c.lineTo(-30, -96); c.moveTo(30, -96); c.lineTo(60, -175); c.lineTo(80, -70); c.fill();
    }
    c.restore();
  }
  function nmGlow(n) {
    const t = T + n.ph, s = n.s || 1;
    c.save(); c.translate(n.x, n.y); c.scale(s * (n.flip || 1), s);
    const blink = Math.sin(t * 1.3 + n.ph * 3) > 0.96;
    const E = { shadow: [[-14, -60], [14, -60], 9, '#ffd84a'], spider: [[-8, -30], [8, -30], 5, '#ff4a5a'], creaker: [[-16, -66], [16, -66], 9, '#ffb04a'], bogey: [[-34, -30], [34, -30], 16, '#ff6a2a'], eyes: [[-14, 0], [14, 0], 8, n.col || '#ffd84a'] }[n.type];
    if (n.type === 'ghost') {
      c.globalAlpha = (n.a ?? 0.55);
      c.beginPath(); c.moveTo(-46, 10); c.quadraticCurveTo(-50, -110, 0, -112 + Math.sin(t * 3) * 6); c.quadraticCurveTo(50, -110, 46, 10);
      for (let i = 0; i < 3; i++) { const xx = 46 - (i + 1) * 31; c.quadraticCurveTo(xx + 15, 26 + Math.sin(t * 5 + i) * 6, xx, 10); }
      c.fillStyle = '#bfeaff'; c.shadowColor = '#9fe0ff'; c.shadowBlur = 30; c.fill(); c.shadowBlur = 0;
      c.fillStyle = '#1a2a40'; ell(-16, -60, 7, 11); c.fill(); ell(10, -60, 7, 11); c.fill(); ell(-4, -32, 8, 6); c.fill();
      c.globalAlpha = 1; c.restore(); return;
    }
    if (!blink && E) {
      c.globalAlpha = n.ea ?? 1;
      c.fillStyle = E[3]; c.shadowColor = E[3]; c.shadowBlur = 22;
      ell(E[0][0], E[0][1], E[2], E[2] * 1.1); c.fill(); ell(E[1][0], E[1][1], E[2], E[2] * 1.1); c.fill();
      c.shadowBlur = 0; c.fillStyle = '#1a0a05'; ell(E[0][0] + 2, E[0][1], E[2] * 0.35, E[2] * 0.8); c.fill(); ell(E[1][0] + 2, E[1][1], E[2] * 0.35, E[2] * 0.8); c.fill();
      c.globalAlpha = 1;
    }
    c.restore();
  }

  // ---------- текст и экранные эффекты ----------
  function zzz(t0, x, y) {
    c.font = '400 40px "Neucha", cursive'; c.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const k = ((T - t0) * 0.45 + i / 3) % 1; if (T < t0 + i * 0.6) continue;
      c.globalAlpha = Math.sin(k * Math.PI) * 0.9; c.fillStyle = '#d8d0ff';
      c.fillText('z', x + k * 50 + Math.sin(k * 6) * 8, y - k * 120);
    }
    c.globalAlpha = 1;
  }
  function screenFx(vig, dark) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    const g = c.createRadialGradient(W / 2, H / 2, W * 0.32, W / 2, H / 2, W * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(5,3,12,${vig})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (dark > 0) { c.fillStyle = `rgba(5,3,12,${dark})`; c.fillRect(0, 0, W, H); }
  }
  function povFx(t) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#cfe8c0'; c.fillRect(0, 0, W, H); c.restore();
    const g = c.createRadialGradient(W / 2, H / 2, W * 0.2, W / 2, H / 2, W * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(4,8,4,0.96)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // усы
    c.strokeStyle = 'rgba(245,245,255,.85)'; c.lineCap = 'round';
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const sw = Math.sin(t * 2 + i) * 6;
      c.lineWidth = 7 - i * 1.5; c.beginPath();
      c.moveTo(W / 2 + s * 150, H + 30); c.quadraticCurveTo(W / 2 + s * (330 + i * 60), H - 150 - i * 50 + sw, W / 2 + s * (620 + i * 40), H - 260 - i * 90 + sw);
      c.stroke();
    }
  }

  // ---------- сцены ----------
  const SHOTS = [
    { name: 'room', dur: 5.6 }, { name: 'close', dur: 4.0 }, { name: 'pov', dur: 4.6 },
    { name: 'lights', dur: 4.2 }, { name: 'advance', dur: 6.6 }, { name: 'title', dur: 4.6 },
  ];
  let acc = 0; SHOTS.forEach(s => { s.t0 = acc; acc += s.dur; });
  const TOTAL = acc;
  const at = n => SHOTS.find(s => s.name === n).t0;
  const CUES = [
    ...[1.0, 3.6].map(t => ({ t, type: 'yawn' })),
    { t: 3.9, type: 'step' }, { t: 4.35, type: 'step' }, { t: 4.8, type: 'step' },
    { t: 4.75, type: 'turn' },
    { t: at('close') + 1.2, type: 'sting' }, { t: at('close') + 2.4, type: 'ears' },
    { t: at('pov'), type: 'drone' },
    ...[0.3, 1.25, 2.2, 3.15, 4.1].map(k => ({ t: at('pov') + k, type: 'heart' })),
    ...[0.8, 1.7, 2.5].map(k => ({ t: at('pov') + k, type: 'eyes' })), { t: at('pov') + 3.0, type: 'creak' },
    { t: at('lights') + 1.3, type: 'click' },
    { t: at('advance') + 0.2, type: 'creakbig' }, { t: at('advance') + 0.6, type: 'rise' },
    { t: at('advance') + 2.2, type: 'puff' }, { t: at('advance') + 4.4, type: 'hiss' },
    { t: at('title') - 0.05, type: 'boom' }, { t: at('title') + 0.6, type: 'outro' },
  ];

  function catState(t) {
    // общий кот для широких планов
    const turn = seg(t, 4.6, 4.85);
    const sx = Math.cos(turn * Math.PI);
    return { sx, sy: 1 - 0.06 * Math.sin(turn * Math.PI), pupil: 0.15, tilt: 0, blink: (t % 3.7) < 0.12 && t < 4.4 };
  }

  function drawWide(t, o) {
    drawRoom(o);
    drawRug();
    drawBlanketAndPillow(o.ownerInBed ? () => { ownerArm(o.reach || 0); ownerLying(o.ownerFace); } : null);
    if (o.nms) o.nms.forEach(nmBody);
    if (o.ownerStand) ownerStand(o.ownerStand.x, 770, o.ownerStand);
    if (o.cat) (o.cat.arch ? catArch : catSit)(640, 905, o.cat, 'body');
    lighting(o.L);
    emissiveRoom(o.L);
    if (o.nms) o.nms.forEach(nmGlow);
    if (o.cat) (o.cat.arch ? catArch : catSit)(640, 905, o.cat, 'glow');
    if (o.zzz != null) zzz(o.zzz, 1080, 500);
  }

  function frame(i) {
    T = i / FPS;
    const sh = SHOTS.find(s => T >= s.t0 && T < s.t0 + s.dur) || SHOTS[SHOTS.length - 1];
    const t = T - sh.t0;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    let dark = 0;

    if (sh.name === 'room') {
      cam(lerp(800, 780, t / sh.dur), 640, lerp(0.8, 0.86, ease(t / sh.dur)));
      const yawn = Math.max(Math.sin(Math.PI * seg(t, 0.9, 2.9)), 0);
      const walkK = seg(t, 3.7, 5.4);
      const cat = catState(t);
      cat.look = 3;
      drawWide(t, {
        L: 1, door: 0.12, chain: 0,
        ownerStand: { x: lerp(1190, 1290, ease(walkK)), stretch: yawn, yawn, eyes: yawn > 0.3 ? 'squeeze' : 'open', blink: (t % 2.8) < 0.12, walk: walkK > 0 && walkK < 1 ? t * 9 : 0, tilt: Math.sin(t * 1.4) * 0.04 },
        cat, zzz: null,
      });
      dark = 1 - seg(t, 0, 0.9);
    }

    else if (sh.name === 'close') {
      const k = t / sh.dur;
      cam(lerp(596, 590, k), lerp(752, 756, k), lerp(3.0, 3.5, ease(k)));
      const pupil = easeOut(seg(t, 1.1, 1.6));
      drawWide(t, {
        L: 1, door: 0.15, chain: 0, ownerStand: null,
        cat: { sx: -1, pupil: lerp(0.15, 1, pupil), earBack: easeOut(seg(t, 2.3, 2.7)), tilt: -0.05 * pupil, look: 5 },
      });
      // блик «тревоги»
      dark = Math.max(1 - seg(t, 0, 0.15), 0);
    }

    else if (sh.name === 'pov') {
      const k = t / sh.dur;
      const beat = [0.3, 1.25, 2.2, 3.15, 4.1].reduce((m, b) => Math.max(m, Math.exp(-Math.pow((t - b) / 0.08, 2))), 0);
      const z = lerp(1.95, 2.45, ease(k)) * (1 + 0.025 * beat);
      cam(300 + Math.sin(t * 1.3) * 6, 470 + Math.sin(t * 0.9) * 5, z, Math.sin(t * 2.1) * 4, Math.cos(t * 1.7) * 3);
      const door = lerp(0.22, 0.42, ease(k));
      const eyesSet = [
        { type: 'eyes', x: 0, y: 340, ph: 0.2, s: 1.0, col: '#ffd84a', t0: 0.8 },
        { type: 'eyes', x: 0, y: 560, ph: 1.4, s: 0.6, col: '#ff4a5a', t0: 1.7 },
        { type: 'eyes', x: 0, y: 450, ph: 2.1, s: 1.3, col: '#ff8a2a', t0: 2.5 },
      ];
      drawRoom({
        L: 1, door, chain: 0, fingers: easeOut(seg(t, 3.0, 3.9)),
        inside: (x0, y0, gap) => {},
      });
      drawRug();
      lighting(0.75);
      emissiveRoom(0.75);
      const gapX = 252 + 130 * door * 0.82;
      for (const e of eyesSet) { if (t < e.t0) continue; e.x = 252 + (gapX - 252) * 0.5 - 4; e.ea = easeOut(seg(t, e.t0, e.t0 + 0.35)); nmGlow(e); }
      povFx(t);
      dark = Math.max(1 - seg(t, 0, 0.12), 0);
    }

    else if (sh.name === 'lights') {
      const L = 1 - easeOut(seg(t, 1.3, 1.55));
      cam(780, 640, lerp(0.86, 0.88, t / sh.dur));
      const cat = { sx: -1, pupil: 0.9, earBack: 0.4, glow: 1 - L, look: 5 };
      drawWide(t, {
        L, door: 0.42, chain: t > 1.3 && t < 1.6 ? 1 : 0,
        ownerInBed: true, ownerFace: { eyes: t < 1.8 ? 'open' : 'closed', yawn: 0, blink: (t % 2.2) < 0.12 },
        reach: Math.sin(Math.PI * seg(t, 0.5, 2.1)),
        nms: [
          { type: 'eyes', x: 284, y: 380, ph: 0.2, s: 0.9, col: '#ffd84a', ea: 0.3 + 0.7 * (1 - L) },
          { type: 'eyes', x: 290, y: 560, ph: 1.0, s: 0.55, col: '#ff4a5a', ea: 0.3 + 0.7 * (1 - L) },
        ],
        cat, zzz: t > 2.4 ? at('lights') + 2.4 : null,
      });
      dark = 1 - seg(t, 0, 0.15);
    }

    else if (sh.name === 'advance') {
      const k = t / sh.dur;
      let cx = lerp(780, 640, ease(seg(t, 0, 4.2))), cy = lerp(640, 700, ease(seg(t, 0, 4.2))), z = lerp(0.88, 1.12, ease(seg(t, 0, 4.2)));
      const zin = ease(seg(t, 5.5, 6.5));
      cx = lerp(cx, 640 - 1.25 * 96, zin); cy = lerp(cy, 905 - 1.25 * 102, zin); z = lerp(z, 4.2, zin);
      const shake = t > 4.4 && t < 5.2 ? (Math.random() - 0.5) * 10 : 0;
      cam(cx, cy, z, shake, shake * 0.6);
      const door = lerp(0.42, 1, easeOut(seg(t, 0.2, 1.2)));
      const recoil = easeOut(seg(t, 4.4, 4.9)) * 60;
      const path = (t0, x0, y0, x1, y1, d) => { const q = ease(seg(t, t0, t0 + d)); return [lerp(x0, x1, q) - (q > 0 ? recoil : 0), lerp(y0, y1, q)]; };
      const nms = [];
      const add = (type, t0, x0, y0, x1, y1, d, s, ph) => { if (t < t0) return; const [x, y] = path(t0, x0, y0, x1, y1, d); nms.push({ type, x, y, s, ph }); };
      nms.push({ type: 'bogey', x: 316, y: 400, s: 0.75 * easeOut(seg(t, 0.6, 1.6)) + 0.01, ph: 0 });
      add('shadow', 0.9, 300, 700, 440, 860, 3.2, 1.25, 0.3);
      add('spider', 1.3, 260, 690, 330, 930, 2.6, 1.1, 1.1);
      add('creaker', 1.9, 330, 700, 400, 980, 3.0, 1.2, 2.2);
      add('shadow', 2.4, 280, 700, 330, 820, 2.8, 0.85, 3.0);
      add('ghost', 1.5, -120, 520, 230, 600, 3.4, 1.0, 0.7);
      add('spider', 2.8, 150, 980, 380, 1010, 2.0, 0.8, 1.9);
      const arch = easeOut(seg(t, 2.1, 2.5)), pop = 1 + 0.12 * Math.sin(Math.PI * seg(t, 2.1, 2.45));
      const cat = t < 2.1 ? { sx: -1, pupil: 1, earBack: 0.7, glow: 1, look: 5 } : { arch: Math.max(arch, 0.01), puff: arch, pop, hiss: easeOut(seg(t, 4.4, 4.6)) * (t < 5.6 ? 1 : 0.6), glow: 1 };
      drawWide(t, {
        L: 0, door, chain: 0, ownerInBed: true, ownerFace: { eyes: 'closed', yawn: 0 }, nms, cat, zzz: at('lights') + 2.4,
      });
      dark = Math.max(1 - seg(t, 0, 0.12), seg(t, 6.3, 6.6));
    }

    else if (sh.name === 'title') {
      c.setTransform(1, 0, 0, 1, 0, 0);
      const g = c.createRadialGradient(W / 2, 420, 30, W / 2, 420, 700); g.addColorStop(0, '#1c1536'); g.addColorStop(1, '#05030c');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      const r2 = srand(5);
      for (let j = 0; j < 80; j++) { const x = r2() * W, y = r2() * H, p = r2() * 6; c.globalAlpha = (0.3 + 0.4 * Math.sin(T * 2 + p)) * seg(t, 0.2, 1.2); c.fillStyle = '#e8e2ff'; ell(x, y, 1 + r2() * 1.6, 1 + r2() * 1.6); c.fill(); }
      c.globalAlpha = 1;
      // глаза
      const blink = t > 1.9 && t < 2.08;
      const ea = easeOut(seg(t, 0.15, 0.7));
      for (const s of [-1, 1]) {
        c.save(); c.translate(W / 2 + s * 120, 420); c.globalAlpha = ea;
        c.shadowColor = '#c8ff7a'; c.shadowBlur = 60; c.fillStyle = '#d8ff8a';
        c.beginPath();
        const hh = blink ? 6 : 62;
        c.moveTo(-90, 0); c.quadraticCurveTo(0, -hh * 1.4, 90, 0); c.quadraticCurveTo(0, hh * 1.4, -90, 0); c.fill();
        c.shadowBlur = 0;
        if (!blink) { c.fillStyle = '#0d1a06'; ell(0, 0, 14 + 8 * Math.sin(t * 0.8) ** 2, 58); c.fill(); c.fillStyle = '#fff'; ell(-24, -24, 10, 10); c.fill(); }
        c.restore();
      }
      c.globalAlpha = easeOut(seg(t, 1.0, 1.8));
      c.textAlign = 'center'; c.font = `400 ${LANG === 'en' ? 150 : 140}px "Neucha", cursive`;
      c.fillStyle = '#f4d58d'; c.shadowColor = 'rgba(244,213,141,.55)'; c.shadowBlur = 40;
      c.fillText(TITLE, W / 2, 760 + (1 - c.globalAlpha) * 30);
      c.shadowBlur = 0; c.globalAlpha = 1;
      dark = seg(t, sh.dur - 0.6, sh.dur);
    }

    screenFx(sh.name === 'title' ? 0 : 0.55, dark);
    return cv.toDataURL('image/jpeg', 0.92);
  }

  window.Intro = { frames: Math.round(TOTAL * FPS), fps: FPS, total: TOTAL, frame, cues: CUES };
})();
