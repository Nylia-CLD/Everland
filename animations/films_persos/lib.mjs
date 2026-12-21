import { execFileSync } from 'child_process';
import fs from 'fs';
// prépare la page : horloge manuelle, caméra de démonstration
export async function prep(page) {
  await page.evaluate(() => {
    window.__forceHour = 11;
    const g = window.__game; const oc = g.updateCamera.bind(g);
    g.updateCamera = function (dt) { oc(dt); const C = window.__cam; if (!C) return; const p = g.player.root.position; const T = C.t ? C.t() : p;
      const yaw = C.yaw ?? 0, d = C.d ?? 3.2, h = C.h ?? 1.6; g.camera.position.set(T.x + Math.sin(yaw) * d, T.y + h, T.z + Math.cos(yaw) * d); g.camera.lookAt(T.x, T.y + (C.ly ?? 0.5), T.z); };
    window.__vt.go();
    for (let i = 0; i < 5; i++) window.__vt.step(1 / 30);
  });
}
export const step = (page, n = 1, dt = 1 / 30) => page.evaluate(([n, dt]) => { for (let i = 0; i < n; i++) window.__vt.step(dt); }, [n, dt]);
export async function film(page, name, secs, { fps = 25, clip, before, each } = {}) {
  const dir = `/tmp/h/f_${name}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  const n = Math.round(secs * fps);
  for (let i = 0; i < n; i++) {
    if (each) await each(i / fps, i);
    await step(page, 1, 1 / fps);
    await page.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 88, clip });
  }
  return dir;
}
export function gif(dir, out, { fps = 25, w = 520 } = {}) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', `${dir}/%04d.jpg`, '-vf', `scale=${w}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=200:stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a`, out]);
  return out;
}
