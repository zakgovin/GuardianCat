// Рендер вступления: node tools/intro/record.js ru|en <out.mp4|dir> <cues.json> [кадры для превью через запятую]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const [lang = 'ru', out, outCues, preview] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 600, height: 600 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(l => { window.INTRO_LANG = l; }, lang);
  await page.goto('file://' + path.join(__dirname, 'intro.html'));
  await page.evaluate(async () => { await document.fonts.ready; await document.fonts.load('400 140px Neucha', 'Кот-хранитель Guardian Cat z'); });
  const { frames, fps, total } = await page.evaluate(() => ({ frames: Intro.frames, fps: Intro.fps, total: Intro.total }));
  if (preview) {
    for (const i of preview.split(',').map(Number)) {
      const d = await page.evaluate(i => Intro.frame(i), i);
      fs.writeFileSync(path.join(out, `i${i}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
    }
  } else {
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = 0; i < frames; i++) {
      const d = await page.evaluate(i => Intro.frame(i), i);
      if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }
  fs.writeFileSync(outCues, JSON.stringify({ total, events: await page.evaluate(() => Intro.cues) }));
  if (errors.length) console.error('PAGE ERRORS', errors);
  await browser.close();
})();
