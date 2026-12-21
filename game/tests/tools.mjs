import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4191', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 640 } });
const ev = (f, a) => p.evaluate(f, a);
await p.goto('http://localhost:4191/'); await p.waitForSelector('.creator2', { timeout: 120000 });
await p.fill('#nm', 'Lynda'); await p.click('.c2-go'); await p.click('.c2-confirm .yes');
await p.waitForSelector('.isle', { timeout: 30000 }); await p.waitForTimeout(400);
await p.click('.isle[data-n="1"]'); await p.click('.go'); await p.waitForTimeout(3500);
const tools = ['net', 'rod', 'shovel', 'axe', 'can', 'sling', 'pole', 'ladder'];
for (const t of tools) { await ev((t) => { const g = window.__game; for (let k = 0; k < 6; k++) g.ui.closeDialog(); g.setSetting('alwaysDay', 1); g.save.tool = t; g.player.setTool(t); g.camDist = 5; g.camH = 1.6; g.camYaw = Math.PI / 2; g.ui.root?.classList?.add('hidden'); }, t); await p.waitForTimeout(900); await p.screenshot({ path: `/tmp/T${t}.png` }); }
await b.close(); srv.kill();
