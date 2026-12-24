<script>
  import { avisar } from '../lib/dialogo.svelte.js';
  // Cambios en bloque (v0.49): captura, huevos y niveles de los salvajes para todo el juego de una vez.
  // Captura y huevos se calculan sobre el valor del juego base (aplicar dos veces no acumula); los niveles se suman a los actuales.
  let { ix, ed, hack } = $props();

  const baseEsp = $derived(new Map(hack.base.especies.map(e => [e.id, e])));
  const conHuevo = $derived(hack.base.especies.some(e => e.ciclos_huevo != null));
  const hayZonas = $derived((ix.p.zonas ?? []).length > 0);

  let fCaptura = $state('2'), fHuevo = $state('2'), dNivel = $state(0);
  let ocupado = $state(false), msg = $state(''), error = $state('');

  async function hacer(f) { msg = ''; error = ''; ocupado = true; try { msg = await f(); avisar('Cambio aplicado', { deshacer: () => ed.deshacer() }); } catch (e) { error = e.message; } ocupado = false; }

  const captura = () => hacer(async () => {
    const k = Number(fCaptura);
    const l = ix.p.especies.filter(e => baseEsp.has(e.id)).map(e => ({ ...$state.snapshot(e), ratio_captura: Math.min(255, Math.max(1, Math.round(baseEsp.get(e.id).ratio_captura * k))) }));
    await ed.copia('Antes de cambiar la captura en bloque');
    await ed.guardarVarios('especies', l);
    return k === 1 ? 'Captura como en el juego original.' : `Captura ×${String(k).replace('.', ',')} en todos los Pokémon (como mucho 255, el valor más alto que admite el juego).`;
  });
  const huevos = () => hacer(async () => {
    const k = fHuevo;
    const l = ix.p.especies.filter(e => baseEsp.get(e.id)?.ciclos_huevo != null).map(e => {
      const b = baseEsp.get(e.id).ciclos_huevo;
      return { ...$state.snapshot(e), ciclos_huevo: k === 'min' ? Math.min(b, 5) : Math.max(1, Math.round(b / Number(k))) };
    });
    await ed.copia('Antes de cambiar los huevos en bloque');
    await ed.guardarVarios('especies', l);
    return k === '1' ? 'Huevos como en el juego original.' : k === 'min' ? 'Todos los huevos eclosionan en 5 ciclos (unos 1300 pasos).' : `Los huevos tardan ${k === '2' ? 'la mitad' : 'una cuarta parte'}.`;
  });
  const niveles = () => hacer(async () => {
    const dn = Number(dNivel);
    if (!Number.isInteger(dn) || dn === 0 || Math.abs(dn) > 50) throw new Error('Elige una diferencia entre −50 y +50 (distinta de 0).');
    const cl = v => Math.min(100, Math.max(2, v + dn));
    const l = (ix.p.zonas ?? []).map(z => ({ ...$state.snapshot(z), metodos: z.metodos.map(m => (m.nivel_fijo ? m : { ...m, ranuras: m.ranuras.map(r => (r.especie ? { ...r, nivel_min: cl(r.nivel_min), nivel_max: cl(r.nivel_max) } : { ...r })) })) }));
    await ed.copia('Antes de cambiar los niveles de los salvajes en bloque');
    await ed.guardarVarios('zonas', l);
    return `Niveles de todos los salvajes ${dn > 0 ? '+' : '−'}${Math.abs(dn)} (entre 2 y 100). Si lo repites, se vuelve a sumar.`;
  });
</script>

<p class="sub">Cambios para todo el juego de una vez. Antes de cada uno se guarda una copia y se deshace con un solo «Deshacer».</p>

<div class="bloque">
  <h3>Captura</h3>
  <p class="nota">Hace más fácil capturar a todos los Pokémon. Ej.: con ×2, cada Poké Ball acierta más o menos el doble que en el juego original. Sustituye lo que hayas cambiado a mano en la captura.</p>
  <div class="fila">
    <select bind:value={fCaptura} aria-label="Multiplicador de captura"><option value="1">Como el original</option><option value="1.5">×1,5</option><option value="2">×2</option><option value="3">×3</option></select>
    <button class="prim" disabled={ocupado} onclick={captura}>Aplicar</button>
  </div>
</div>

{#if conHuevo}
  <div class="bloque">
    <h3>Huevos</h3>
    <p class="nota">Cuánto hay que andar para que nazcan. Ej.: con «La mitad», un huevo que necesitaba 5.120 pasos necesita 2.560.</p>
    <div class="fila">
      <select bind:value={fHuevo} aria-label="Velocidad de los huevos"><option value="1">Como el original</option><option value="2">La mitad</option><option value="4">Una cuarta parte</option><option value="min">Lo mínimo (1.280 pasos)</option></select>
      <button class="prim" disabled={ocupado} onclick={huevos}>Aplicar</button>
    </div>
  </div>
{/if}

{#if hayZonas}
  <div class="bloque">
    <h3>Niveles de los salvajes</h3>
    <p class="nota">Suma o resta niveles a todos los salvajes del juego. Ej.: con +3, un Rattata de nivel 4 sale a nivel 7.</p>
    <div class="fila">
      <select bind:value={dNivel} aria-label="Diferencia de nivel">{#each [-10, -5, -3, -2, -1, 1, 2, 3, 5, 10] as n}<option value={n}>{n > 0 ? `+${n}` : `−${-n}`} niveles</option>{/each}<option value={0} disabled>Elige…</option></select>
      <button class="prim" disabled={ocupado || !Number(dNivel)} onclick={niveles}>Aplicar</button>
    </div>
  </div>
{/if}
{#if msg}<p class="ok">{msg}</p>{/if}
{#if error}<p class="error">{error}</p>{/if}

<style>
  .bloque { background: var(--card); border: 1px solid var(--line); border-radius: var(--r); padding: 12px 14px; margin-bottom: 10px; box-shadow: var(--sombra); }
  h3 { margin: 0 0 4px; font: 700 16px var(--display); color: var(--ink); }
  .nota { margin: 0 0 8px; }
  .fila { display: flex; gap: 8px; flex-wrap: wrap; }
  .fila select { flex: 1 1 180px; }
  .ok { color: var(--good); font-weight: 600; font-size: 14px; }
</style>
