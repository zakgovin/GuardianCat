// Сценарий трейлера. Подключается к prototype/index.html и использует его движок.
// Каждый кадр: Trailer.frame(i) -> JPEG dataURL 1080x1920.
(() => {
  'use strict';
  const FPS = 30;
  const TW = 1080, TH = 1920;
  const SRC_H = 600; // без нижней панели кнопок
  const GW = 1080, GH = Math.round(1080 * SRC_H / 1000), GX = 0, GY = 640;
  const tc = document.createElement('canvas'); tc.width = TW; tc.height = TH;
  const tx = tc.getContext('2d');
  const L = window.TRAILER_LANG === 'en' ? 'en' : 'ru';
  LANG = L;

  // Останавливаем собственный цикл игры: дальше время двигает только трейлер.
  frame = function () {};
  Math.random = rng(20261128);

  const TXT = {
    ru: {
      caps: [
        ['Ночь. Хозяйка спит.', 'Но не все в этом доме спят…'],
        ['Из темноты к кровати ползут кошмары', ''],
        ['Кот защищает её сон', 'Бьёт взглядом и прихлопывает лапой'],
        ['Но каждый удар шумит', 'Хозяйка проснётся — ночь проиграна'],
        ['Ковёр и песок глушат топот', 'Выбирай, куда бить'],
        ['Рык сметает все линии, кроме твоей', 'Громко. Но иногда очень надо'],
        ['Невидимок выдаёт кошачье чутьё', ''],
        ['Накопи сонной пыли и позови тигра', 'Он просто лежит. Этого достаточно.'],
      ],
      chips: ['', '', 'клик — лапа  ·  W / S — линия', 'паркет ×1  ·  скрип ×1.8', 'ковёр ×0.4  ·  песок ×0.2', 'Q — рык', 'E — чутьё', 'тигр  ·  ✦ 1500'],
      brand: 'прототип', endSub: 'Играбельный прототип', endSmall: 'Играй в браузере  ·  RU / EN',
    },
    en: {
      caps: [
        ['Night. The owner is asleep.', 'But not everyone in this house is sleeping…'],
        ['Nightmares crawl out of the dark toward her bed', ''],
        ['The cat guards her sleep', 'Glares at them and swats with his paw'],
        ['But every swat makes noise', 'If she wakes up, the night is lost'],
        ['Rugs and sand muffle the thump', 'Choose where to strike'],
        ['A growl sweeps every lane but yours', 'Loud. But sometimes you need it'],
        ['Cat sense reveals the invisible ones', ''],
        ['Save up dream dust and call the tiger', 'He just lies there. That’s enough.'],
      ],
      chips: ['', '', 'click — swat  ·  W / S — lane', 'parquet ×1  ·  creak ×1.8', 'rug ×0.4  ·  sand ×0.2', 'Q — growl', 'E — sense', 'tiger  ·  ✦ 1500'],
      brand: 'prototype', endSub: 'Playable prototype', endSmall: 'Play in your browser  ·  RU / EN',
    },
  }[L];
  const URL_TEXT = 'gamegestalt.net/guardiancat';

  // ---------- события для звуковой дорожки ----------
  const events = [];
  let T = 0;
  const origKill = kill;
  kill = function (e, how) { if (!e.dead) events.push({ t: T, type: 'pop' }); return origKill(e, how); };
  const origAddText = addText;
  addText = function (x, y, text, ...rest) { if (text === t('snore')) events.push({ t: T, type: 'snore' }); return origAddText(x, y, text, ...rest); };

  // ---------- помощники ----------
  const colX = c => FX0 + CW * (c + 0.5);
  function trailerMap() {
    const grid = []; for (let l = 0; l < LANES; l++) grid.push(new Array(COLS).fill('floor'));
    const carpets = [{ l: 1, c: 2, lh: 2, cw: 2 }], sands = [{ l: 3, c: 5 }], creaks = [{ l: 0, c: 5 }, { l: 4, c: 3 }, { l: 3, c: 2 }, { l: 4, c: 6 }];
    carpets.forEach(r => { for (let l = r.l; l < r.l + r.lh; l++) for (let c = r.c; c < r.c + r.cw; c++) grid[l][c] = 'carpet'; });
    sands.forEach(s => grid[s.l][s.c] = 'sand'); creaks.forEach(k => grid[k.l][k.c] = 'creak');
    return { grid, carpets, sands, creaks };
  }
  function base(cat) {
    P.cat = cat; P.owned[cat] = true; P.dust = 0;
    P.up.pawSize = 2; P.up.pawDmg = 2; P.up.purr = 5; P.up.sense = 0;
    Object.keys(EN).forEach(k => P.seen[k] = true);
    S = makeNight(1);
    S.dur = 40; S.spawns = []; S.hints = []; S.map = trailerMap();
    S.growlT = 0; S.lane = 2; S.catY = laneY(2); S.mouse.in = false; S.zzzT = 0.2;
    screen = 'night';
  }
  function spawnE(type, lane, x, spdMul = 2.4) {
    const def = EN[type];
    S.enemies.push({ type, def, lane, x, y: laneY(lane) + (Math.random() * 12 - 6), hp: def.hp, maxHp: def.hp,
      spd: def.spd * spdMul, r: def.r, flash: 0, ph: Math.random() * 6, revealT: 0, dead: false });
  }
  const taps = [];
  function pawXY(x, y) {
    S.pawT = 0;
    const v = stats().pawNoise * SURF[surfAt(x, y)].k;
    events.push({ t: T, type: 'paw', v });
    taps.push({ x, y, t: T });
    paw(x, y);
  }
  function pawLane(lane) {
    const e = S.enemies.filter(e => !e.dead && e.lane === lane).sort((a, b) => a.x - b.x)[0];
    if (e) pawXY(e.x, e.y);
  }
  function doGrowl() { S.growlT = 0; events.push({ t: T, type: 'growl' }); growl(); }
  function doSense() { S.senseCdT = 0; events.push({ t: T, type: 'sense' }); sense(); }

  // ---------- сцены ----------
  const scenes = [
    { dur: 3.0, setup() { base('murka'); S.wake = 0; }, acts: [] },
    { dur: 3.4, setup() {
        spawnE('shadow', 0, 1030); spawnE('shadow', 1, 1090); spawnE('spider', 2, 1050, 1.6);
        spawnE('shadow', 3, 1010); spawnE('creaker', 4, 1120); spawnE('shadow', 4, 1240);
      }, acts: [] },
    { dur: 4.0, setup() {
        S.enemies = []; S.wake = 4; S.lane = 2; S.catY = laneY(2);
        spawnE('spider', 2, 720, 1.2); spawnE('shadow', 2, 930); spawnE('shadow', 1, 600, 1.2);
        spawnE('shadow', 3, 650, 1.2); spawnE('shadow', 0, 820, 1.4);
      }, acts: [[0.5, () => pawLane(1)], [1.1, () => pawLane(3)], [1.8, () => setLane(0)], [2.9, () => pawLane(2)]] },
    { dur: 4.0, setup() {
        S.enemies = []; S.wake = 18; S.lane = 2; S.catY = laneY(2);
        spawnE('shadow', 0, colX(5) + 10, 0.4); spawnE('shadow', 4, colX(3) + 8, 0.4);
        spawnE('shadow', 3, colX(2) + 8, 0.4); spawnE('creaker', 1, 900, 0.6);
      }, acts: [[0.4, () => pawLane(0)], [1.0, () => pawLane(4)], [1.6, () => pawLane(3)], [2.2, () => pawLane(1)],
        [2.6, () => pawLane(1)], [3.0, () => pawXY(colX(6), laneY(4)), ], [3.05, () => { S.tossT = 1.2; }]] },
    { dur: 3.6, setup() {
        S.enemies = []; S.wake = 76; S.quietT = 0; S.lane = 2; S.catY = laneY(2);
        spawnE('shadow', 1, colX(2) + 20, 0.3); spawnE('shadow', 2, colX(3), 0.3); spawnE('spider', 3, colX(5) + 10, 0.2);
      }, acts: [[0.3, () => pawLane(1)], [0.8, () => pawLane(2)], [1.3, () => pawLane(3)]],
      tick(lt, dt) { if (lt > 1.6) S.wake = Math.max(0, S.wake - 22 * dt); } },
    { dur: 3.8, setup() {
        S.enemies = []; S.wake = 12; S.lane = 2; S.catY = laneY(2); S.growlT = 0;
        [[0, 560], [0, 800], [1, 640], [1, 900], [3, 520], [3, 760], [4, 680], [4, 940]].forEach(([l, x], i) => spawnE(i % 3 ? 'shadow' : 'spider', l, x, 1.3));
        spawnE('shadow', 2, 760, 1.3); spawnE('shadow', 2, 980, 1.3);
      }, acts: [[1.1, doGrowl]] },
    { dur: 3.8, setup() {
        S.enemies = []; S.wake = 30; S.lane = 2; S.catY = laneY(2); S.senseT = 0; S.senseCdT = 0;
        spawnE('ghost', 0, 700, 1); spawnE('ghost', 1, 860, 1); spawnE('ghost', 3, 620, 1); spawnE('ghost', 4, 780, 1);
        spawnE('shadow', 2, 820, 1);
      }, acts: [[1.3, doSense], [2.0, () => pawLane(1)], [2.5, () => pawLane(3)], [3.0, () => pawLane(0)]] },
    { dur: 4.0, setup() {
        base('tiger'); S.wake = 8; S.snoreT = 1.6;
        const lanes = [0, 1, 2, 3, 4];
        for (let k = 0; k < 3; k++) lanes.forEach(l => spawnE(k === 1 && l === 2 ? 'bugbear' : ['shadow', 'spider', 'creaker', 'ghost'][(l + k) % 4], l, 420 + k * 230 + l * 25, 3.2));
      }, acts: [] },
    { dur: 4.2, end: true, setup() { events.push({ t: T, type: 'chime' }); }, acts: [] },
  ];
  let acc = 0; scenes.forEach(s => { s.start = acc; acc += s.dur; });
  const TOTAL = acc;
  const frames = Math.round(TOTAL * FPS);
  let cur = -1, fired = new Set();

  // ---------- оформление ----------
  const stars = Array.from({ length: 70 }, (_, i) => ({ x: Math.random() * TW, y: Math.random() < 0.5 ? Math.random() * 560 : 1340 + Math.random() * 560, r: 0.8 + Math.random() * 2, ph: Math.random() * 6 }));
  const FD = '"Neucha", cursive', FB2 = '"Nunito", sans-serif';
  function bg() {
    const g = tx.createLinearGradient(0, 0, 0, TH);
    g.addColorStop(0, '#0c0917'); g.addColorStop(0.5, '#171230'); g.addColorStop(1, '#0c0917');
    tx.fillStyle = g; tx.fillRect(0, 0, TW, TH);
    for (const s of stars) { tx.globalAlpha = 0.35 + 0.35 * Math.sin(T * 2 + s.ph); tx.fillStyle = '#e8e2ff'; tx.beginPath(); tx.arc(s.x, s.y, s.r, 0, 7); tx.fill(); }
    tx.globalAlpha = 1;
  }
  function wrap(text, maxW) {
    const words = text.split(' '), lines = []; let line = '';
    for (const w of words) { const tt = line ? line + ' ' + w : w; if (tx.measureText(tt).width > maxW && line) { lines.push(line); line = w; } else line = tt; }
    if (line) lines.push(line); return lines;
  }
  function caption(main, sub, lt, dur) {
    const a = Math.min(1, lt / 0.35) * Math.min(1, (dur - lt) / 0.2);
    const dy = (1 - Math.min(1, lt / 0.35)) * 30;
    tx.save(); tx.globalAlpha = Math.max(0, a); tx.textAlign = 'center';
    tx.font = '400 96px ' + FD; const lines = wrap(main, 960);
    const lh = 104, blockH = lines.length * lh + (sub ? 70 : 0);
    let y = 340 - blockH / 2 + 80 + dy;
    tx.fillStyle = '#f4d58d'; tx.shadowColor = 'rgba(244,213,141,.35)'; tx.shadowBlur = 24;
    lines.forEach((ln, i) => tx.fillText(ln, TW / 2, y + i * lh));
    tx.shadowBlur = 0;
    if (sub) { tx.font = '700 42px ' + FB2; tx.fillStyle = '#c9c0e0'; tx.fillText(sub, TW / 2, y + (lines.length - 1) * lh + 80, 980); }
    tx.restore();
  }
  function chip(text, lt, dur) {
    if (!text) return;
    const a = Math.max(0, Math.min(1, (lt - 0.25) / 0.3) * Math.min(1, (dur - lt) / 0.2));
    tx.save(); tx.globalAlpha = a; tx.font = '800 44px ' + FB2; tx.textAlign = 'center';
    const w = tx.measureText(text).width + 80, x = TW / 2 - w / 2, y = 1420;
    tx.beginPath(); tx.roundRect(x, y, w, 88, 44); tx.fillStyle = '#2a2244'; tx.fill(); tx.strokeStyle = '#f4d58d'; tx.lineWidth = 3; tx.stroke();
    tx.fillStyle = '#ece6f7'; tx.fillText(text, TW / 2, y + 59);
    tx.restore();
  }
  function brand() {
    tx.save(); tx.textAlign = 'center'; tx.font = '400 48px ' + FD; tx.fillStyle = '#a59cbd';
    tx.fillText(t('title') + '  ·  ' + TXT.brand, TW / 2, 1800);
    tx.restore();
  }
  function gameFrame() {
    tx.save();
    tx.shadowColor = 'rgba(140,120,255,.35)'; tx.shadowBlur = 40;
    tx.beginPath(); tx.roundRect(GX, GY, GW, GH, 0); tx.fillStyle = '#191428'; tx.fill();
    tx.shadowBlur = 0; tx.clip();
    tx.drawImage(cv, 0, 0, 1000, SRC_H, GX, GY, GW, GH);
    tx.restore();
    const sx = GW / 1000, sy = GH / SRC_H;
    for (const p of taps) {
      const k = (T - p.t) / 0.5; if (k < 0 || k > 1) continue;
      const x = GX + p.x * sx, y = GY + p.y * sy;
      tx.strokeStyle = 'rgba(255,255,255,' + (1 - k) + ')'; tx.lineWidth = 5;
      tx.beginPath(); tx.arc(x, y, 26 + 50 * k, 0, 7); tx.stroke();
      if (k < 0.3) { tx.fillStyle = 'rgba(255,255,255,' + (0.7 - k * 2) + ')'; tx.beginPath(); tx.arc(x, y, 18, 0, 7); tx.fill(); }
    }
  }
  function endCard(lt) {
    bg();
    // большой кот
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.translate(560, 400); ctx.scale(4.4, 4.4); drawCat(0, 0, 'murka', T); ctx.restore();
    const ap = (d) => Math.max(0, Math.min(1, (lt - d) / 0.5));
    tx.save();
    tx.globalAlpha = ap(0.1);
    const g = tx.createRadialGradient(TW / 2, 980, 50, TW / 2, 980, 520); g.addColorStop(0, 'rgba(244,213,141,.16)'); g.addColorStop(1, 'rgba(244,213,141,0)');
    tx.fillStyle = g; tx.fillRect(0, 400, TW, 1200);
    tx.drawImage(cv, 0, 640, 1080, 713);
    tx.textAlign = 'center';
    tx.globalAlpha = ap(0.3); tx.font = '400 150px ' + FD; tx.fillStyle = '#f4d58d'; tx.shadowColor = 'rgba(244,213,141,.4)'; tx.shadowBlur = 30;
    tx.fillText(t('title'), TW / 2, 470 - (1 - ap(0.3)) * 30); tx.shadowBlur = 0;
    tx.globalAlpha = ap(0.6); tx.font = '700 50px ' + FB2; tx.fillStyle = '#c9c0e0'; tx.fillText(TXT.endSub, TW / 2, 560);
    tx.globalAlpha = ap(1.0);
    tx.font = '800 54px ' + FB2; const w = tx.measureText(URL_TEXT).width + 90;
    tx.beginPath(); tx.roundRect(TW / 2 - w / 2, 1440, w, 110, 55); tx.fillStyle = '#f4d58d'; tx.fill();
    tx.fillStyle = '#2a1f08'; tx.fillText(URL_TEXT, TW / 2, 1513);
    tx.globalAlpha = ap(1.3); tx.font = '700 40px ' + FB2; tx.fillStyle = '#a59cbd'; tx.fillText(TXT.endSmall, TW / 2, 1640);
    tx.restore();
  }

  function frameAt(i) {
    T = i / FPS;
    let si = scenes.findIndex(s => T >= s.start && T < s.start + s.dur); if (si < 0) si = scenes.length - 1;
    const sc = scenes[si], lt = T - sc.start;
    if (si !== cur) {
      cur = si; fired = new Set(); sc.setup();
      if (si > 0 && !sc.end) events.push({ t: T, type: 'whoosh' });
    }
    if (sc.end) { endCard(lt); }
    else {
      sc.acts.forEach((a, k) => { if (!fired.has(k) && lt >= a[0]) { fired.add(k); a[1](); } });
      if (sc.tick) sc.tick(lt, 1 / FPS);
      S.t = T; S.mouse.in = false;
      update(1 / FPS);
      if (S.wake > 95) S.wake = 95;
      screen = 'night';
      draw();
      bg(); gameFrame();
      caption(TXT.caps[si][0], TXT.caps[si][1], lt, sc.dur);
      chip(TXT.chips[si], lt, sc.dur);
      brand();
    }
    // переходы
    let dark = 0;
    if (si === 0) dark = 1 - Math.min(1, lt / 0.8);
    else if (lt < 0.18) dark = 1 - lt / 0.18;
    if (!sc.end && sc.dur - lt < 0.12) dark = Math.max(dark, (0.12 - (sc.dur - lt)) / 0.12 * 0.8);
    if (si === scenes.length - 1 && sc.dur - lt < 0.4) dark = Math.max(dark, 1 - (sc.dur - lt) / 0.4);
    if (dark > 0) { tx.fillStyle = 'rgba(8,6,14,' + dark + ')'; tx.fillRect(0, 0, TW, TH); }
    return tc.toDataURL('image/jpeg', 0.92);
  }

  window.Trailer = { frames, fps: FPS, total: TOTAL, frame: frameAt, events };
})();
