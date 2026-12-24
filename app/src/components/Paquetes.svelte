<script>
  import { confirmar } from '../lib/dialogo.svelte.js';
  import { VERSION } from '../lib/version.js';
  import { COLOR_JUEGO } from '../lib/juegos-color.js';
  // Colores claros (Amarillo, Oro…): texto oscuro encima para que se lea
  const claro = hex => { if (!hex) return false; const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) > 150; };
  import { contarCambios } from '../lib/datos.js';
  import Icono from './Icono.svelte';
  let { indice, importados, actual, validacion, elegir, importar, borrar, crearHack, hijoActivo, restaurarEliminado, nombreBase, mensaje } = $props();
  let input;
  let baseNuevo = $state(actual), nombreNuevo = $state(''), errNuevo = $state('');
  let copiado = $state(''), verJson = $state(false);
  const todos = $derived([...importados.map(p => ({ id: p.manifiesto.id, nombre: p.manifiesto.nombre })), ...indice.map(p => ({ id: p.id, nombre: p.nombre.replace(/^Pokémon:? /, '') }))]);
  const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const motorDe = p => {
    let x = p, g = 0;
    while (x && !x.motor && x.extiende && g++ < 10) x = indice.find(i => i.id === x.extiende);
    return Number((x?.motor ?? 'gen0').replace('gen', ''));
  };
  const porGen = $derived.by(() => {
    const g = new Map();
    for (const p of indice) { const k = motorDe(p); if (!g.has(k)) g.set(k, []); g.get(k).push(p); }
    return [...g.entries()].sort((a, b) => a[0] - b[0]);
  });
  // v1.52: los juegos que la app no puede modificar (6.ª generación en adelante) van plegados; abierto si el activo es uno de ellos
  const consultaAbierta = $derived(porGen.some(([g, l]) => g > 5 && l.some(p => p.id === actual)));
  const origen = p => p.manifiesto.autor === 'Extraído de la ROM del usuario' ? 'Leído de tu ROM' : p.manifiesto.extiende ? `Copia editable · ${nCambios(p)}` : 'Importado';
  const nCambios = p => { const n = contarCambios(p); return `${n} ${n === 1 ? 'cambio' : 'cambios'}`; };
  const json = $derived(hijoActivo ? JSON.stringify(hijoActivo, null, 1) : '');
  async function crear(ev) {
    ev.preventDefault(); errNuevo = '';
    const id = slug(nombreNuevo);
    if (!id) return (errNuevo = 'Escribe un nombre.');
    if (todos.some(p => p.id === id)) return (errNuevo = 'Ya existe uno con ese nombre.');
    await crearHack(id, nombreNuevo.trim(), baseNuevo);
    nombreNuevo = '';
  }
  // Quitar pide confirmación; si otros datos dependen de este (copias editables, hacks), se quitan también
  async function quitar(p) {
    const id = p.manifiesto.id;
    const dep = [];
    const buscar = x => { for (const h of importados) if (h.manifiesto.extiende === x && !dep.includes(h)) { dep.push(h); buscar(h.manifiesto.id); } };
    buscar(id);
    const ok = await confirmar({ titulo: `¿Quitar «${p.manifiesto.nombre}» de este dispositivo?`, texto: (dep.length ? `También se quitarán ${dep.length === 1 ? 'esta copia, que depende' : `estas ${dep.length} copias, que dependen`} de él.` : '') + ' No se puede deshacer.', lista: dep.map(h => h.manifiesto.nombre), si: 'Quitar', peligro: true });
    if (!ok) return;
    borrar([...dep.reverse().map(h => h.manifiesto.id), id]);
  }
  async function copiar() {
    try { await navigator.clipboard.writeText(json); copiado = 'Copiado al portapapeles.'; }
    catch { copiado = 'No se pudo copiar; selecciona el texto.'; verJson = true; }
  }
  function descargar() {
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = `${hijoActivo.manifiesto.id}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch { copiado = 'La descarga no está permitida aquí; usa Copiar.'; }
  }
</script>


{#if importados.length}
  <section>
    <h2>Tus datos</h2>
    <ul class="juegos">
      {#each importados as p (p.manifiesto.id)}
        <li class:on={actual === p.manifiesto.id}>
          <button class="juego-item" onclick={() => elegir(p.manifiesto.id)}><span class="j-ico" class:hack={!!p.manifiesto.extiende}><Icono n={p.manifiesto.extiende ? 'hack' : 'rom'} tam={20} /></span><span class="j-txt"><b>{p.manifiesto.nombre}</b><small>{origen(p)}</small></span>{#if actual === p.manifiesto.id}<span class="activo">Activo</span>{/if}</button>
          <button class="peq" onclick={() => quitar(p)} aria-label={`Quitar ${p.manifiesto.nombre}`}>Quitar</button>
        </li>
      {/each}
    </ul>
  </section>
{/if}

{#if hijoActivo}
  <section class="tarjeta-sec">
    <h2>{hijoActivo.manifiesto.nombre}</h2>
    <p class="sub">Copia editable de {todos.find(p => p.id === hijoActivo.manifiesto.extiende)?.nombre ?? hijoActivo.manifiesto.extiende} · {nCambios(hijoActivo)}. Se edita desde Hack, las fichas (botón Editar) y la tabla de tipos.</p>
    <p class="nota">Solo cambia los datos que usa la app; no modifica tu ROM ni tu partida.</p>
    <div class="acciones">
      <button onclick={copiar}>Copiar JSON</button>
      <button onclick={descargar}>Descargar .json</button>
      <button onclick={() => (verJson = !verJson)}>{verJson ? 'Ocultar JSON' : 'Ver JSON'}</button>
    </div>
    {#if copiado}<p class="msg">{copiado}</p>{/if}
    {#if verJson}<textarea class="json" readonly value={json} onfocus={e => e.currentTarget.select()}></textarea>{/if}
    {#if Object.values(hijoActivo.eliminar ?? {}).some(l => l.length)}
      <h3>Eliminados</h3>
      <ul class="paqs">
        {#each Object.entries(hijoActivo.eliminar) as [s, ids]}
          {#each ids as id}<li><span>{nombreBase(s, id)}</span> <small>{s === 'especies' ? 'Pokémon' : 'Movimiento'}</small><button class="peq" onclick={() => restaurarEliminado(s, id)}>Restaurar</button></li>{/each}
        {/each}
      </ul>
    {/if}
  </section>
{/if}

  {#snippet gens(l)}
  {#each l as [gen, lista]}
      <h3>{gen}.ª generación</h3>
      <div class="chips-juego">
        {#each lista as p (p.id)}<button class:on={actual === p.id} class:claro={claro(COLOR_JUEGO[p.id])} style:--cj={COLOR_JUEGO[p.id] ?? 'var(--line2)'} onclick={() => elegir(p.id)}>{p.nombre.replace(/^Pokémon:? /, '')}</button>{/each}
      </div>
    {/each}
  {/snippet}

<section>
  <h2>Juegos oficiales</h2>
  {@render gens(porGen.filter(([g]) => g <= 5))}
  <p class="sub">En los juegos de 1.ª a 5.ª generación, algunas descripciones proceden de juegos posteriores; se indica en cada caso.</p>
</section>

<details class="avanzado consulta" open={consultaAbierta}>
  <summary>Solo consulta: 6.ª generación en adelante</summary>
  <div class="avanzado-cuerpo">
    <p class="sub">Fragua no puede modificar estos juegos. Puedes ver sus Pokémon, movimientos y tipos.</p>
    {@render gens(porGen.filter(([g]) => g > 5))}
  </div>
</details>

<details class="avanzado">
  <summary>Herramientas avanzadas</summary>
  <div class="avanzado-cuerpo">
    {#if validacion && (validacion.errores.length || validacion.avisos.length)}
      <h3>Comprobación del juego activo</h3>
      <p class="sub">{validacion.errores.length} errores · {validacion.avisos.length} avisos</p>
      <ul class="informe">
        {#each validacion.errores.slice(0, 100) as x}<li class="err">{x}</li>{/each}
        {#each validacion.avisos.slice(0, 100) as x}<li>{x}</li>{/each}
      </ul>
    {/if}
    <h3>Crear copia editable</h3>
    <p class="sub">Para corregir o ajustar datos a mano (estadísticas, tipos, movimientos…). Solo afecta a la app.</p>
    <form class="editor" onsubmit={crear}>
      <label>A partir de <select bind:value={baseNuevo}>{#each todos as p (p.id)}<option value={p.id}>{p.nombre}</option>{/each}</select></label>
      <label>Nombre <input bind:value={nombreNuevo} placeholder="Por ejemplo: Mi Blaze Black corregido" /></label>
      {#if errNuevo}<p class="error">{errNuevo}</p>{/if}
      <div class="acciones"><button type="submit" class="prim">Crear</button></div>
    </form>
    <h3>Importar datos (.json)</h3>
    <input bind:this={input} type="file" accept=".json,application/json" onchange={e => { importar(e.currentTarget.files?.[0]); input.value = ''; }} aria-label="Importar datos" />
    {#if mensaje}<p class="msg">{mensaje}</p>{/if}
  </div>
</details>

<p class="version">Fragua {VERSION}</p>

<style>
  .juego-item { display: flex !important; align-items: center; gap: 12px; }
  .j-ico { width: 38px; height: 38px; flex: none; display: grid; place-items: center; border-radius: 11px; background: var(--hundido); color: var(--sub); }
  .j-ico.hack { background: var(--red-suave); color: var(--red2); }
  .j-txt { display: grid; gap: 2px; min-width: 0; flex: 1; text-align: left; }
  .activo { font: 700 12px var(--texto); color: var(--red2); background: var(--red-suave); border-radius: 99px; padding: 4px 9px; }
  .version { margin-top: 28px; font-size: 13px; color: var(--sub); text-align: center; }
</style>
