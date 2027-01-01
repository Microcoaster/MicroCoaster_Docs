/* Fabrique les images de assets/img/assembly à partir de data/assemblies.json :
     <id>-840.webp, <id>-1680.webp   l'assemblage terminé (image fixe)
     <id>.webp                        la boucle animée, 840 px de large
   node data/assemblies/render.mjs                 tout
   node data/assemblies/render.mjs <id> [<id>…]    certains assemblages
   node data/assemblies/render.mjs --shots <dossier> <id> <t,t,…> [az,el,recul]   images de contrôle (PNG)

   node data/assemblies/render.mjs --scene <id> [<id>…]   la vue 3D de la page (data/scenes/<id>.json)

   node data/assemblies/render.mjs --plates <id> [<id>…]   les images du montage d'un circuit (assets/img/manual/<id>3d), depuis sa vue 3D

   Le rendu se fait dans Chrome sans fenêtre (render.html, render-scene.js), piloté par son port de débogage ; l'encodage,
   par Pillow (data/assemblies/encode.py). Rien n'est installé : il faut Chrome et Python avec Pillow sur la machine. */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..', '..');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FPS = 16, WIDTH = 840, OVER = 2, FADE = 0.5;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = url === '/assemblies.json' ? path.join(root, 'data', 'assemblies.json') : /^\/scenes\//.test(url) ? path.join(root, 'data', url) : /^\/(vendor|models|js|img)\//.test(url) ? path.join(root, 'assets', url) : path.join(here, url);
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'assemblies-'));
const debug = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${debug}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--window-size=1700,1100', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', `http://127.0.0.1:${port}/render.html`], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws = null;
for (let i = 0; i < 60 && !ws; i++) {
  await sleep(250);
  try {
    const pages = await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json();
    const page = pages.find((p) => p.type === 'page' && p.url.includes('render.html'));
    if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
  } catch { /* pas encore prêt */ }
}
if (!ws) throw new Error('Chrome ne répond pas');
await new Promise((r) => ws.addEventListener('open', r));
let seq = 0;
const waiting = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } });
const evaluate = (expression) => new Promise((resolve, reject) => {
  const id = ++seq;
  waiting.set(id, (m) => (m.result && !m.result.exceptionDetails ? resolve(m.result.result.value) : reject(new Error(JSON.stringify(m.result ? m.result.exceptionDetails : m.error)))));
  ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }));
});
const stop = () => { try { ws.close(); } catch { /* déjà fermé */ } chrome.kill(); server.close(); };
try {
  let ready = null;
  for (let i = 0; i < 80 && !ready; i++) { await sleep(250); ready = await evaluate('window.ready || null'); }
  if (!ready) throw new Error('la page de rendu ne se charge pas');
  const save = async (file, id, t, width, view) => {
    const url = await evaluate(`window.frame(${JSON.stringify(id)}, ${t}, ${width}, ${JSON.stringify(view || null)})`);
    fs.writeFileSync(file, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
  };
  const args = process.argv.slice(2);
  if (args[0] === '--shots') {
    const [, dir, id, times, view] = args;
    fs.mkdirSync(dir, { recursive: true });
    const info = await evaluate(`window.info(${JSON.stringify(id)})`);
    if (process.env.INFO) console.log(id, JSON.stringify(info.more));
    for (const t of times.split(',')) {
      const time = t === 'end' ? -1 : t.endsWith('%') ? (parseFloat(t) / 100) * info.done : Number(t);
      await save(path.join(dir, `${id}-${t.replace('%', 'p')}${view ? `-v${view.replace(/,/g, '_')}` : ''}.png`), id, time, Number(process.env.SHOT_WIDTH) || 1120, view ? view.split(',').map(Number) : null);
    }
  } else if (args[0] === '--sheet') { // les pièces et les supports des figures, pour la directive ::figure
    const file = path.join(root, 'data', 'figures.json'), all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
    for (const id of args.slice(1)) { const { more } = await evaluate(`window.info(${JSON.stringify(id)})`); if (!more.sheet) throw new Error(`${id} : pas de fiche`); all[id] = more.sheet; }
    fs.writeFileSync(file, `{\n${Object.keys(all).sort().map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(all[id])}`).join(',\n')}\n}\n`);
  } else if (args[0] === '--scene') {
    for (const id of args.slice(1)) { const json = await evaluate(`window.dump(${JSON.stringify(id)})`); if (!json) throw new Error(`${id} : pas de vue 3D`); fs.writeFileSync(path.join(root, 'data', 'scenes', `${id}.json`), json); console.log(id, `${Math.round(json.length / 1024)} Ko`); }
  } else if (args[0] === '--plates') { // les vues que dessine assets/js/scene.js, deux fois trop grandes puis réduites
    for (const id of args.slice(1)) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `plates-${id}-`)), list = JSON.parse(fs.readFileSync(path.join(root, 'data', 'scenes', `${id}.json`), 'utf8')).plates.map((p) => p.n);
      for (const n of list) {
        const url = await evaluate(`import('/js/scene.js').then(async ({ view }) => { const c = document.createElement('canvas'), v = await view(c, { url: '/scenes/${id}.json', plate: ${n}, width: 3360, height: 2100, pixelRatio: 1 }); v.render(); const out = c.toDataURL('image/png'); v.dispose(); return out; })`);
        fs.writeFileSync(path.join(tmp, `${String(n).padStart(2, '0')}.png`), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
      }
      const r = spawnSync('python', ['-I', '-X', 'utf8', path.join(here, 'plates.py'), tmp, path.join(root, 'assets', 'img', 'manual'), `${id}3d`], { stdio: 'inherit' });
      if (r.status) throw new Error(`images de ${id} : ${r.status}`);
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  } else {
    const ids = args.length ? args : ready;
    const outDir = path.join(root, 'assets', 'img', 'assembly');
    for (const id of ids) {
      const info = await evaluate(`window.info(${JSON.stringify(id)})`);
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `assembly-${id}-`));
      const fps = info.fps || FPS;
      const n = Math.round(info.total * fps);
      for (let i = 0; i < n; i++) await save(path.join(tmp, `f${String(i).padStart(4, '0')}.png`), id, i / fps, WIDTH * OVER);
      await save(path.join(tmp, 'still.png'), id, -1, 1680 * OVER);
      const r = spawnSync('python', ['-I', '-X', 'utf8', path.join(here, 'encode.py'), tmp, outDir, id, String(fps), String(WIDTH), String(info.loop ? 0 : FADE)], { stdio: 'inherit' });
      if (r.status) throw new Error(`encodage de ${id} : ${r.status}`);
      if (process.env.ASSEMBLY_KEEP) console.log(tmp); else fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
} finally {
  stop();
  await sleep(300);
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
