// Рендер трейлера: node tools/trailer/record.js ru|en <out-video.mp4> <out-events.json> [preview-frames]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const lang = process.argv[2] || 'ru';
const outVideo = process.argv[3];
const outEvents = process.argv[4];
const preview = process.argv[5]; // "30,120,300" — сохранить отдельные кадры в PNG вместо видео
const root = path.resolve(__dirname, '../..');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('file://' + path.join(root, 'prototype/index.html'));
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(['400 96px Neucha', '400 40px Nunito', '700 40px Nunito', '800 40px Nunito'].map(f => document.fonts.load(f)));
  });
  await page.evaluate(l => { window.TRAILER_LANG = l; }, lang);
  await page.addScriptTag({ path: path.join(__dirname, 'trailer.js') });
  await page.waitForTimeout(100);
  const { frames, fps, total } = await page.evaluate(() => ({ frames: Trailer.frames, fps: Trailer.fps, total: Trailer.total }));

  if (preview) {
    const want = new Set(preview.split(',').map(Number));
    const max = Math.max(...want);
    for (let i = 0; i <= max; i++) {
      const d = await page.evaluate(i => Trailer.frame(i), i);
      if (want.has(i)) fs.writeFileSync(path.join(outVideo, `f${i}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
    }
  } else {
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', outVideo], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = 0; i < frames; i++) {
      const d = await page.evaluate(i => Trailer.frame(i), i);
      const buf = Buffer.from(d.split(',')[1], 'base64');
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
  }
  const events = await page.evaluate(() => Trailer.events);
  fs.writeFileSync(outEvents, JSON.stringify({ total, events }));
  if (errors.length) console.error('PAGE ERRORS', errors);
  await browser.close();
})();
