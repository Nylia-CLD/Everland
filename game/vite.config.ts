import { defineConfig } from 'vite';
import fs from 'fs';
// le logo de l'écran de chargement est écrit dans la page elle-même (visible avant que le jeu soit lu) ; une seule source : src/ui/logo.ts
const logo = { name: 'logo-chargement', transformIndexHtml: (h: string) => h.replace('<!--logo-->', () => /LOGO = '(.*)'/.exec(fs.readFileSync(new URL('./src/ui/logo.ts', import.meta.url), 'utf8'))![1]) };
// server.fs.allow : le module des animations d'outils est rangé hors de game/ (../animations/anim_outils.js)
export default defineConfig({ base: './', plugins: [logo], server: { fs: { allow: ['..'] } }, build: { target: 'es2020', assetsInlineLimit: 100000000, chunkSizeWarningLimit: 5000 } });
