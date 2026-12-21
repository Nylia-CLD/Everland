// endroit dégagé sur la plage près du point de mer connu
export const SPOT = `(() => { const g = window.__game; let L = null; for (let q = 0; q < 12; q++) { const x = 16.8 - Math.cos(0.9) * q, z = 36.25 - Math.sin(0.9) * q; const s = g.island.canStand(x, z, 0.5, false); if (s.ok && !s.swim) { L = { x: x - Math.cos(0.9) * 3, z: z - Math.sin(0.9) * 3 }; break; } } return L; })()`;
