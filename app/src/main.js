import { mount } from 'svelte';
import './app.css';
import './pixel.css'; // v1.43: estilo «Forja en píxeles»
import App from './App.svelte';
mount(App, { target: document.getElementById('app') });
// Service worker: solo donde el entorno lo permite (no en el visor de artifacts)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  import('virtual:pwa-register').then(({ registerSW }) => { try { registerSW({ immediate: true }); } catch {} }).catch(() => {});
}
