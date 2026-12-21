import { chromium } from 'playwright';
export async function open(html = '/tmp/out/Petite Ile a Deux - TEST.html', vw = 900, vh = 640) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  const page = await browser.newPage({ viewport: { width: vw, height: vh } });
  page.on('console', (m) => { const t = m.text(); if (/anim-persos|rror/.test(t)) console.log('[page]', t.slice(0, 300)); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.addInitScript(() => {
    const V = (window.__vt = { manual: false, t: 0, q: [] });
    const rNow = performance.now.bind(performance);
    performance.now = () => (V.manual ? V.t : rNow());
    const rRAF = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => { if (V.manual) { V.q.push(cb); return 1; } return rRAF((ts) => { if (V.manual) V.q.push(cb); else cb(ts); }); };
    V.go = () => { V.t = rNow(); V.manual = true; };
    V.step = (dt) => { V.t += dt * 1000; const q = V.q; V.q = []; for (const cb of q) { try { cb(V.t); } catch (e) { console.error('rafErr', e && e.message); } } };
  });
  await page.goto('file://' + html + '?test=1');
  await page.waitForFunction(() => window.__game?.started && window.__animPersos && window.__animPersosAPI && window.__game.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 300000 });
  await page.waitForTimeout(2500);
  return { browser, page };
}
