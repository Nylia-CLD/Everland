import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4174', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1000, height: 700 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4174/'); await p.waitForSelector('.creator2', { timeout: 60000 });
await p.fill('#nm', 'Test'); await p.click('.c2-go'); await p.click('.c2-confirm .yes'); await p.waitForTimeout(2000);
for (const k of ['1','2','3','4','5','6']) { await p.keyboard.press(k); await p.waitForTimeout(300); await p.keyboard.press('Space'); await p.waitForTimeout(1500); }
await p.keyboard.press('i'); await p.waitForTimeout(300); await p.keyboard.press('Escape');
await p.keyboard.press('Tab'); await p.waitForTimeout(300); await p.keyboard.press('Escape');
await p.keyboard.press('t'); for (const a of ['encyclo','musee','projets','amis','joueurs','reglages']) { await p.click(`[data-app="${a}"]`).catch(e=>errs.push('noapp '+a)); await p.waitForTimeout(250); await p.click('.back').catch(()=>{}); await p.waitForTimeout(150); }
await p.keyboard.press('Escape');
const r = await p.evaluate(async () => { const g = window.__game; const out = []; 
  // teleport near mairie door and talk
  const m = g.island.buildings.find(b=>b.kind==='mairie'); out.push('mairie '+JSON.stringify(m.door||m.pos||null));
  out.push('money '+g.save.money+' inv '+JSON.stringify(g.save.inv).slice(0,200)); return out; });
console.log(r.join('\n')); console.log('ERRS', errs.join('\n'));
await b.close(); srv.kill();
