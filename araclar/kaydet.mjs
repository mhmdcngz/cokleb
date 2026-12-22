// node kaydet.mjs [adres] [cikti.mp4] : sitenin girişini Edge'de kaydırıp kare kare çeker, MP4 yapar
// Önce bu klasörde: npm i playwright-core ffmpeg-static (kayıttan sonra node_modules silinebilir)
import { chromium } from 'playwright-core';
import ffmpeg from 'ffmpeg-static';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ADRES = process.argv[2] || 'https://cokleb.vercel.app/';
const CIKTI = path.resolve(process.argv[3] || '../videolar/readme-kaydirma.mp4');
const W = 1280, H = 720, FPS = 30;
// Zaman çizelgesi (saniye, giriş içindeki konum 0..1). Duraklarda bekler.
const PLAN = [
  { sure: 1.0, bas: 0, son: 0 },        // açılış
  { sure: 4.5, bas: 0, son: 0.37 },     // düşüş, kavrulma, seçim
  { sure: 1.0, bas: 0.37, son: 0.37 },  // "Hangisini yapalım?"
  { sure: 6.5, bas: 0.37, son: 1 },     // kalıp, bar, kırılma, kesit
  { sure: 2.0, bas: 1, son: 1 },        // etiketler ve düğme
];
const yumusak = (t) => t * t * (3 - 2 * t);

const KLASOR = fs.mkdtempSync(path.join(path.dirname(CIKTI), 'kareler-'));
const tarayici = await chromium.launch({ channel: 'msedge', headless: true });
const sayfa = await tarayici.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await sayfa.goto(ADRES, { waitUntil: 'networkidle' });
await sayfa.addStyleTag({ content: '.surum-dugme,.wa-float{display:none!important}' });

const aralik = await sayfa.evaluate(() => {
  const h = document.getElementById('hero');
  return { ust: h.offsetTop, boy: h.offsetHeight - innerHeight };
});
const git = (oran) => sayfa.evaluate((y) => window.scrollTo(0, y), Math.round(aralik.ust + oran * aralik.boy));
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const cerceve = () => sayfa.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

// Isınma: kareler insin diye bir kez yavaşça baştan sona geç
for (let o = 0; o <= 1.0001; o += 0.01) { await git(o); await bekle(120); }
await sayfa.waitForLoadState('networkidle');
await git(0); await bekle(1500);

let n = 0;
for (const p of PLAN) {
  const adet = Math.round(p.sure * FPS);
  for (let i = 0; i < adet; i++) {
    await git(p.bas + (p.son - p.bas) * yumusak(i / adet));
    await cerceve(); await bekle(40); await cerceve();
    await sayfa.screenshot({ path: path.join(KLASOR, `${String(n++).padStart(4, '0')}.png`) });
  }
}
await tarayici.close();

await new Promise((tamam, hata) => {
  const p = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(KLASOR, '%04d.png'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', CIKTI], { stdio: 'inherit' });
  p.on('exit', (k) => (k === 0 ? tamam() : hata(new Error('ffmpeg ' + k))));
});
fs.rmSync(KLASOR, { recursive: true });
console.log(`${n} kare -> ${CIKTI} (${(fs.statSync(CIKTI).size / 1e6).toFixed(1)} MB)`);
