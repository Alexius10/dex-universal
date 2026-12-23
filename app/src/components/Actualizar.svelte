<script>
  import { esGen2 } from '../lib/rom/familia2.js';
  import { confirmar, avisar } from '../lib/dialogo.svelte.js';
  // Actualizar a la regulación actual (v0.57: movimientos; v0.58: Pokémon). Compara cada movimiento con el juego más reciente en que existe
  // y aplica de una vez los campos elegidos. Después se puede retocar uno a uno en Movimientos.
  import { cargarResuelto } from '../lib/datos.js';
  import { cargarFuentes, proponerMovimientos, aplicarMovimiento, CAMPOS_MOV, proponerEspecies, aplicarEspecie, CAMPOS_ESP, nombreStat, precisionQueSeQueda } from '../lib/actualizar.js';
  let { ix, ed, hack, importados } = $props();

  const porMovimiento = $derived(ix.reglas.categoria_dano !== 'por_tipo');
  const es2 = $derived(esGen2(hack.base.manifiesto.juego_base));
  const esCristal = $derived(hack.base.manifiesto.juego_base === 'cristal');
  const conProb = $derived(['cristal', 'oro-plata', 'frlg', 'e', 'rs'].includes(hack.base.manifiesto.juego_base)); // v1.06
  let fuentes = $state.raw(null), cargando = $state(false), error = $state(''), msg = $state('');
  let campos = $state(Object.fromEntries(Object.keys(CAMPOS_MOV).map(k => [k, true])));
  let verLista = $state(false);

  const seQueda = $derived(precisionQueSeQueda(ix.p));
  const lista = l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l.at(-1) : l[0]);
  const propuesta = $derived(fuentes ? proponerMovimientos(ix.p, fuentes, { porMovimiento, probabilidad: conProb }) : []);
  const elegidos = $derived(new Set(Object.keys(campos).filter(k => campos[k] && (k !== 'categoria' || porMovimiento) && (k !== 'probabilidad' || conProb))));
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

  // Pokémon
  let camposE = $state(Object.fromEntries(Object.keys(CAMPOS_ESP).map(k => [k, true])));
  let soloAnadir = $state(false), verListaE = $state(false);
  const propE = $derived(fuentes ? proponerEspecies(ix.p, fuentes) : []);
  const elegE = $derived(new Set(Object.keys(camposE).filter(k => camposE[k])));
  const ajustar = x => {
    if (!soloAnadir || !x.cambios.maquinas) return x;
    const e = ix.p.especies.find(y => y.id === x.id);
    const m = x.cambios.maquinas;
    return { ...x, cambios: { ...x.cambios, maquinas: m.mas.length ? { maquinas: [...new Set([...m.maquinas, ...(e.aprendizaje?.maquinas ?? [])])].sort(), tutor: [...new Set([...m.tutor, ...(e.aprendizaje?.tutor ?? [])])].sort(), mas: m.mas, menos: [] } : undefined } };
  };
  const utilesE = $derived(propE.map(ajustar).map(x => ({ ...x, cambios: Object.fromEntries(Object.entries(x.cambios).filter(([k, v]) => v && elegE.has(k))) })).filter(x => Object.keys(x.cambios).length));
  const porCampoE = $derived(Object.fromEntries(Object.keys(CAMPOS_ESP).map(k => [k, propE.map(ajustar).filter(x => x.cambios[k]).length])));
  const nomMov = id => ix.p.movimientos.find(m => m.id === id)?.nombre ?? id;
  const nomHab = h => `${ix.p.habilidades?.find(x => x.id === h.id)?.nombre ?? h.id}${h.oculta ? ' (oculta)' : ''}`;
  const lista3 = a => a.length <= 3 ? a.map(nomMov).join(', ') : `${a.slice(0, 3).map(nomMov).join(', ')} y ${a.length - 3} más`;
  // v0.83: la regulación es la primera capa de la receta. Se guardan los campos elegidos (sumados a los de antes)
  const reg = () => ed.receta().regulacion ?? {};
  const unir = (a, b) => (a?.campos == null && a ? null : [...new Set([...(a?.campos ?? []), ...b])]);
  async function aplicarE() {
    error = ''; msg = '';
    try {
      const n = utilesE.length, r = reg();
      await ed.copia('Antes de actualizar los Pokémon');
      await ed.fijarReceta({ regulacion: { ...r, esp: { campos: unir(r.esp, [...elegE]), soloAnadir: r.esp ? !!r.esp.soloAnadir && soloAnadir : soloAnadir } } });
      avisar(`${n} Pokémon actualizados`, { deshacer: () => ed.deshacer() });
      msg = `${n} Pokémon actualizado${n === 1 ? '' : 's'}. Queda en la receta del hack: puedes retocarlos uno a uno en Pokémon (tus retoques mandan) o quitarlo desde Receta.`;
    } catch (e) { error = e.message; }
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
      const n = utiles.length, r = reg();
      await ed.copia('Antes de actualizar los movimientos');
      await ed.fijarReceta({ regulacion: { ...r, movs: { campos: unir(r.movs, [...elegidos]) } } });
      avisar(`${n} movimientos actualizados`, { deshacer: () => ed.deshacer() });
      msg = `${n} movimiento${n === 1 ? '' : 's'} actualizado${n === 1 ? '' : 's'}. Queda en la receta del hack: puedes retocarlos uno a uno en Movimientos (tus retoques mandan) o quitarlo desde Receta.`;
    } catch (e) { error = e.message; }
  }
</script>

<p class="sub">Pone los movimientos y los Pokémon como en el juego más reciente en el que existen. Después puedes retocar cualquiera a mano.</p>

<section class="bloque">
  <h3>Movimientos</h3>
  {#if !fuentes}
    <div class="acciones"><button class="prim" onclick={comparar} disabled={cargando}>{cargando ? 'Cargando datos recientes…' : 'Comparar con la regulación actual'}</button></div>
  {:else}
    <fieldset class="campos">
      <legend>Qué actualizar</legend>
      {#each Object.entries(CAMPOS_MOV) as [k, t] (k)}
        {@const off = (k === 'categoria' && !porMovimiento) || (k === 'probabilidad' && !conProb)}
        <label class:off><input type="checkbox" bind:checked={campos[k]} disabled={off} /> {t} <small>{k === 'probabilidad' && !conProb ? 'en este juego aún no se puede guardar' : off ? (esCristal ? 'activa antes Físico/Especial' : 'este juego la decide el tipo') : `${porCampo[k]} cambian`}</small></label>
      {/each}
    </fieldset>
    {#if campos.precision && seQueda.nombres.length}<p class="nota-prec">Precisión: los que hoy nunca fallan pasan a «—». {lista(seQueda.nombres)} se quedan con su número: en este juego su efecto sí comprueba la precisión{seQueda.gen === 3 ? ' y con «—» fallarían siempre' : ', así que no se puede guardar que nunca fallen'}.</p>{/if}
    <p class="resumen"><b>{utiles.length}</b> movimiento{utiles.length === 1 ? '' : 's'} cambia{utiles.length === 1 ? '' : 'n'} con lo elegido.</p>
    {#if utiles.length}
      <button class="enlace" onclick={() => (verLista = !verLista)} aria-expanded={verLista}>{verLista ? 'Ocultar la lista' : 'Ver qué cambia'}</button>
      {#if verLista}
        <ul class="act-lista">
          {#each utiles as x (x.id)}
            <li><b>{x.nombre}</b> <small>({x.de})</small>
              <span>{#each x.cambios as c, i (c.campo)}{i ? ' · ' : ''}{CAMPOS_MOV[c.campo]} {valor(c.campo, c.antes)} → <b>{valor(c.campo, c.despues)}</b>{/each}</span></li>
          {/each}
        </ul>
      {/if}
      <div class="acciones"><button class="prim" onclick={aplicar}>Actualizar {utiles.length} movimiento{utiles.length === 1 ? '' : 's'}</button></div>
    {/if}
    <p class="nota">No se cambian: los efectos (por ejemplo, el daño al fallar Patada Salto Alta), los movimientos de daño fijo o variable (Sísmico, Patada Baja…), los que nunca fallan ni los tipos que este juego no tiene{es2 ? ' (aquí no hay tipo Hada; Maldición se queda como está)' : ''}.</p>
  {/if}
</section>

<section class="bloque">
  <h3>Pokémon</h3>
  {#if !fuentes}
    <p class="nota">Pulsa «Comparar con la regulación actual» arriba.</p>
  {:else}
    <fieldset class="campos">
      <legend>Qué actualizar</legend>
      {#each Object.entries(CAMPOS_ESP) as [k, t] (k)}
        {#if k !== 'habilidades' || (ix.p.habilidades ?? []).length}
          <label><input type="checkbox" bind:checked={camposE[k]} /> {t} <small>{porCampoE[k]} cambian</small></label>
        {/if}
      {/each}
      <label class="sub-op"><input type="checkbox" bind:checked={soloAnadir} disabled={!camposE.maquinas} /> MT: solo añadir, no quitar <small>las MT actuales son más restrictivas (por ejemplo, Tóxico solo para los de tipo Veneno)</small></label>
    </fieldset>
    <p class="resumen"><b>{utilesE.length}</b> Pokémon cambia{utilesE.length === 1 ? '' : 'n'} con lo elegido.</p>
    {#if utilesE.length}
      <button class="enlace" onclick={() => (verListaE = !verListaE)} aria-expanded={verListaE}>{verListaE ? 'Ocultar la lista' : 'Ver qué cambia'}</button>
      {#if verListaE}
        <ul class="act-lista">
          {#each utilesE as x (x.id)}
            {@const c = x.cambios}
            <li><b>{x.nombre}</b> <small>({x.de})</small>
              {#if c.stats}<span>{Object.entries(c.stats).map(([k, [a, b]]) => `${nombreStat(k)} ${a} → ${b}`).join(' · ')}</span>{/if}
              {#if c.tipos}<span>Tipo: {c.tipos[0].map(nombreTipo).join('/')} → {c.tipos[1].map(nombreTipo).join('/')}</span>{/if}
              {#if c.habilidades}<span>Habilidades: {c.habilidades[0].map(nomHab).join(', ')} → {c.habilidades[1].map(nomHab).join(', ')}</span>{/if}
              {#if c.nivel}<span>Por nivel: {c.nivel.mas.length ? `aprende ${lista3(c.nivel.mas)}` : 'cambian los niveles'}{c.nivel.menos.length ? `; deja ${lista3(c.nivel.menos)}` : ''}</span>{/if}
              {#if c.maquinas}<span>MT/MO: {c.maquinas.mas.length ? `+ ${lista3(c.maquinas.mas)}` : ''}{c.maquinas.mas.length && c.maquinas.menos.length ? '; ' : ''}{c.maquinas.menos.length ? `− ${lista3(c.maquinas.menos)}` : ''}</span>{/if}
            </li>
          {/each}
        </ul>
      {/if}
      <div class="acciones"><button class="prim" onclick={aplicarE}>Actualizar {utilesE.length} Pokémon</button></div>
    {/if}
    <p class="nota">Movimientos por nivel: la lista actual sin los ataques que este juego no tiene; si queda más corta que la original, se completa con los originales.</p><details class="mas-info"><summary>Más información</summary><p>Las MO nunca se quitan. Habilidades: solo las que existen en este juego. No se cambian la experiencia que dan, el crecimiento, la captura, los huevos ni las evoluciones{es2 ? '; en este juego no hay habilidades ni tipo Hada' : ''}.</p></details>
  {/if}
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
  .campos .sub-op { padding-left: 26px; flex-wrap: wrap; }
  .campos .sub-op small { margin-left: 0; text-align: left; flex-basis: 100%; }
  .resumen { margin: 0; }
  .act-lista { list-style: none; margin: 0; padding: 0; max-height: 50vh; overflow: auto; display: grid; gap: 4px; }
  .act-lista li { display: grid; font-size: 13.5px; padding: 6px 8px; border-radius: 10px; background: var(--hundido); }
  .act-lista small { color: var(--sub); }
  .enlace { justify-self: start; background: none; border: 0; padding: 0; color: var(--red); font: inherit; font-weight: 600; cursor: pointer; text-decoration: underline; }
  .nota { color: var(--sub); font-size: 13px; margin: 0; }
  .nota-prec { color: var(--sub); font-size: 13px; margin: 0; }
</style>
