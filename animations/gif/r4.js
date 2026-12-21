const hide=async()=>p.evaluate(()=>{ const cv=document.querySelector('canvas'); for(const el of document.body.querySelectorAll('*')){ if(el!==cv && !el.contains(cv)) el.classList.add('__hid'); } });
const s=await spot();
await place('shovel', s.x, s.z, 0.6); await cam(1.45, 3.4, 1.5, 0.6, 0.45);
await record('pelle', 48, ()=>window.__game.dig());
await record('pelle-reboucher', 40, ()=>{const g=window.__game; g.busy=false; g.dig();});
// HACHE : 2 coups puis abattage
await place('axe', 0.8, 24.5, -Math.PI/2); await cam(-1.9, 6, 2.0, 0.6, 1.0); await hide();
await record('hache', 36, ()=>window.__game.chop());
await p.evaluate(()=>{const g=window.__game; for(const k in g.save.daily) if(k.startsWith('wood')) g.save.daily[k]=99; g.busy=false; g.chop();}); 
await p.evaluate(()=>{ window.__virt.on(); for(let i=0;i<45;i++) window.__virt.step(33); window.__virt.off(); });
await record('hache-abattre', 100, ()=>{const g=window.__game; g.busy=false; g.lastAct=0; g.chop();});
// ROCHER
await place('shovel', 16.5, 26.4, 0); await cam(1.4, 3.6, 1.5, 0.6, 0.5);
await record('rocher', 40, ()=>window.__game.dig());
// FILET
await place('net', s.x, s.z, 0.6); await cam(-1.2, 3.6, 1.5, 0.4, 0.7);
await record('filet', 30, ()=>window.__game.swingNet());
// ARROSOIR
await place('can', s.x, s.z, 0.6); await cam(-1.1, 3.0, 1.4, 0.4, 0.6);
await record('arrosoir', 46, ()=>window.__game.waterFlowers());
// LANCE-PIERRE
await place('slingshot', s.x, s.z, 0.6); await cam(-0.75, 2.4, 1.5, 0.3, 0.95);
await record('lance-pierre', 52, ()=>{const g=window.__game; g.startAim(); g.aim.pitch=0.55;}, {during:(i)=>{ if(i===32) window.__game.releaseAim(); }});
// CANNE
await place('rod', -17.5, 27.5, -Math.PI/2); await cam(1.4, 4, 1.6, 0.8, 0.6);
await record('canne', 34, ()=>window.__game.cast());
await p.evaluate(()=>{ try{ window.__game.reel(); }catch(e){} });
// PERCHE
await place('pole', -17.5, 27.5, -Math.PI/2); await cam(1.57, 6, 2.0, 1.6, 0.6);
await record('perche', 56, ()=>window.__game.usePole());
// ECHELLE
await place('ladder', -1.5, 2.5, Math.PI); await cam(1.9, 5.5, 2.4, 0.8, 0.9);
await record('echelle-poser', 30, ()=>window.__game.useLadder());
await record('echelle-monter', 110, ()=>{const g=window.__game; g.busy=false; g.lastAct=0; g.action();});
