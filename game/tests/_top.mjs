import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4189', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); await p.goto('http://localhost:4189/?test=1' + (process.env.Q || '')); await p.waitForFunction(() => window.__game?.island?.objs?.size > 2, null, { timeout: 300000 }); await p.waitForTimeout(1500);
for (const [n, [dx, dz, d]] of [[0, [0, 0, 75]], [1, [-25, -15, 32]], [2, [25, -15, 32]], [3, [0, 20, 32]]].entries ? [[0, [0, 0, 75]], [1, [-25, -15, 32]], [2, [25, -15, 32]], [3, [0, 20, 32]]] : []) {
  await p.evaluate(([dx, dz, d]) => { const g = window.__game; window.__forceHour = 12; for (let k = 0; k < 8; k++) g.ui.closeDialog(); g.pos.set(dx, g.pos.y, dz); g.player.root.position.copy(g.pos); g.camDist = d; g.camH = d * 1.1; }, [dx, dz, d]);
  await p.waitForTimeout(3500); await p.screenshot({ path: `/tmp/top${n}.png` });
}
await b.close(); srv.kill();
