import { createHash } from 'node:crypto';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

// v1.66: política de seguridad de la página publicada. La app solo puede conectarse a su propia web y a las imágenes de
// PokeAPI: aunque se colara código ajeno, el navegador no le dejaría enviar la ROM ni la partida a ningún sitio.
const politica = {
  name: 'politica-de-seguridad', apply: 'build',
  transformIndexHtml: { order: 'post', handler: html => {
    const enLinea = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
    const p = ["default-src 'none'", `script-src 'self' ${enLinea.join(' ')}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https://raw.githubusercontent.com/PokeAPI/", "font-src 'self' data:",
      "connect-src 'self'", "manifest-src 'self'", "worker-src 'self'", "base-uri 'none'", "form-action 'none'"].join('; ');
    return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n  <meta http-equiv="Content-Security-Policy" content="${p}" />\n  <meta name="referrer" content="no-referrer" />`);
  } },
};

export default defineConfig({
  base: './',
  plugins: [
    svelte(),
    politica,
    VitePWA({
      injectRegister: false,
      registerType: 'autoUpdate',
      manifest: {
        name: 'Fragua · Hacks y partidas de Pokémon', short_name: 'Fragua', lang: 'es',
        description: 'Crea tu propio hack de tus juegos de Pokémon en el móvil o el ordenador, sin instalar nada.', categories: ['games', 'utilities'],
        id: './', theme_color: '#140e1a', background_color: '#140e1a', display: 'standalone',
        start_url: './', scope: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        skipWaiting: true, clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}', 'paquetes/indice.json'], globIgnores: ['compartir.png'],
        runtimeCaching: [
          // Sprites por defecto (PokeAPI): se guardan al verlos para usarlos sin conexión
          { urlPattern: /^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\//, handler: 'CacheFirst', options: { cacheName: 'sprites-web', expiration: { maxEntries: 6000, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [200] } } },
          { urlPattern: /mapas\/.*\.json$/, handler: 'StaleWhileRevalidate', options: { cacheName: 'mapas', expiration: { maxEntries: 20 } } },
          { urlPattern: /paquetes\/.*\.json$/, handler: 'StaleWhileRevalidate', options: { cacheName: 'paquetes', expiration: { maxEntries: 60 } } },
        ],
      },
    }),
  ],
});
