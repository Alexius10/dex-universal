<script>
  // Herramienta Mejoras del juego (Cristal): límite de nivel y Caramelo Raro infinito (v0.51), Repelente infinito (v0.52).
  import Icono from './Icono.svelte';
  import { calcularHitos } from '../lib/nivelmax.js';
  let { ix, ed, hack } = $props();

  const cfg = $derived(ix.reglas.parches_cristal ?? {});
  const enBase = $derived(hack.base.reglas?.parches_cristal ?? {});
  const r = $derived(calcularHitos(ix.p, cfg));
  let msg = $state(''), error = $state('');

  async function poner(cambio, datos = {}, restaurar = []) {
    msg = ''; error = '';
    const nuevo = { limite: false, caramelo: false, topes: {}, ...(ed.regla('parches_cristal') ?? {}), ...cambio };
    for (const [k, v] of Object.entries(nuevo.topes)) if (!Number.isInteger(v)) delete nuevo.topes[k];
    if (!Number.isInteger(nuevo.final)) delete nuevo.final;
    if (!nuevo.repelente) delete nuevo.repelente;
    if (!nuevo.correr) delete nuevo.correr;
    if (!nuevo.mt) delete nuevo.mt;
    const vacio = !nuevo.limite && !nuevo.caramelo && !nuevo.repelente && !nuevo.correr && !nuevo.mt && !Object.keys(nuevo.topes).length && nuevo.final == null;
    try { await ed.reglaYDatos('parches_cristal', vacio ? null : nuevo, datos, restaurar); return true; } catch (e) { error = e.message; return false; }
  }

  // Repelente infinito (v0.52): el Repelente pasa a objeto clave. Se coloca en lugar de la Poción del suelo de la Ruta 29;
  // los Repelentes de las tiendas se quitan y los del suelo pasan a Superrepelente (como objeto clave, comprarlo o
  // recogerlo varias veces no tiene sentido).
  const OBJ = $derived(ix.p.indices_juego?.objetos ?? {});
  const esRuta29 = o => /^Ruta 29\b/.test(o.lugar ?? '') && !o.oculto;
  async function repelente(activar) {
    const rep = OBJ[0x14], sup = OBJ[0x2a], poc = OBJ[0x12];
    if (!rep || !sup || !poc) { error = 'No se reconocen los objetos de este juego.'; return; }
    const suelo = ix.p.objetos_mapa ?? [], tiendas = ix.p.tiendas ?? [];
    if (activar) {
      const sitio = suelo.find(o => esRuta29(o) && o.objeto === poc && ed.original('objetos_mapa', o.id)?.objeto === poc);
      const obj = [], tie = [];
      if (sitio) obj.push({ ...$state.snapshot(sitio), objeto: rep });
      for (const o of suelo) if (o.objeto === rep && o !== sitio) obj.push({ ...$state.snapshot(o), objeto: sup });
      for (const t of tiendas) if (t.objetos.includes(rep)) tie.push({ ...$state.snapshot(t), objetos: t.objetos.filter(x => x !== rep) });
      if (await poner({ repelente: true }, { objetos_mapa: obj, tiendas: tie })) {
        const partes = [sitio ? `está en ${sitio.lugar} (en lugar de la Poción)` : 'no he encontrado la Poción del suelo de la Ruta 29: colócalo tú en Objetos'];
        if (obj.length - (sitio ? 1 : 0)) { const n = obj.length - (sitio ? 1 : 0); partes.push(n === 1 ? 'el otro Repelente del suelo pasa a Superrepelente' : `${n} Repelentes del suelo pasan a Superrepelente`); }
        if (tie.length) partes.push(`se quita de ${tie.length === 1 ? 'una tienda' : `${tie.length} tiendas`}`);
        msg = `Repelente infinito: ${partes.join('; ')}.`;
      }
    } else {
      const volver = [];
      for (const o of suelo) {
        const or = ed.original('objetos_mapa', o.id);
        if (or && ((o.objeto === rep && or.objeto === poc && esRuta29(o)) || (o.objeto === sup && or.objeto === rep))) volver.push(['objetos_mapa', o.id]);
      }
      for (const t of tiendas) {
        const or = ed.original('tiendas', t.id);
        if (or?.objetos.includes(rep) && JSON.stringify(or.objetos.filter(x => x !== rep)) === JSON.stringify(t.objetos)) volver.push(['tiendas', t.id]);
      }
      if (await poner({ repelente: false }, {}, volver)) msg = volver.length ? 'Repelente infinito quitado; los objetos y tiendas vuelven a como estaban.' : 'Repelente infinito quitado.';
    }
  }
  const tope = (id, v) => poner({ topes: { ...(ed.regla('parches_cristal')?.topes ?? {}), [id]: v === '' || v == null ? undefined : Math.max(1, Math.min(100, Math.round(Number(v)))) } });
  const COND = { 0: 'al jugar ese combate', 1: 'medallas de Johto', 2: 'medallas de Kanto' };
</script>

<p class="sub">Cambios en cómo funciona el juego. Cada uno se activa por separado.</p>

<div class="opciones">
  <label class="op"><input type="checkbox" checked={!!cfg.limite} disabled={!!enBase.limite} onchange={e => poner({ limite: e.currentTarget.checked })} />
    <span><b>Límite de nivel</b><small>{enBase.limite ? 'La ROM base ya lo lleva: solo se pueden cambiar los topes.' : 'Topes por gimnasios, rival, Team Rocket y Alto Mando.'}</small></span></label>
  <label class="op"><input type="checkbox" checked={!!cfg.caramelo} disabled={!!enBase.caramelo} onchange={e => poner({ caramelo: e.currentTarget.checked })} />
    <span><b>Caramelo Raro infinito</b><small>No se gasta al usarlo. Con el límite activado solo sube hasta el tope.</small></span></label>
  <label class="op"><input type="checkbox" checked={!!cfg.repelente} disabled={!!enBase.repelente} onchange={e => repelente(e.currentTarget.checked)} />
    <span><b>Repelente infinito</b><small>{enBase.repelente ? 'La ROM base ya lo lleva.' : 'El Repelente pasa a objeto clave: se usa una vez para activarlo y otra para quitarlo (se puede registrar en SELECT). Dejan de salir los salvajes de menos nivel que tu primer Pokémon, salvo Raikou y Entei.'}</small></span></label>
  <label class="op"><input type="checkbox" checked={!!cfg.correr} disabled={!!enBase.correr} onchange={e => poner({ correr: e.currentTarget.checked })} />
    <span><b>Correr con B</b><small>{enBase.correr ? 'La ROM base ya lo lleva.' : 'Manteniendo B pulsado se anda a la velocidad de la bici. No cambia la bici, el surf ni el hielo.'}</small></span></label>
  <label class="op"><input type="checkbox" checked={!!cfg.mt} disabled={!!enBase.mt} onchange={e => poner({ mt: e.currentTarget.checked })} />
    <span><b>MT reutilizables</b><small>{enBase.mt ? 'La ROM base ya lo lleva.' : 'Enseñar una MT ya no la gasta: con una sola puedes enseñarla a todos los Pokémon compatibles.'}</small></span></label>
</div>
{#if cfg.caramelo && !cfg.limite}<p class="aviso-c"><Icono n="aviso" tam={16} grosor={2.2} />Sin el límite, el Caramelo Raro infinito permite subir a nivel 100 desde el principio.</p>{/if}

{#if cfg.limite}
  <h3>Topes del límite de nivel</h3>
  <p class="nota">Con el límite, tus Pokémon no pueden pasar del nivel del siguiente combate importante: en los combates dejan de ganar experiencia útil, el Caramelo Raro no hace efecto y la Guardería tampoco los sube más. Al superar ese combate, el límite pasa al siguiente.</p>
  <p class="nota">Por defecto, cada tope es el nivel más alto del equipo de ese combate (se actualiza si cambias su equipo o la dificultad) y nunca baja respecto al anterior. Escribe un número para fijarlo a mano; bórralo para volver al automático. Si te saltas un combate y ganas uno posterior, cuenta el más avanzado.</p>
  <ol class="hitos">
    {#each r.hitos as h, k (h.id)}
      <li>
        <span class="n">{k + 1}</span>
        <div class="t"><b>{h.nombre}</b><small>{h.quien}</small>{#if h.baja}<small class="baja">Más bajo que el tope anterior: al llegar aquí el límite bajaría.</small>{/if}</div>
        <label class="v" class:manual={h.manual}>
          <span class="sr">Tope de {h.nombre}</span>
          <input type="number" min="1" max="100" inputmode="numeric" value={h.manual ? h.tope : ''} placeholder={String(h.auto)} aria-label="Tope: {h.nombre}" onchange={e => tope(h.id, e.currentTarget.value)} />
        </label>
      </li>
    {/each}
    <li class="final">
      <span class="n"><Icono n="hecho" tam={14} grosor={2.6} /></span>
      <div class="t"><b>Después de todo</b><small>Hasta el combate final ({r.final.quien || 'Rojo'})</small></div>
      <label class="v" class:manual={r.final.manual}><input type="number" min="1" max="100" inputmode="numeric" value={r.final.manual ? r.final.tope : ''} placeholder={String(r.final.auto)} aria-label="Tope final" onchange={e => poner({ final: e.currentTarget.value === '' ? undefined : Math.max(1, Math.min(100, Math.round(Number(e.currentTarget.value)))) })} /></label>
    </li>
  </ol>
  <p class="nota">Antes del primer hito el tope es el de la 1.ª medalla. Los números en gris son automáticos.</p>
{/if}
{#if msg}<p class="ok">{msg}</p>{/if}
{#if error}<p class="error">{error}</p>{/if}

<style>
  .t small.baja { color: var(--warn); font-weight: 600; }
  .opciones { display: grid; gap: 8px; margin: 8px 0; }
  .op { display: flex; gap: 12px; align-items: flex-start; padding: 12px; border-radius: 14px; background: var(--card); border: 1px solid var(--line); cursor: pointer; }
  .op input { width: 20px; height: 20px; margin-top: 2px; accent-color: var(--red); flex: none; }
  .op span { display: grid; gap: 2px; }
  .op small { color: var(--sub); font-size: 13px; line-height: 1.4; }
  .aviso-c { display: flex; gap: 6px; align-items: center; color: var(--warn); font-size: 14px; }
  h3 { font: 700 16px var(--display); margin: 16px 0 4px; color: var(--ink); }
  .hitos { list-style: none; margin: 8px 0; padding: 0; display: grid; gap: 4px; }
  .hitos li { display: flex; align-items: center; gap: 10px; background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 6px 8px 6px 10px; }
  .n { width: 26px; height: 26px; flex: none; border-radius: 50%; display: grid; place-items: center; background: var(--hundido); color: var(--sub); font: 700 12.5px var(--texto); }
  .final .n { background: var(--red); color: var(--sobre-acento); }
  .t { flex: 1; min-width: 0; display: grid; }
  .t b { font-size: 14.5px; }
  .t small { color: var(--sub); font-size: 12.5px; }
  .v input { width: 70px; text-align: center; font-weight: 700; padding: 8px 6px; }
  .v input::placeholder { color: var(--sub); font-weight: 600; }
  .v.manual input { border-color: var(--ambar); background: var(--warn-suave); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
