/* Fabrique les petites images carrées dessinées dans objects-scene.js :
     node data/assemblies/objects.mjs <dossier> [<id>…]   un PNG de 1440 px par image (SIZE=… change la largeur) */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..', '..'), [dir, ...ids] = process.argv.slice(2);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]), file = /^\/(vendor|models|js|img)\//.test(url) ? path.join(root, 'assets', url) : url.startsWith('/scenes/') ? path.join(root, 'data', url) : path.join(here, url);
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const debug = 9800 + Math.floor(Math.random() * 190), profile = fs.mkdtempSync(path.join(os.tmpdir(), 'objects-')), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${debug}`, `--user-data-dir=${profile}`, '--no-first-run', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', `http://127.0.0.1:${server.address().port}/objects.html`], { stdio: 'ignore' });
try {
  let page = null;
  for (let i = 0; i < 60 && !page; i++) { await sleep(250); try { page = (await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()).find((p) => p.url.includes('objects.html')); } catch { /* pas encore prêt */ } }
  const ws = new WebSocket(page.webSocketDebuggerUrl), waiting = new Map();
  await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (waiting.has(m.id)) waiting.get(m.id)(m); });
  let seq = 0;
  const evaluate = (expression) => new Promise((ok, no) => { const id = ++seq; waiting.set(id, (m) => (m.result.exceptionDetails ? no(new Error(m.result.exceptionDetails.exception.description)) : ok(m.result.result.value))); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } })); });
  let ready = null;
  for (let i = 0; i < 60 && !ready; i++) { await sleep(250); ready = await evaluate('window.ready || null'); }
  if (!ready) throw new Error(await evaluate("import('/objects-scene.js').then(() => 'page muette', (e) => String(e.stack))"));
  fs.mkdirSync(dir, { recursive: true });
  for (const id of ids.length ? ids : ready) { const url = await evaluate(`window.draw(${JSON.stringify(id)}, ${Number(process.env.SIZE) || 1440})`); fs.writeFileSync(path.join(dir, `${id}.png`), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')); }
  if (process.env.INFO) console.log(await evaluate('(window.contentLog || []).join("\\n")'));
  ws.close();
} finally {
  chrome.kill(); server.close();
  await sleep(300);
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
