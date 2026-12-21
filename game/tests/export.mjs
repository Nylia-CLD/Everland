// usage : JS="expression renvoyant une liste d'objets" OUT=fichier.glb node tests/export.mjs
import { chromium } from 'playwright'; import { spawn } from 'child_process'; import fs from 'fs';
const srv = spawn('npx', ['vite', '--port', '4194', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('PAGE', e.message));
await p.goto('http://localhost:4194/planche.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
const b64 = await p.evaluate(async (js) => { const objs = eval(js); return await window.__exportGLB(objs); }, process.env.JS);
fs.writeFileSync(process.env.OUT, Buffer.from(b64, 'base64')); console.log('écrit', process.env.OUT, fs.statSync(process.env.OUT).size);
await b.close(); srv.kill();
