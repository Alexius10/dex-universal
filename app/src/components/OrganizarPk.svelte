<script>
  // v2.06: equipo y cajas en huecos. Se toca un Pokémon y luego dónde va (o se arrastra, con ratón)
  import Sprite from './Sprite.svelte';
  let { sav, caja = $bindable(0), resumen, hacer, abrir } = $props();
  let sel = $state(null), error = $state(''), renombrando = $state(false), nombre = $state('');
  const mismo = (a, b) => !!a && !!b && a.tipo === b.tipo && a.i === b.i && a.caja === b.caja;
  const equipo = $derived(Array.from({ length: 6 }, (_, i) => ({ l: { tipo: 'equipo', i }, pk: sav.equipo[i] ?? null })));
  const huecos = $derived.by(() => { const m = new Map(sav.cajas[caja].pokemon.map(p => [p.lugar.i, p])); return Array.from({ length: 30 }, (_, i) => ({ l: { tipo: 'caja', caja, i }, pk: m.get(i) ?? null })); });
  const pkSel = $derived(!sel ? null : sel.tipo === 'equipo' ? sav.equipo[sel.i] : sav.cajas[sel.caja].pokemon.find(p => p.lugar.i === sel.i));
  const nombreDe = pk => (pk.huevo ? 'Huevo' : resumen(pk).nombre);
  const sitio = l => (l.tipo === 'equipo' ? 'del equipo' : `de ${sav.cajas[l.caja].nombre}`);
  async function orden(q, ...a) { error = ''; try { await hacer[q](...a); return true; } catch (e) { error = e.message; return false; } }
  async function toca(l, pk) {
    error = '';
    if (sel && mismo(sel, l)) { sel = null; return; }
    if (!sel) { if (pk) sel = l; return; }
    if (await orden('mover', $state.snapshot(sel), l)) sel = null;
  }
  const ver = n => { const t = sav.cajas.length; caja = (n + t) % t; renombrando = false; };
  async function renombrar(ev) { ev.preventDefault(); if (await orden('nombrar', caja, nombre)) renombrando = false; }
  async function archivos(ev) { const fs = [...(ev.currentTarget.files ?? [])]; ev.currentTarget.value = ''; if (fs.length) await orden('meter', fs, caja); }
</script>

{#snippet hueco({ l, pk })}
  {@const r = pk && !pk.huevo ? resumen(pk) : null}
  <button class="hueco" class:lleno={!!pk} class:sel={mismo(sel, l)} class:destino={!!sel && !mismo(sel, l)} aria-pressed={mismo(sel, l)}
    aria-label={pk ? `${nombreDe(pk)}${r ? `, nivel ${r.nivel}` : ''}, hueco ${l.i + 1}` : `Hueco ${l.i + 1} vacío`} title={pk ? nombreDe(pk) : ''}
    draggable={!!pk} ondragstart={() => { sel = l; }} ondragover={e => e.preventDefault()} ondrop={e => { e.preventDefault(); if (sel && !mismo(sel, l)) toca(l, pk); }} onclick={() => toca(l, pk)}>
    {#if pk?.huevo}<i class="huevo" aria-hidden="true"></i>{:else if r?.e}<Sprite id={r.e.id} numero={r.e.numero} variocolor={pk.variocolor} tam={44} />{#if pk.variocolor}<span class="brillo" aria-hidden="true">★</span>{/if}{:else if pk}<span>?</span>{/if}
  </button>
{/snippet}

<section class="organizar">
  <p class="sub">Toca un Pokémon y después el hueco al que va. Si hay otro, se cambian de sitio. En un ordenador también puedes arrastrarlo.</p>
  <h2>Equipo</h2>
  <div class="huecos">{#each equipo as x (x.l.i)}{@render hueco(x)}{/each}</div>
  <div class="cab-org">
    <button class="peq" aria-label="Caja anterior" onclick={() => ver(caja - 1)}>‹</button>
    <select bind:value={caja} aria-label="Caja" onchange={() => (renombrando = false)}>{#each sav.cajas as c, b}<option value={b}>{c.nombre} ({c.pokemon.length})</option>{/each}</select>
    <button class="peq" aria-label="Caja siguiente" onclick={() => ver(caja + 1)}>›</button>
    <button class="peq" onclick={() => { renombrando = !renombrando; nombre = sav.cajas[caja].nombre; }}>Cambiar nombre</button>
  </div>
  {#if renombrando}<form class="nuevo" onsubmit={renombrar}><input bind:value={nombre} maxlength="8" aria-label="Nombre de la caja" /><button type="submit">Aplicar</button></form>{/if}
  <div class="huecos caja">{#each huecos as x (x.l.i)}{@render hueco(x)}{/each}</div>
  <label class="boton-archivo mini">Meter Pokémon (.{sav.ext})<input type="file" multiple onchange={archivos} /></label>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  {#if pkSel}
    <div class="sel-pk" role="status">
      <p><b>{nombreDe(pkSel)}</b> <span class="sub">{sitio(sel)}</span></p>
      <div class="acciones">
        <button class="peq" onclick={() => abrir(pkSel)}>Ver ficha</button>
        <button class="peq" onclick={async () => { if (await orden('duplicar', $state.snapshot(sel), caja)) sel = null; }}>Duplicar</button>
        <button class="peq" onclick={() => orden('guardar', pkSel, nombreDe(pkSel))}>Guardar en archivo</button>
        <button class="peq" onclick={async () => { if (await orden('soltar', $state.snapshot(sel))) sel = null; }}>Soltar</button>
      </div>
    </div>
  {/if}
</section>

<style>
  .organizar { display: grid; gap: 10px; }
  .organizar h2, .organizar p { margin: 0; }
  .huecos { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 5px; max-width: 460px; }
  .hueco { position: relative; aspect-ratio: 1; min-width: 0; min-height: 0; padding: 0; display: grid; place-items: center; background: var(--card2); border: 1px solid var(--line); border-radius: 6px; box-shadow: none; overflow: hidden; }
  .hueco.lleno { background: var(--card); border-color: var(--line2); }
  .hueco.sel { outline: 3px solid var(--red); outline-offset: -1px; }
  .hueco.destino:hover, .hueco.destino:focus-visible { border-color: var(--red); background: var(--red-suave); }
  .huevo { width: 20px; height: 26px; border-radius: 50% 50% 48% 48% / 60% 60% 42% 42%; background: radial-gradient(circle at 35% 45%, #7fb37a 0 4px, transparent 5px), radial-gradient(circle at 68% 65%, #7fb37a 0 3px, transparent 4px), #f7f0d4; border: 1.5px solid #8d7f52; }
  .brillo { position: absolute; top: 1px; right: 3px; font-size: 12px; line-height: 1; color: var(--warn); }
  .cab-org { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .cab-org select { flex: 1 1 130px; min-width: 0; max-width: 220px; }
  .sel-pk { background: var(--card); border: 1px solid var(--line2); border-radius: 10px; padding: 10px 12px; display: grid; gap: 8px; max-width: 460px; }
  .sel-pk .acciones { margin: 0; }
</style>
