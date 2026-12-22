import { mount } from 'svelte';
import './app.css';
import './pixel.css'; // v1.43: estilo «Forja en píxeles»
import App from './App.svelte';
import { vigilarFallos } from './lib/informe.js';
import { ui } from './lib/dialogo.svelte.js';
vigilarFallos();
// v1.45: instalar como app (Android y PC): se guarda el permiso del navegador para el botón de Ajustes
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ui.instalar = e; });
addEventListener('appinstalled', () => { ui.instalar = null; });
document.getElementById('carga')?.remove();
mount(App, { target: document.getElementById('app') });
// Service worker: solo donde el entorno lo permite (no en el visor de artifacts).
// v1.45: al salir una versión nueva ya no se recarga sola (se perdía lo que estuvieras rellenando): se avisa y decides tú.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  let habia = !!navigator.serviceWorker.controller;
  let avisado = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !avisado) { avisado = true; ui.nueva = true; } habia = true; });
  navigator.serviceWorker.register('sw.js', { scope: './' }).then(r => {
    let ultimo = Date.now();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - ultimo > 30 * 60e3) { ultimo = Date.now(); r.update().catch(() => {}); } });
  }).catch(() => {});
}
