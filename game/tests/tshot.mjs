import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '5180', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 3000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
for (const [q, out] of process.argv.slice(2).map((a) => a.split('|'))) { await p.goto((q.startsWith('/') ? 'http://localhost:5180' + q : 'http://localhost:5180/tests/pages/terrain.html?' + q)); await p.waitForFunction(() => window.done, null, { timeout: 90000 }).catch(e=>errs.push('timeout')); await p.screenshot({ path: out }); }
const inf = await p.evaluate(() => window.info); if (inf) console.log(inf.join(' | ')); console.log('ERR', errs.join('\n')); await b.close(); srv.kill();
