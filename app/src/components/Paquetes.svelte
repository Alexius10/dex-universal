<script>
  import { contarCambios } from '../lib/datos.js';
  let { indice, importados, actual, validacion, elegir, importar, borrar, crearHack, hijoActivo, restaurarEliminado, nombreBase, mensaje } = $props();
  let input;
  let baseNuevo = $state(actual), nombreNuevo = $state(''), errNuevo = $state('');
  let copiado = $state(''), verJson = $state(false);
  const todos = $derived([...importados.map(p => ({ id: p.manifiesto.id, nombre: p.manifiesto.nombre })), ...indice]);
  const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const motorDe = p => {
    let x = p, g = 0;
    while (x && !x.motor && x.extiende && g++ < 10) x = indice.find(i => i.id === x.extiende);
    return x?.motor ?? '';
  };
  const json = $derived(hijoActivo ? JSON.stringify(hijoActivo, null, 1) : '');
  async function crear(ev) {
    ev.preventDefault(); errNuevo = '';
    const id = slug(nombreNuevo);
    if (!id) return (errNuevo = 'Escribe un nombre.');
    if (todos.some(p => p.id === id)) return (errNuevo = `Ya existe un paquete con el id "${id}".`);
    await crearHack(id, nombreNuevo.trim(), baseNuevo);
    nombreNuevo = '';
  }
  async function copiar() {
    try { await navigator.clipboard.writeText(json); copiado = 'Copiado al portapapeles.'; }
    catch { copiado = 'El navegador no permite copiar; selecciona el texto de abajo.'; verJson = true; }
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

{#if hijoActivo}
  <section>
    <h2>Hack en edición: {hijoActivo.manifiesto.nombre}</h2>
    <p>Extiende <b>{todos.find(p => p.id === hijoActivo.manifiesto.extiende)?.nombre ?? hijoActivo.manifiesto.extiende}</b> · {contarCambios(hijoActivo)} cambios guardados</p>
    <p class="nota">Estos cambios solo afectan a los datos que usa la app (consulta y validación de partidas). No modifican tu ROM ni tu partida.</p>
    <p class="sub">Edita desde las fichas de Pokémon y movimientos (botón Editar) y desde la tabla de tipos. Los cambios se guardan en este navegador; exporta el .json para conservarlos o compartirlos.</p>
    <div class="acciones">
      <button class="prim" onclick={copiar}>Copiar JSON</button>
      <button onclick={descargar}>Descargar .json</button>
      <button onclick={() => (verJson = !verJson)}>{verJson ? 'Ocultar JSON' : 'Ver JSON'}</button>
    </div>
    {#if copiado}<p class="msg">{copiado}</p>{/if}
    {#if Object.values(hijoActivo.eliminar ?? {}).some(l => l.length)}
      <h3>Eliminados</h3>
      <ul class="paqs">
        {#each Object.entries(hijoActivo.eliminar) as [s, ids]}
          {#each ids as id}<li><span>{nombreBase(s, id)}</span> <small>{s === 'especies' ? 'Pokémon' : s === 'movimientos' ? 'Movimiento' : s}</small><button class="peq" onclick={() => restaurarEliminado(s, id)}>Restaurar</button></li>{/each}
        {/each}
      </ul>
    {/if}
    {#if verJson}<textarea class="json" readonly value={json} onfocus={e => e.currentTarget.select()}></textarea>{/if}
  </section>
{/if}

<section>
  <h2>Paquete activo</h2>
  {#if validacion}
    <p>{validacion.errores.length} errores · {validacion.avisos.length} avisos</p>
    {#if validacion.errores.length || validacion.avisos.length}
      <details><summary>Ver detalle</summary>
        <ul class="informe">
          {#each validacion.errores.slice(0, 200) as x}<li class="err">{x}</li>{/each}
          {#each validacion.avisos.slice(0, 200) as x}<li>{x}</li>{/each}
        </ul>
      </details>
    {/if}
  {/if}
</section>

<section>
  <h2>Crear hack</h2>
  <p class="sub">Parte de un juego (o de otro hack) y guarda solo lo que cambies.</p>
  <form class="editor" onsubmit={crear}>
    <label>Basado en <select bind:value={baseNuevo}>{#each todos as p (p.id)}<option value={p.id}>{p.nombre}</option>{/each}</select></label>
    <label>Nombre del hack <input bind:value={nombreNuevo} placeholder="Por ejemplo: Cristal Difícil" /></label>
    {#if nombreNuevo}<p class="sub">Id: {slug(nombreNuevo) || '—'}</p>{/if}
    {#if errNuevo}<p class="error">{errNuevo}</p>{/if}
    <div class="acciones"><button type="submit" class="prim">Crear y abrir</button></div>
  </form>
</section>

<section>
  <h2>Importar paquete</h2>
  <p class="sub">Archivo .json en formato v0.4. Puede ser completo o extender a otro paquete (campo <code>manifiesto.extiende</code>).</p>
  <input bind:this={input} type="file" accept=".json,application/json" onchange={e => { importar(e.currentTarget.files?.[0]); input.value = ''; }} aria-label="Importar paquete" />
  {#if mensaje}<p class="msg">{mensaje}</p>{/if}
</section>

{#if importados.length}
  <section>
    <h2>Mis paquetes</h2>
    <ul class="paqs">
      {#each importados as p (p.manifiesto.id)}
        <li class:on={actual === p.manifiesto.id}>
          <button class="enlace" onclick={() => elegir(p.manifiesto.id)}>{p.manifiesto.nombre}</button>
          <small>{p.manifiesto.extiende ? 'extiende ' + p.manifiesto.extiende + ' · ' + contarCambios(p) + ' cambios' : 'completo'}</small>
          <button class="peq" onclick={() => borrar(p.manifiesto.id)}>Quitar</button>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<section>
  <h2>Oficiales</h2>
  <ul class="paqs">
    {#each indice as p (p.id)}
      <li class:on={actual === p.id}><button class="enlace" onclick={() => elegir(p.id)}>{p.nombre}</button> <small>{motorDe(p).replace('gen', 'Gen ')}</small></li>
    {/each}
  </ul>
  <p class="sub">Solo lectura. Datos generados desde PokeAPI; algunos faltan o son aproximados (ver huecos.json).</p>
</section>
