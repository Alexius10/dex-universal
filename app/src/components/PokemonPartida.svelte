<script>
  import Sprite from './Sprite.svelte';
  import TipoBadge from './TipoBadge.svelte';
  import { STAT_NOMBRE, nombreDe } from '../lib/ui.js';
  import { calcularStats, nivelDeExp, efectoNaturaleza, nombreBall } from '../lib/sav/pk5.js';
  import { habilidadDe, generoDe } from '../lib/sav/pk3.js';
  import { aprendizajeDe } from '../lib/datos.js';
  import EditorPk from './EditorPk.svelte';
  let { ix, mapa, pk, sav = null, abrir, especieDe, editar } = $props();
  let editando = $state(false), verHuevo = $state(false); // v2.05: lo que lleva un Huevo no se enseña si no se pide
  const e = $derived(especieDe(pk));
  const nivel = $derived(pk.nivel ?? (e ? nivelDeExp(e.crecimiento, pk.exp) : null));
  const natId = $derived(mapa.naturalezas[pk.naturaleza]);
  const habId = $derived(habilidadDe(pk, e, mapa));
  const sexo = $derived(generoDe(pk, e));
  const objId = $derived(mapa.objetos[pk.objeto]);
  const movs = $derived(pk.movimientos.filter(Boolean).map(n => ({ n, id: mapa.movimientos[n] })));
  const ap = $derived(e ? aprendizajeDe(ix, e) : {});
  const aprendibles = $derived(new Set([...(ap.nivel ?? []).map(x => x[1]), ...(ap.maquinas ?? []), ...(ap.huevo ?? []), ...(ap.tutor ?? [])]));
  const habOk = $derived(!e || !ix.reglas.habilidades || e.habilidades.some(h => h.id === habId));
  const calc = $derived(e && nivel ? calcularStats(e.stats, pk.iv, pk.ev, nivel, pk.naturaleza) : null);
  const nat = $derived(efectoNaturaleza(pk.naturaleza));
  const orden = ['ps', 'ataque', 'defensa', 'at_esp', 'def_esp', 'velocidad'];
  const totalEV = $derived(Object.values(pk.ev).reduce((a, b) => a + b, 0));
</script>

<article class="ficha">
{#if pk.huevo && !verHuevo}
  <header><span class="num">{pk.lugar.tipo === 'equipo' ? `Equipo · ${pk.lugar.i + 1}` : `Caja ${pk.lugar.caja + 1} · ${pk.lugar.i + 1}`}</span><h1>Huevo</h1>
    <p class="sub">{pk.amistad <= 1 ? `Eclosiona en ${sav?.pasosHuevo ?? 256} pasos como mucho.` : `Eclosiona en unos ${(pk.amistad * (sav?.pasosHuevo ?? 256)).toLocaleString('es')} pasos.`}</p>
    <div class="edbar"><button class="peq" onclick={() => (verHuevo = true)}>Ver lo que lleva</button></div></header>
{:else}
  <header>
    {#if e && !pk.huevo}<span class="sprite-cab"><Sprite id={e.id} numero={e.numero} variocolor={pk.variocolor} tam={120} alt={e.nombre} animado /><i class="plataforma" aria-hidden="true"></i></span>{/if}
    <span class="num">{pk.lugar.tipo === 'equipo' ? `Equipo · ${pk.lugar.i + 1}` : `Caja ${pk.lugar.caja + 1} · ${pk.lugar.i + 1}`}</span>
    <h1>{pk.mote || e?.nombre || `Especie ${pk.especie}`}{#if pk.variocolor}{' '}<span class="mod" title="Variocolor">★</span>{/if}</h1>
    {#if e}
      <p class="sub"><button class="enlace" onclick={() => abrir('especie', e.id)}>{e.nombre}</button> · {sexo === 'hembra' ? 'Hembra' : sexo ? 'Macho' : 'Sin género'}{pk.huevo ? ' · Huevo' : ''}</p>
      <div class="tipos">{#each e.tipos as t}<TipoBadge {ix} id={t} />{/each}</div>
      {#if ix.difEsp?.get(e.id)?.tipos}<p class="cambio">Tipo cambiado en este juego · oficial: <span class="tipos">{#each ix.difEsp.get(e.id).tipos as t}<TipoBadge {ix} id={t} peque />{/each}</span></p>{/if}
    {:else}<p class="error">La especie {pk.especie}{pk.forma ? ` (forma ${pk.forma})` : ''} no está en los datos del juego cargado.</p>{/if}
    {#if e && !pk.huevo}
      <div class="edbar"><button class="peq" onclick={() => (editando = !editando)}>{editando ? 'Cerrar editor' : 'Editar'}</button></div>
      {#if editando}{#key pk.pid + '-' + pk.exp}<EditorPk {ix} {mapa} {pk} {e} {sav} guardar={c => { editar(pk, e, c); editando = false; }} cerrar={() => (editando = false)} />{/key}{/if}
    {/if}
    {#if !pk.sumaOk}<p class="error">La suma de control de este Pokémon no coincide: los datos pueden estar dañados.</p>{/if}
  </header>

  <section class="datos">
    <div><h3>Nivel</h3><p>{nivel ?? '—'} <small class="sub">({pk.exp.toLocaleString('es')} exp.)</small></p></div>
    <div><h3>Naturaleza</h3><p>{nombreDe(ix.naturalezas, natId)}{#if nat.sube}{' '}<small class="sub">(+{STAT_NOMBRE[nat.sube]}, −{STAT_NOMBRE[nat.baja]})</small>{/if}</p></div>
    <div><h3>Habilidad</h3><p>{nombreDe(ix.habilidades, habId)}{#if pk.habOculta}{' '}<em>(oculta)</em>{/if}</p>
      {#if !habOk}<p class="nota aviso">Esta especie no tiene esa habilidad en los datos del juego cargado.</p>{/if}</div>
    <div><h3>Objeto</h3><p>{pk.objeto ? nombreDe(ix.objetos, objId) : 'Ninguno'}</p></div>
    <div><h3>Poké Ball</h3><p>{nombreBall(pk.ball, n => ix.objetos.get(mapa.objetos[n])?.nombre)}{pk.pokerus ? (pk.pokerus & 15 ? ' · con Pokérus' : ' · Pokérus superado') : ''}</p></div>
    <div><h3>Entrenador original</h3><p>{pk.entrenador} <small class="sub">(ID {pk.tid})</small></p></div>
    <div><h3>Amistad</h3><p>{pk.amistad}</p></div>
  </section>

  <section>
    <h2>Movimientos</h2>
    <ul class="paqs">
      {#each movs as m, i}
        {@const mv = ix.movimientos.get(m.id)}
        <li>
          {#if mv}<button class="enlace" onclick={() => abrir('movimiento', mv.id)}>{mv.nombre}</button> <TipoBadge {ix} id={mv.tipo} peque />{:else}<span>Movimiento {m.n}</span>{/if}
          <small>PP +{pk.ppMas[pk.movimientos.indexOf(m.n)]}</small>
          {#if e && mv && !aprendibles.has(mv.id)}<span class="nota-in aviso">no está en su lista de aprendizaje</span>{/if}
        </li>
      {/each}
    </ul>
    {#if e && movs.some(m => !aprendibles.has(m.id))}<p class="sub">Puede ser un movimiento de evento, de un tutor especial o aprendido con otra especie antes de evolucionar o cambiar.</p>{/if}
  </section>

  <section>
    <h2>Estadísticas</h2>
    <div class="scroll">
      <table class="movs">
        <thead><tr><th></th><th class="n">Base</th><th class="n">IV</th><th class="n">EV</th><th class="n">Calc.</th>{#if pk.statsGuardados}<th class="n">Partida</th>{/if}</tr></thead>
        <tbody>
          {#each orden as s}
            <tr><td>{STAT_NOMBRE[s]}{#if nat.sube === s}{' '}<span class="x malo">+</span>{:else if nat.baja === s}{' '}<span class="x">−</span>{/if}</td>
              <td class="n">{e?.stats[s] ?? '—'}</td><td class="n">{pk.iv[s]}</td><td class="n">{pk.ev[s]}</td><td class="n">{calc?.[s] ?? '—'}</td>
              {#if pk.statsGuardados}<td class="n" class:difiere={calc && calc[s] !== pk.statsGuardados[s]}>{pk.statsGuardados[s]}</td>{/if}</tr>
          {/each}
          <tr class="total"><td>Total EV</td><td></td><td></td><td class="n">{totalEV}</td><td></td>{#if pk.statsGuardados}<td></td>{/if}</tr>
        </tbody>
      </table>
    </div>
    {#if calc && pk.statsGuardados}
      {#if orden.every(s => calc[s] === pk.statsGuardados[s])}<p class="sub">Las estadísticas calculadas coinciden con las de la partida.</p>
      {:else}<p class="nota aviso">Las estadísticas calculadas no coinciden con las de la partida: probablemente los datos cargados no son de la ROM con la que se jugó. Carga esa ROM en Partida.</p>{/if}
    {/if}
  </section>
{/if}
</article>
