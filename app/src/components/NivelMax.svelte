<script>
  // Herramienta Límite de nivel (v0.51, Cristal): topes por combates importantes y Caramelo Raro infinito.
  import Icono from './Icono.svelte';
  import { calcularHitos } from '../lib/nivelmax.js';
  let { ix, ed, hack } = $props();

  const cfg = $derived(ix.reglas.parches_cristal ?? {});
  const enBase = $derived(hack.base.reglas?.parches_cristal ?? {});
  const r = $derived(calcularHitos(ix.p, cfg));
  let msg = $state(''), error = $state('');

  async function poner(cambio) {
    msg = ''; error = '';
    const nuevo = { limite: false, caramelo: false, topes: {}, ...$state.snapshot(cfg), ...cambio };
    for (const [k, v] of Object.entries(nuevo.topes)) if (!Number.isInteger(v)) delete nuevo.topes[k];
    if (!Number.isInteger(nuevo.final)) delete nuevo.final;
    const vacio = !nuevo.limite && !nuevo.caramelo && !Object.keys(nuevo.topes).length && nuevo.final == null;
    try { await ed.fijarRegla('parches_cristal', vacio ? null : nuevo); } catch (e) { error = e.message; }
  }
  const tope = (id, v) => poner({ topes: { ...(cfg.topes ?? {}), [id]: v === '' || v == null ? undefined : Math.max(1, Math.min(100, Math.round(Number(v)))) } });
  const COND = { 0: 'al jugar ese combate', 1: 'medallas de Johto', 2: 'medallas de Kanto' };
</script>

<p class="sub">Con el límite, tus Pokémon no pueden pasar del nivel del siguiente combate importante: en los combates dejan de ganar experiencia útil, el Caramelo Raro no hace efecto y la Guardería tampoco los sube más. Al superar ese combate, el límite pasa al siguiente.</p>

<div class="opciones">
  <label class="op"><input type="checkbox" checked={!!cfg.limite} disabled={!!enBase.limite} onchange={e => poner({ limite: e.currentTarget.checked })} />
    <span><b>Límite de nivel</b><small>{enBase.limite ? 'La ROM base ya lo lleva: solo se pueden cambiar los topes.' : 'Topes por gimnasios, rival, Team Rocket y Alto Mando.'}</small></span></label>
  <label class="op"><input type="checkbox" checked={!!cfg.caramelo} disabled={!!enBase.caramelo} onchange={e => poner({ caramelo: e.currentTarget.checked })} />
    <span><b>Caramelo Raro infinito</b><small>No se gasta al usarlo. Con el límite activado solo sube hasta el tope.</small></span></label>
</div>
{#if cfg.caramelo && !cfg.limite}<p class="aviso-c"><Icono n="aviso" tam={16} grosor={2.2} />Sin el límite, el Caramelo Raro infinito permite subir a nivel 100 desde el principio.</p>{/if}

{#if cfg.limite}
  <h3>Topes</h3>
  <p class="nota">Por defecto, cada tope es el nivel más alto del equipo de ese combate (se actualiza si cambias su equipo o la dificultad) y nunca baja respecto al anterior. Escribe un número para fijarlo a mano; bórralo para volver al automático. Si te saltas un combate y ganas uno posterior, cuenta el más avanzado.</p>
  <ol class="hitos">
    {#each r.hitos as h, k (h.id)}
      <li>
        <span class="n">{k + 1}</span>
        <div class="t"><b>{h.nombre}</b><small>{h.quien}{h.tipo !== 0 ? '' : ''}</small></div>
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
