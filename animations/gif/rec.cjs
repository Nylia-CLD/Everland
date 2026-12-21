const { chromium } = require('playwright'); const fs=require('fs'); const {execSync}=require('child_process');
(async()=>{
const b = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p = await b.newPage({viewport:{width:720,height:480}});
await p.addInitScript({path:''+__dirname+'/virt.js'});
p.on('pageerror',e=>console.log('ERR',e.message));
p.on('console',m=>{ const t=m.text(); if(m.type()==='error'||t.includes('anim-outils')) console.log('C',m.type(),t.slice(0,300)); });
await p.goto('file://'+(process.env.HTML||'/tmp/t/test.html'));
await p.waitForFunction(()=>window.__animOutilsReady, null, {timeout:120000});
await p.waitForTimeout(2500);
await p.evaluate(()=>{ for(let i=0;i<6;i++) window.__game.ui.closeDialog?.(); window.__forceHour=12; document.querySelectorAll('.toast,.toasts').forEach(e=>e.remove()); const cv=document.querySelector('canvas'); const st=document.createElement('style'); st.textContent='.__hid{visibility:hidden!important}'; document.head.append(st); setInterval(()=>{ for(const el of document.body.querySelectorAll('*')){ if(el!==cv && !el.contains(cv)) el.classList.add('__hid'); } },200); });
async function record(name, frames, startFn, opts={}){
  const dir=(process.env.OUTDIR||'/tmp')+'/rec_'+name; fs.rmSync(dir,{recursive:true,force:true}); fs.mkdirSync(dir);
  await p.evaluate(()=>window.__virt.on());
  for(let i=0;i<(opts.pre||4);i++){ await p.evaluate(()=>window.__virt.step(1000/30)); }
  await p.evaluate(startFn, opts.arg);
  for(let i=0;i<frames;i++){ await p.evaluate(()=>window.__virt.step(1000/30)); await p.screenshot({path:`${dir}/f${String(i).padStart(3,'0')}.jpg`, type:'jpeg', quality:85}); if(opts.during) await p.evaluate(opts.during, i); }
  await p.evaluate(()=>{ const cv=document.querySelector('canvas'); for(const el of document.body.querySelectorAll('*')){ if(el!==cv && !el.contains(cv)) el.classList.add('__hid'); } });
  await p.evaluate(()=>window.__virt.off());
  execSync(`ffmpeg -y -loglevel error -framerate 30 -i ${dir}/f%03d.jpg -vf "scale=540:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=192[p];[b][p]paletteuse=dither=sierra2_4a" ${process.env.OUTDIR||'/tmp'}/${name}.gif`);
  console.log('gif', name);
}
const script = fs.readFileSync(process.argv[2],'utf8');
await eval('(async()=>{'+script+'})()');
await b.close();
})();
