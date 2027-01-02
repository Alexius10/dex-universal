<script>
  import ElegirObjeto from './ElegirObjeto.svelte'; // v1.48
  import { untrack } from 'svelte';
  import { STAT_NOMBRE, nombreDe, etiquetaNat } from '../lib/ui.js';
  import { habilidadDe, generoDe } from '../lib/sav/pk3.js';
  import { aprendizajeDe } from '../lib/datos.js';
  import { nivelDeExp, umbralGenero, indiceForma, nombreBall } from '../lib/sav/pk5.js';
  let { ix, mapa, pk, e, sav = null, guardar, cerrar } = $props();
  const ORDEN = ['ps', 'ataque', 'defensa', 'at_esp', 'def_esp', 'velocidad'];
  const inv = obj => new Map(Object.entries(obj).map(([k, v]) => [v, Number(k)]));
  const idxMov = inv(mapa.movimientos), idxHab = inv(mapa.habilidades), idxObj = inv(mapa.objetos);
  const ini = untrack(() => pk);
  const nomMov = n => ix.movimientos.get(mapa.movimientos[n])?.nombre ?? '';
  let mote = $state(ini.mote), nivel = $state(ini.nivel ?? nivelDeExp(untrack(() => e.crecimiento), ini.exp)), nat = $state(ini.naturaleza);
  let iv = $state({ ...ini.iv }), ev = $state({ ...ini.ev });
  let movs = $state([0, 1, 2, 3].map(i => (ini.movimientos[i] ? nomMov(ini.movimientos[i]) : '')));
  let objTxt = $state(ini.objeto ? (ix.objetos.get(mapa.objetos[ini.objeto])?.nombre ?? '') : '');
  // Especies elegibles: las que el juego puede guardar (n.º 1-649; formas solo si el paquete sabe su índice de forma)
  // Especies que el juego puede guardar: con índice interno (datos leídos de ROM) o n.º 1-649 (datos oficiales)
  const elegibles = ix.p.especies.filter(x => (x.indice_juego != null || (x.numero >= 1 && x.numero <= 649)) && (!x.forma_de || indiceForma(x) > 0));
  const espPorNombre = new Map(elegibles.map(x => [x.nombre.toLowerCase(), x]));
  let especieTxt = $state(untrack(() => e.nombre));
  const eSel = $derived(espPorNombre.get(especieTxt.trim().toLowerCase()) ?? null);
  const eAct = $derived(eSel ?? e);
  const habsEsp = $derived(eAct.habilidades ?? []);
  // v2.05: también las que no son suyas (un Huevo de Fragua puede nacer con cualquiera); antes, editar un Pokémon así se la cambiaba sin avisar. 0, 1, 2: las suyas; 'x:id': otra
  let habSel = $state(untrack(() => { const hs = e.habilidades ?? [], id = habilidadDe(ini, e, mapa), i = hs.findIndex(h => h.id === id && h.oculta === ini.habOculta), j = i < 0 ? hs.findIndex(h => h.id === id) : i; return j >= 0 ? j : id ? `x:${id}` : 0; }));
  const otrasHabs = [...ix.habilidades.values()].filter(h => idxHab.has(h.id)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  $effect(() => { if (typeof habSel === 'number' && habSel >= habsEsp.length) habSel = 0; });
  let variocolor = $state(ini.variocolor), genero = $state(untrack(() => generoDe(ini, e)) ?? 'macho');
  const soloSuyas = ini.numHab != null; // v2.10: en 3.ª el Pokémon solo guarda cuál de las dos de su especie usa
  const umbral = $derived(umbralGenero(eAct.ratio_hembra));
  let soloAprendibles = $state(true), error = $state('');

  // v2.06: más datos
  const maxObjeto = untrack(() => sav?.maxObjeto) ?? 638;
  const BALLS = (untrack(() => sav?.balls) ?? []).map(([v, o]) => ({ v, nombre: ix.objetos.get(mapa.objetos[o])?.nombre })).filter(x => x.nombre && (x.v < 17 || x.v === 25 || [7, 8].includes(ini.version))); // las de bonguri, solo en los de HeartGold y SoulSilver
  let ball = $state(ini.ball), amistad = $state(ini.amistad), masPP = $state([...ini.ppMas]), pokerus = $state(!ini.pokerus ? 'no' : ini.pokerus & 15 ? 'si' : 'pasado');
  let eoNombre = $state(ini.entrenador), eoTid = $state(ini.tid), eoSid = $state(ini.sid), eoChica = $state(ini.chicaEO);
  const ponerme = () => { const t = sav.entrenador; eoNombre = t.nombre; eoTid = t.tid; eoSid = t.sid; eoChica = t.chica; };

  const ap = $derived(aprendizajeDe(ix, eAct));
  const aprendibles = $derived(new Set([...(ap.nivel ?? []).map(x => x[1]), ...(ap.maquinas ?? []), ...(ap.huevo ?? []), ...(ap.tutor ?? [])]));
  const actuales = new Set(ini.movimientos.filter(Boolean).map(n => mapa.movimientos[n]));
  const opcionesMov = $derived([...ix.movimientos.values()].filter(m => idxMov.has(m.id) && (!soloAprendibles || aprendibles.has(m.id) || actuales.has(m.id)))
    .map(m => m.nombre).sort((a, b) => a.localeCompare(b, 'es')));
  const movPorNombre = new Map([...ix.movimientos.values()].map(m => [m.nombre.toLowerCase(), m]));
  const objPorNombre = new Map([...ix.objetos.values()].map(o => [o.nombre.toLowerCase(), o]));
  const opcionesObj = [...ix.objetos.values()].filter(o => idxObj.has(o.id) && idxObj.get(o.id) <= maxObjeto && !(sav?.sinObjetos ?? []).includes(idxObj.get(o.id))).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const naturalezas = mapa.naturalezas.map((id, i) => ({ i, nombre: etiquetaNat(nombreDe(ix.naturalezas, id), i) }));
  const totalEV = $derived(ORDEN.reduce((a, s) => a + (Number(ev[s]) || 0), 0));

  function enviar(evn) {
    evn.preventDefault(); error = '';
    try {
      const out = {};
      if (!eSel) throw new Error(`"${especieTxt}" no es una especie de este juego.`);
      out.especie = eSel; out.variocolor = variocolor;
      out.genero = umbral === 255 ? null : umbral === 254 ? 'hembra' : umbral === 0 ? 'macho' : genero;
      const n = Number(nivel);
      if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error('Nivel: entero entre 1 y 100.');
      out.nivel = n;
      out.naturaleza = Number(nat);
      out.iv = {}; out.ev = {};
      for (const s of ORDEN) {
        const a = Number(iv[s]), b = Number(ev[s]);
        if (!Number.isInteger(a) || a < 0 || a > 31) throw new Error(`IV de ${STAT_NOMBRE[s]}: entero entre 0 y 31.`);
        if (!Number.isInteger(b) || b < 0 || b > 255) throw new Error(`EV de ${STAT_NOMBRE[s]}: entero entre 0 y 255.`);
        out.iv[s] = a; out.ev[s] = b;
      }
      if (totalEV > 510) throw new Error(`Los EV suman ${totalEV}; el máximo del juego es 510.`);
      out.movimientos = []; out.pp = []; out.ppMas = [];
      for (const [i, t] of movs.entries()) {
        if (!t.trim()) continue;
        const m = movPorNombre.get(t.trim().toLowerCase());
        if (!m || !idxMov.has(m.id)) throw new Error(`Movimiento ${i + 1}: "${t}" no existe en este juego.`);
        if (soloAprendibles && !aprendibles.has(m.id) && !(actuales.has(m.id) && eSel.id === e.id)) throw new Error(`${m.nombre} no está en la lista de aprendizaje de ${eSel.nombre} en este hack. Desmarca "Solo aprendibles" si quieres ponerlo igualmente.`);
        if (out.movimientos.includes(idxMov.get(m.id))) throw new Error(`${m.nombre} está repetido.`);
        out.movimientos.push(idxMov.get(m.id));
        const mas = Number(masPP[i]) || 0; out.ppMas.push(mas);
        out.pp.push(Math.floor((m.pp ?? 0) * (5 + mas) / 5));
      }
      if (!out.movimientos.length) throw new Error('Debe tener al menos un movimiento.');
      while (out.movimientos.length < 4) { out.movimientos.push(0); out.pp.push(0); out.ppMas.push(0); }
      if (objTxt.trim()) {
        const o = objPorNombre.get(objTxt.trim().toLowerCase());
        if (!o || !idxObj.has(o.id) || (idxObj.get(o.id) > maxObjeto && idxObj.get(o.id) !== pk.objeto)) throw new Error(`Objeto: "${objTxt}" no existe en este juego.`);
        out.objeto = idxObj.get(o.id);
      } else out.objeto = 0;
      if (ix.reglas.habilidades) {
        const h = habsEsp[habSel] ?? habsEsp[0];
        if (typeof habSel === 'string') { out.habilidad = idxHab.get(habSel.slice(2)); out.habOculta = false; out.bitHab = null; }
        else if (h) {
          out.habilidad = idxHab.get(h.id); out.habOculta = h.oculta;
          const normales = habsEsp.filter(x => !x.oculta);
          out.bitHab = h.oculta || normales.length < 2 ? null : normales.indexOf(h); // v2.10: con una sola, no hay nada que elegir (antes se cambiaba su número sin necesidad)
        }
      }
      out.ball = Number(ball); out.amistad = Number(amistad);
      if (!Number.isInteger(out.amistad) || out.amistad < 0 || out.amistad > 255) throw new Error('Amistad: entero entre 0 y 255.');
      out.pokerus = pokerus === 'no' ? 0 : pokerus === 'si' ? (pk.pokerus & 15 ? pk.pokerus : 0x12) : (pk.pokerus && !(pk.pokerus & 15) ? pk.pokerus : 0x10);
      const tid = Number(eoTid), sid = Number(eoSid), quien = eoNombre.trim();
      if (!quien || quien.length > 7) throw new Error('Entrenador original: nombre de 1 a 7 caracteres.');
      if (![tid, sid].every(x => Number.isInteger(x) && x >= 0 && x <= 65535)) throw new Error('Entrenador original: los números van de 0 a 65535.');
      out.eo = { nombre: quien, tid, sid, chica: eoChica };
      const m = mote.trim();
      if (m.length > 10) throw new Error('El mote admite como máximo 10 caracteres.');
      // Sin mote propio, el nombre sigue a la especie
      const nombreJuego = sav?.nombreEspecie ?? (n => n), tenia = pk.conMote ?? pk.mote !== nombreJuego(e.nombre); // en 3.ª no se guarda si es un mote: se compara con el nombre
      const sinMote = !m || (!tenia && m === pk.mote);
      out.mote = !sinMote ? m : !tenia && eSel.id === e.id ? pk.mote : nombreJuego(eSel.nombre); out.conMote = !sinMote;
      guardar(out);
    } catch (x) { error = x.message; }
  }
</script>

<form class="editor" novalidate onsubmit={enviar}>
  <datalist id="dl-especies">{#each elegibles as x}<option value={x.nombre}></option>{/each}</datalist>
  <div class="fila2">
    <label>Especie <input list="dl-especies" bind:value={especieTxt} /></label>
    {#if umbral !== 255 && umbral !== 0 && umbral !== 254}<label>Género <select bind:value={genero}><option value="macho">Macho</option><option value="hembra">Hembra</option></select></label>{/if}
    <label class="chk"><input type="checkbox" bind:checked={variocolor} /> <span>Variocolor <small class="sub">(shiny, de otro color)</small></span></label>
  </div>
  {#if eSel && eSel.id !== e.id}<p class="nota">Al cambiar de especie se recalculan la experiencia (según su ritmo de crecimiento), el género, la habilidad y las estadísticas. Los movimientos se conservan: revísalos.</p>{/if}
  <datalist id="dl-movs-pk">{#each opcionesMov as o}<option value={o}></option>{/each}</datalist>
  <div class="fila2">
    <label>Mote <input bind:value={mote} maxlength="10" /></label>
    <label>Nivel <input type="number" inputmode="numeric" bind:value={nivel} /></label>
    <label>Naturaleza <select bind:value={nat}>{#each naturalezas as n}<option value={n.i}>{n.nombre}</option>{/each}</select></label>
  </div>
  <div class="fila2">
    {#if ix.reglas.habilidades}
      <label>Habilidad <select bind:value={habSel}><optgroup label={`De ${eAct.nombre}`}>{#each habsEsp as h, i}<option value={i}>{nombreDe(ix.habilidades, h.id)}{h.oculta ? ' (oculta)' : ''}</option>{/each}</optgroup>{#if !soloSuyas}<optgroup label="Otras (las pierde al evolucionar)">{#each otrasHabs as h}<option value={`x:${h.id}`}>{h.nombre}</option>{/each}</optgroup>{/if}</select></label>
    {/if}
    <div class="ob-c"><span>Objeto</span><ElegirObjeto {ix} bind:texto={objTxt} etiqueta="Objeto" vacio="Ninguno" lista={opcionesObj} /></div>
  </div>
  <h3>Movimientos</h3>
  <label class="chk"><input type="checkbox" bind:checked={soloAprendibles} /> Solo aprendibles en este hack</label>
  <div class="fila2">{#each movs as _, i}<label>Movimiento {i + 1} <input list="dl-movs-pk" bind:value={movs[i]} /></label>{/each}</div>
  <details class="mas">
    <summary>Más datos</summary>
    <div class="fila2">
      <label>Poké Ball <select bind:value={ball}>{#each BALLS as b}<option value={b.v}>{b.nombre}</option>{/each}{#if !BALLS.some(b => b.v === ball)}<option value={ball}>{nombreBall(ball, n => ix.objetos.get(mapa.objetos[n])?.nombre)}</option>{/if}</select></label>
      <label>Amistad <input type="number" inputmode="numeric" min="0" max="255" bind:value={amistad} /><small class="exp">De 0 a 255. Con 220 o más, evolucionan los que lo hacen por amistad.</small></label>
      <label>Pokérus <select bind:value={pokerus}><option value="no">No</option><option value="si">Sí, contagia</option><option value="pasado">Lo ha superado</option></select><small class="exp">Con Pokérus, también superado, gana el doble de EV.</small></label>
    </div>
    <h3>Más PP usados</h3>
    <div class="fila2">{#each movs as m, i}{#if m.trim()}<label>{m} <select bind:value={masPP[i]}>{#each [0, 1, 2, 3] as n}<option value={n}>{n}</option>{/each}</select></label>{/if}{/each}</div>
    <h3>Entrenador original</h3>
    <p class="sub">Si no eres tú, el Pokémon gana más experiencia, pero a cierto nivel puede desobedecerte sin las medallas necesarias.</p>
    {#if sav}<button type="button" class="peq" onclick={ponerme}>Ponerme a mí</button>{/if}
    <div class="fila2">
      <label>Nombre <input bind:value={eoNombre} maxlength="7" /></label>
      <label>N.º de ID <input type="number" inputmode="numeric" bind:value={eoTid} /></label>
      <label>N.º secreto <input type="number" inputmode="numeric" bind:value={eoSid} /></label>
      <label class="chk"><input type="checkbox" bind:checked={eoChica} /> Es chica</label>
    </div>
  </details>
  <h3>IV y EV <small class="sub">(EV total: {totalEV} / 510)</small></h3>
  <p class="sub">IV: el talento natural en cada estadística, de 0 a 31 (31 es lo mejor). EV: lo que ha entrenado combatiendo; hasta 255 en cada estadística y 510 en total. Ej.: 252 en Velocidad lo hace bastante más rápido a nivel 100.</p>
  <div class="acciones"><button type="button" onclick={() => ORDEN.forEach(s => (iv[s] = 31))}>IV a 31</button><button type="button" onclick={() => ORDEN.forEach(s => (ev[s] = 0))}>EV a 0</button></div>
  <div class="scroll">
    <table class="movs ivev">
      <thead><tr><th></th>{#each ORDEN as s}<th>{STAT_NOMBRE[s]}</th>{/each}</tr></thead>
      <tbody>
        <tr><td>IV</td>{#each ORDEN as s}<td><input type="number" inputmode="numeric" aria-label={`IV ${STAT_NOMBRE[s]}`} bind:value={iv[s]} /></td>{/each}</tr>
        <tr><td>EV</td>{#each ORDEN as s}<td><input type="number" inputmode="numeric" aria-label={`EV ${STAT_NOMBRE[s]}`} bind:value={ev[s]} /></td>{/each}</tr>
      </tbody>
    </table>
  </div>
  <p class="sub">Al guardar se recalculan la experiencia, las estadísticas y los PP; en el equipo, los PS quedan al máximo.</p>
  {#if error}<p class="error">{error}</p>{/if}
  <div class="acciones"><button type="submit" class="prim">Aplicar cambios</button><button type="button" onclick={cerrar}>Cancelar</button></div>
</form>

<style>
  .mas { margin: 0; padding: 0 12px 14px; }
  .mas > summary { margin: 0 -12px; }
  .mas h3 { margin: 14px 0 6px; }
  .mas .sub { margin: 0 0 8px; }
  .mas .fila2 { margin-top: 8px; }
  .exp { font-weight: 400; }
  .ivev input { min-width: 54px; padding-inline: 6px; text-align: center; }
  .ivev th, .ivev td { padding-inline: 4px; }
</style>
