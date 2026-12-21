(()=>{ const RN=performance.now.bind(performance), RAF=window.requestAnimationFrame.bind(window), ST=window.setTimeout.bind(window), CT=window.clearTimeout.bind(window);
 let virt=false, vt=0, rafQ=[], timers=[], tid=1e8;
 performance.now=()=> virt? vt : RN();
 window.requestAnimationFrame=(cb)=>{ if(!virt) return RAF(cb); rafQ.push(cb); return 1; };
 window.setTimeout=(f,ms,...a)=>{ if(!virt) return ST(f,ms,...a); const id=++tid; timers.push({id,at:vt+(+ms||0),f,a}); return id; };
 window.clearTimeout=(id)=>{ if(id>1e8){ timers=timers.filter(t=>t.id!==id); } else CT(id); };
 window.__virt={ on(){ vt=RN(); virt=true; }, off(){ virt=false; const q=rafQ; rafQ=[]; q.forEach(cb=>RAF(cb)); timers.forEach(t=>ST(t.f,Math.max(0,t.at-vt),...t.a)); timers=[]; },
  step(dt){ const end=vt+dt; for(;;){ timers.sort((a,b)=>a.at-b.at); const t=timers[0]; if(!t||t.at>end) break; timers.shift(); vt=Math.max(vt,t.at); try{ typeof t.f==='function'?t.f(...t.a):0;}catch(e){console.error(e);} } vt=end; const q=rafQ; rafQ=[]; for(const cb of q){ try{cb(vt);}catch(e){console.error(e);} } } };
})();
