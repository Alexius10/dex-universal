<script>
  import { confirmar as preguntar, avisar } from '../lib/dialogo.svelte.js';
  // Herramienta Físico/Especial (v0.46 Cristal; v1.24 también Rojo Fuego / Verde Hoja): activa la división física/especial y permite elegir la
  // categoría de cada movimiento con daño. «Oficiales» = las de la 4.ª generación en adelante (Diamante/Perla).
  import { monsFrente } from '../lib/rom/frente4.js';
  import Icono from './Icono.svelte';
  import TipoBadge from './TipoBadge.svelte';
  let { ix, ed, hack, cargarOficial } = $props();

  const juego = $derived({ frlg: 'Rojo Fuego y Verde Hoja', e: 'Esmeralda', rs: 'Rubí y Zafiro', 'oro-plata': 'Oro y Plata' }[hack.base.manifiesto.juego_base] ?? 'Cristal');
  // v1.33: en los paquetes de Rojo Fuego leídos de la ROM los tipos no traen categoría (cuenta como físico). Al activar
  // sin las oficiales, los movimientos de los tipos especiales se fijan como especiales para que conserven la de su tipo.
  const ESP_G3 = new Set(['fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark']);
  const porTipoG3 = () => (hack.base.manifiesto.juego_base === 'frlg' ? daninos.filter(m => !m.categoria && ESP_G3.has(m.tipo) && catTipo(m.tipo) !== 'especial').map(m => ({ ...$state.snapshot(m), categoria: 'especial' })) : []);
  const activa = $derived(ix.reglas.categoria_dano === 'por_movimiento');
  const enBase = $derived(hack.base.reglas?.categoria_dano === 'por_movimiento');
  const baseMov = $derived(new Map(hack.base.movimientos.map(m => [m.id, m])));
  const catTipo = t => ix.tipos.get(t)?.categoria ?? 'fisico';
  // Movimientos con daño: los que no son de estado en el juego base
  const daninos = $derived(ix.p.movimientos.filter(m => baseMov.get(m.id)?.categoria !== 'estado' && m.categoria !== 'estado'));
  const cat = m => (m.categoria && m.categoria !== 'estado' ? m.categoria : catTipo(m.tipo));

  let oficial = $state(null), error = $state(''), ocupado = $state(false), msg = $state('');
  $effect(() => {
    let vivo = true;
    cargarOficial('diamante-perla').then(p => { if (vivo) oficial = new Map(p.movimientos.map(m => [m.id, m.categoria])); }).catch(() => { if (vivo) error = 'No se pudieron cargar las categorías oficiales.'; });
    return () => { vivo = false; };
  });
  const difOficial = $derived(oficial ? daninos.filter(m => { const o = oficial.get(m.id); return (o === 'fisico' || o === 'especial') && o !== cat(m); }) : []);
  const nEsp = $derived(daninos.filter(m => cat(m) === 'especial').length);

  let busca = $state(''), soloCambian = $state(true);
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const lista = $derived(daninos.filter(m => (!soloCambian || cat(m) !== catTipo(m.tipo)) && (!busca.trim() || norm(m.nombre).includes(norm(busca.trim())))).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));

  const conOficial = () => difOficial.map(m => ({ ...$state.snapshot(m), categoria: oficial.get(m.id) === catTipo(m.tipo) && !baseMov.get(m.id)?.categoria ? null : oficial.get(m.id) }));
  async function activar(conOf) {
    error = ''; msg = ''; ocupado = true;
    try { await ed.division(true, conOf ? conOficial() : porTipoG3()); msg = conOf ? 'Activada con las categorías oficiales.' : 'Activada: de momento cada movimiento conserva la categoría de su tipo.'; }
    catch (e) { error = e.message; }
    ocupado = false;
  }
  async function aplicarOficial() {
    error = ''; msg = ''; ocupado = true;
    try { const l = conOficial(); await ed.guardarVarios('movimientos', l); msg = `Aplicadas las categorías oficiales a ${l.length} movimientos.`; }
    catch (e) { error = e.message; }
    ocupado = false;
  }
  async function poner(m, c) {
    error = ''; msg = '';
    try { await ed.guardar('movimientos', { ...$state.snapshot(m), categoria: c === catTipo(m.tipo) && !baseMov.get(m.id)?.categoria ? null : c }); }
    catch (e) { error = e.message; }
  }
  // v1.36: ataques de los entrenadores y del Frente según su categoría (sin azar), marcado por defecto
  const ajuste = $derived(ix.reglas.ajustar_categoria !== false);
  const cifrasAjuste = $derived.by(() => { hack.hijo; return ed.resumenReceta().ajuste ?? null; });
  async function cambiarAjuste(v) {
    error = ''; msg = ''; ocupado = true;
    try { await ed.fijarReceta({}, { reglas: { ajustar_categoria: v ? null : false } }); }
    catch (e) { error = e.message; }
    ocupado = false;
  }
  async function desactivar() {
    if (!await preguntar({ titulo: '¿Desactivar físico/especial por movimiento?', texto: 'Cada movimiento vuelve a usar la categoría de su tipo. Podrás deshacerlo.', si: 'Desactivar' })) return;
    ocupado = true;
    try { await ed.division(false); msg = 'Desactivada: cada movimiento vuelve a usar la categoría de su tipo.'; avisar('Físico/especial desactivado', { deshacer: () => ed.deshacer() }); } catch (e) { error = e.message; }
    ocupado = false;
  }
</script>

<p class="sub">En {juego}, que un ataque sea físico (usa Ataque) o especial (usa Ataque Especial) lo decide su tipo. Ej.: Puño Fuego es especial solo por ser de Fuego. Con esto activado, cada ataque tiene su propia categoría, como en los juegos desde Diamante y Perla: Puño Fuego pasa a ser físico.</p><details class="mas-info"><summary>Más información</summary><p>En {juego} son especiales los de Fuego, Agua, Planta, Eléctrico, Psíquico, Hielo, Dragón y Siniestro; el resto, físicos.</p></details>

{#if !activa}
  <div class="tarjeta">
    <p>{#if ['frlg', 'e', 'rs'].includes(hack.base.manifiesto.juego_base)}Al generar la ROM, Fragua guarda la categoría en los datos de cada movimiento y cambia las partes del combate que miraban el tipo: el cálculo de daño, los objetos que potencian un tipo, Contraataque y Manto Espejo. La IA del rival sigue mirando el tipo.{:else}Al generar la ROM, Fragua añade al juego una tabla con la categoría de cada movimiento y cambia las partes del combate que miraban el tipo: el cálculo de daño, los golpes críticos, Contraataque, Manto Espejo y la IA del rival con esos dos.{/if} La tabla de tipos y la bonificación por tipo no cambian.</p>
    <div class="acciones">
      <button class="prim" disabled={ocupado || !oficial} onclick={() => activar(true)}>Activar con las categorías oficiales{oficial ? ` (${difOficial.length} cambian)` : '…'}</button>
      <button disabled={ocupado} onclick={() => activar(false)}>Activar y elegir a mano</button>
    </div>
  </div>
{:else}
  <div class="resumen">
    <span><b>{daninos.length - nEsp}</b> físicos</span><span><b>{nEsp}</b> especiales</span>
    <span><b>{daninos.filter(m => cat(m) !== catTipo(m.tipo)).length}</b> distintos de su tipo</span>
  </div>
  <div class="acciones">
    {#if oficial && difOficial.length}<button class="prim" disabled={ocupado} onclick={aplicarOficial}>Aplicar las categorías oficiales ({difOficial.length})</button>{:else if oficial}<span class="ok-of"><Icono n="hecho" tam={18} />Coinciden con las oficiales</span>{/if}
    {#if !enBase}<button disabled={ocupado} onclick={desactivar}>Desactivar</button>{/if}
  </div>
  <label class="chk-ajuste"><input type="checkbox" checked={ajuste} disabled={ocupado} onchange={e => cambiarAjuste(e.currentTarget.checked)} /><span>Ajustar los ataques de los entrenadores{hack.base.manifiesto.juego_base === 'e' ? ' y del Frente Batalla' : hack.base.manifiesto.juego_base === 'rs' ? ' y de la Torre Batalla' : ''} a su categoría
    <small>Un Pokémon físico (Ataque mayor que At. Esp. en más de un 15 %) que lleva un ataque especial lo cambia por uno físico que pueda aprender, del mismo tipo si lo hay; y al revés. Ej.: el Gyarados de Plubio cambia Surf por Cascada. Sin azar: siempre sale lo mismo. Los Pokémon mixtos, los ataques de estado y tus cambios a mano no se tocan.{#if ajuste && cifrasAjuste} Ahora: {[cifrasAjuste.entrenadores && `${cifrasAjuste.entrenadores} entrenadores`, cifrasAjuste.frente && `${cifrasAjuste.frente} ${monsFrente(hack.base.manifiesto.juego_base)}`].filter(Boolean).join(' y ')}.{/if}</small></span></label>
  <div class="filtros">
    <input type="search" placeholder="Buscar movimiento" bind:value={busca} aria-label="Buscar movimiento" />
    <label class="chk"><input type="checkbox" bind:checked={soloCambian} /> Solo los distintos de su tipo</label>
  </div>
  <ul class="movs">
    {#each lista.slice(0, 120) as m (m.id)}
      {@const c = cat(m)}
      <li>
        <span class="n"><b>{m.nombre}</b><TipoBadge {ix} id={m.tipo} peque />{#if oficial && oficial.get(m.id) !== c && (oficial.get(m.id) === 'fisico' || oficial.get(m.id) === 'especial')}<small class="dif">oficial: {oficial.get(m.id) === 'fisico' ? 'Físico' : 'Especial'}</small>{/if}</span>
        <span class="seg" role="group" aria-label="Categoría de {m.nombre}">
          <button class:on={c === 'fisico'} aria-pressed={c === 'fisico'} onclick={() => poner(m, 'fisico')}>Físico</button>
          <button class:on={c === 'especial'} aria-pressed={c === 'especial'} onclick={() => poner(m, 'especial')}>Especial</button>
        </span>
      </li>
    {:else}<li class="sub">{soloCambian ? 'Todos usan la categoría de su tipo. Quita el filtro para cambiar cualquiera.' : 'Ningún movimiento coincide.'}</li>{/each}
  </ul>
  {#if lista.length > 120}<p class="nota">Se muestran 120 de {lista.length}; usa el buscador.</p>{/if}
  <p class="nota">También puedes cambiarla en la ficha de cada movimiento (Editar). Los movimientos de estado no se tocan.</p>
{/if}
{#if msg}<p class="ok">{msg}</p>{/if}
{#if error}<p class="error">{error}</p>{/if}

<style>
  .chk-ajuste { display: flex; gap: 10px; align-items: flex-start; margin: 10px 0; cursor: pointer; }
  .chk-ajuste input { margin-top: 3px; width: 20px; height: 20px; flex: none; }
  .chk-ajuste small { display: block; color: var(--sub); font-size: 13px; margin-top: 2px; }
  .tarjeta { background: var(--card); border: 1px solid var(--line); border-radius: var(--r); padding: 14px 16px; box-shadow: var(--sombra); }
  .tarjeta p { margin: 0 0 12px; line-height: 1.5; }
  .resumen { display: flex; flex-wrap: wrap; gap: 8px; margin: 6px 0 12px; }
  .resumen span { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 8px 12px; font-size: 14px; color: var(--sub); }
  .resumen b { color: var(--ink); font: 700 17px var(--display); margin-right: 4px; }
  .ok-of { display: inline-flex; align-items: center; gap: 6px; color: var(--good); font-weight: 600; font-size: 14px; }
  .filtros { display: flex; flex-wrap: wrap; gap: 8px 10px; align-items: center; margin: 12px 0 8px; }
  .filtros input[type=search] { flex: 1 1 220px; }
  .movs { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
  .movs li { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: space-between; background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 8px 10px; }
  .n { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
  .dif { color: var(--warn); font-size: 12.5px; font-weight: 600; }
  .seg { display: inline-flex; padding: 3px; gap: 3px; background: var(--hundido); border-radius: 10px; }
  .seg button { border: 0; background: none; color: var(--sub); border-radius: 8px; min-height: 36px; padding: 0 12px; font: 600 13.5px var(--texto); cursor: pointer; }
  .seg button.on { background: var(--card); color: var(--ink); box-shadow: var(--sombra); }
  .seg button.on:first-child { color: #e2522f; }
  .seg button.on:last-child { color: #4f7be8; }
  .ok { font-size: 14px; color: var(--sub); }
</style>
