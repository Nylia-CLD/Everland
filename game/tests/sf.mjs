import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage(); const errs=[]; p.on('pageerror', e=>errs.push(e.message)); p.on('console', m=>errs.push(m.type()+' '+m.text()));
await p.goto('file:///tmp/sf/index.html'); await p.waitForTimeout(15000);
console.log('creator?', await p.evaluate(()=>!!document.querySelector('.creator'))); console.log(errs.slice(0,10).join('\n')); await b.close();
