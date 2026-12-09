<script>
  // Actualizar a la regulación actual (v0.57: movimientos). Compara cada movimiento con el juego más reciente en que existe
  // y aplica de una vez los campos elegidos. Después se puede retocar uno a uno en Movimientos.
  import { cargarResuelto } from '../lib/datos.js';
  import { cargarFuentes, proponerMovimientos, aplicarMovimiento, CAMPOS_MOV } from '../lib/actualizar.js';
  let { ix, ed, hack, importados } = $props();

  const porMovimiento = $derived(ix.reglas.categoria_dano !== 'por_tipo');
  const esCristal = $derived(hack.base.manifiesto.juego_base === 'cristal');
  let fuentes = $state.raw(null), cargando = $state(false), error = $state(''), msg = $state('');
  let campos = $state(Object.fromEntries(Object.keys(CAMPOS_MOV).map(k => [k, true])));
  let verLista = $state(false);

  const propuesta = $derived(fuentes ? proponerMovimientos(ix.p, fuentes, { porMovimiento }) : []);
  const elegidos = $derived(new Set(Object.keys(campos).filter(k => campos[k] && (k !== 'categoria' || porMovimiento))));
  const utiles = $derived(propuesta.map(x => ({ ...x, cambios: x.cambios.filter(c => elegidos.has(c.campo)) })).filter(x => x.cambios.length));
  const porCampo = $derived(Object.fromEntries(Object.keys(CAMPOS_MOV).map(k => [k, propuesta.filter(x => x.cambios.some(c => c.campo === k)).length])));

  const nombreTipo = id => ix.p.tipos?.find(t => t.id === id)?.nombre ?? id ?? '—';
  const CAT = { fisico: 'Físico', especial: 'Especial', estado: 'Estado' };
  function valor(campo, v) {
    if (v == null) return campo === 'categoria' ? 'según su tipo' : '—';
    if (campo === 'tipo') return nombreTipo(v);
    if (campo === 'categoria') return CAT[v] ?? v;
    if (campo === 'probabilidad') return `${v} %`;
    return String(v);
  }

  async function comparar() {
    error = ''; msg = ''; cargando = true;
    try { fuentes = await cargarFuentes(id => cargarResuelto(id, importados)); }
    catch (e) { error = e.message; }
    cargando = false;
  }
  async function aplicar() {
    error = ''; msg = '';
    try {
      const mapa = new Map(ix.p.movimientos.map(m => [m.id, m]));
      const lista = utiles.map(x => aplicarMovimiento($state.snapshot(mapa.get(x.id)), x.cambios, elegidos));
      await ed.copia('Antes de actualizar los movimientos');
      await ed.guardarVarios('movimientos', lista);
      msg = `${lista.length} movimiento${lista.length === 1 ? '' : 's'} actualizado${lista.length === 1 ? '' : 's'}. Puedes retocarlos uno a uno en Movimientos o deshacerlo todo con Deshacer.`;
    } catch (e) { error = e.message; }
  }
</script>

<p class="sub">Pone los datos de cada movimiento como en el juego más reciente en el que existe. Después puedes retocar cualquiera a mano.</p>

<section class="bloque">
  <h3>Movimientos</h3>
  {#if !fuentes}
    <div class="acciones"><button class="prim" onclick={comparar} disabled={cargando}>{cargando ? 'Cargando datos recientes…' : 'Comparar con la regulación actual'}</button></div>
  {:else}
    <fieldset class="campos">
      <legend>Qué actualizar</legend>
      {#each Object.entries(CAMPOS_MOV) as [k, t] (k)}
        {@const off = k === 'categoria' && !porMovimiento}
        <label class:off><input type="checkbox" bind:checked={campos[k]} disabled={off} /> {t} <small>{off ? (esCristal ? 'activa antes Físico/Especial' : 'este juego la decide el tipo') : `${porCampo[k]} cambian`}</small></label>
      {/each}
    </fieldset>
    <p class="resumen"><b>{utiles.length}</b> movimiento{utiles.length === 1 ? '' : 's'} cambia{utiles.length === 1 ? '' : 'n'} con lo elegido.</p>
    {#if utiles.length}
      <button class="enlace" onclick={() => (verLista = !verLista)} aria-expanded={verLista}>{verLista ? 'Ocultar la lista' : 'Ver qué cambia'}</button>
      {#if verLista}
        <ul class="lista">
          {#each utiles as x (x.id)}
            <li><b>{x.nombre}</b> <small>({x.de})</small>
              <span>{#each x.cambios as c, i (c.campo)}{i ? ' · ' : ''}{CAMPOS_MOV[c.campo]} {valor(c.campo, c.antes)} → <b>{valor(c.campo, c.despues)}</b>{/each}</span></li>
          {/each}
        </ul>
      {/if}
      <div class="acciones"><button class="prim" onclick={aplicar}>Actualizar {utiles.length} movimiento{utiles.length === 1 ? '' : 's'}</button></div>
    {/if}
    <p class="nota">No se cambian: los efectos (por ejemplo, el daño al fallar Patada Salto Alta), los movimientos de daño fijo o variable (Sísmico, Patada Baja…), los que nunca fallan ni los tipos que este juego no tiene{esCristal ? ' (en Cristal no hay tipo Hada; Maldición se queda como está)' : ''}.</p>
  {/if}
</section>

<section class="bloque">
  <h3>Pokémon</h3>
  <p class="nota">Estadísticas, tipos y movimientos que aprenden: en la próxima versión.</p>
</section>

{#if msg}<p class="ok">{msg}</p>{/if}
{#if error}<p class="error">{error}</p>{/if}

<style>
  .bloque { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 12px 14px; margin: 10px 0; display: grid; gap: 10px; }
  h3 { font: 700 16px var(--display); margin: 0; color: var(--ink); }
  .campos { border: 0; padding: 0; margin: 0; display: grid; gap: 6px; }
  .campos legend { font-weight: 700; font-size: 14px; margin-bottom: 4px; }
  .campos label { display: flex; gap: 8px; align-items: center; font-size: 14.5px; }
  .campos input { width: 18px; height: 18px; accent-color: var(--red); }
  .campos small { color: var(--sub); font-size: 12.5px; margin-left: auto; text-align: right; }
  .campos label.off { color: var(--sub); }
  .resumen { margin: 0; }
  .lista { list-style: none; margin: 0; padding: 0; max-height: 50vh; overflow: auto; display: grid; gap: 4px; }
  .lista li { display: grid; font-size: 13.5px; padding: 6px 8px; border-radius: 10px; background: var(--hundido); }
  .lista small { color: var(--sub); }
  .enlace { justify-self: start; background: none; border: 0; padding: 0; color: var(--red); font: inherit; font-weight: 600; cursor: pointer; text-decoration: underline; }
  .nota { color: var(--sub); font-size: 13px; margin: 0; }
</style>
