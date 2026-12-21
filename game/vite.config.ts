import { defineConfig } from 'vite';
// server.fs.allow : le module des animations d'outils est rangé hors de game/ (../animations/anim_outils.js)
export default defineConfig({ base: './', server: { fs: { allow: ['..'] } }, build: { target: 'es2020', assetsInlineLimit: 100000000, chunkSizeWarningLimit: 5000 } });
