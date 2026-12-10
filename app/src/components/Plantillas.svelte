<script>
  import { confirmar, avisar } from '../lib/dialogo.svelte.js';
  // Plantillas (v0.49): varios ajustes de una vez, en un solo paso (se deshace de una vez y deja copia antes).
  import Icono from './Icono.svelte';
  import { quitarRevivir, ballsPrimeraTienda, REVIVIR } from '../lib/objetosAzar.js';
  import { MAX_TIENDA } from '../lib/rom/objetos2.js';
  import { sinIntercambio } from '../lib/evoluciones.js';
  let { ix, ed } = $props();

  const hayObjetos = $derived((ix.p.objetos_mapa ?? []).length > 0);
  const hayTiendas = $derived((ix.p.tiendas ?? []).length > 0);
  const nIntercambio = $derived(ix.p.especies.reduce((n, e) => n + (e.evoluciones ?? []).filter(v => v.metodo === 'intercambio').length, 0));

  let pasos = $state({ revivir: true, balls: true, evo: true });
  let ocupado = $state(false), msg = $state(''), error = $state('');

  async function aplicar() {
    msg = ''; error = ''; ocupado = true;
    try {
      const cambios = {}, hecho = [];
      let suelo = structuredClone($state.snapshot(ix.p.objetos_mapa ?? [])), tiendas = structuredClone($state.snapshot(ix.p.tiendas ?? []));
      if (pasos.revivir && (hayObjetos || hayTiendas)) {
        const nSuelo = suelo.filter(x => REVIVIR.has(x.objeto)).length, nTiendas = tiendas.filter(t => t.objetos.some(i => REVIVIR.has(i))).length;
        const r = quitarRevivir(ix.p, suelo, tiendas);
        suelo = r.suelo; tiendas = r.tiendas;
        cambios.objetos_mapa = suelo; cambios.tiendas = tiendas;
        hecho.push(`sin Revivir (${nSuelo} en el suelo, ${nTiendas} ${nTiendas === 1 ? 'tienda' : 'tiendas'})`);
      }
      if (pasos.balls && hayTiendas) { tiendas = ballsPrimeraTienda(tiendas, MAX_TIENDA); cambios.tiendas = tiendas; hecho.push('Poké Balls desde la primera tienda'); }
      if (pasos.evo && nIntercambio) { const l = sinIntercambio($state.snapshot(ix.p)); cambios.especies = l; hecho.push(`${nIntercambio} evoluciones por intercambio a nivel o piedra`); }
      if (!hecho.length) { error = 'Marca al menos un ajuste.'; ocupado = false; return; }
      await ed.copia('Antes de la plantilla Nuzlocke');
      await ed.guardarMuchos(cambios);
      avisar('Plantilla aplicada', { deshacer: () => ed.deshacer() });
      msg = `Aplicado: ${hecho.join('; ')}. Se deshace de una vez con Deshacer.`;
    } catch (e) { error = e.message; }
    ocupado = false;
  }
</script>

<p class="sub">Aplica varios ajustes de una vez. Antes se guarda una copia de seguridad y todo se deshace con un solo «Deshacer».</p>

<div class="plantilla">
  <header><span class="p-ico"><Icono n="nuzlocke" tam={22} /></span><div><h3>Nuzlocke</h3><small>Lo básico para jugar un Nuzlocke sin trampas involuntarias</small></div></header>
  <ul>
    {#if hayObjetos || hayTiendas}
      <li><label class="chk"><input type="checkbox" bind:checked={pasos.revivir} /><span><b>Sin Revivir ni Revivir Máximo</b><small>Los del suelo se cambian por objetos de valor parecido y se quitan de las tiendas.</small></span></label></li>
    {/if}
    {#if hayTiendas}
      <li><label class="chk"><input type="checkbox" bind:checked={pasos.balls} /><span><b>Poké Balls desde la primera tienda</b><small>Para poder capturar desde la primera ruta.</small></span></label></li>
    {/if}
    {#if nIntercambio}
      <li><label class="chk"><input type="checkbox" bind:checked={pasos.evo} /><span><b>Evoluciones por intercambio a nivel o piedra</b><small>{nIntercambio} evoluciones, con los valores propuestos de la herramienta Evoluciones.</small></span></label></li>
    {/if}
  </ul>
  <div class="acciones"><button class="prim" disabled={ocupado} onclick={aplicar}>Aplicar plantilla Nuzlocke</button></div>
  <p class="nota">Si además quieres combates más duros, usa después la herramienta Dificultad.</p>
</div>
{#if msg}<p class="ok">{msg}</p>{/if}
{#if error}<p class="error">{error}</p>{/if}

<style>
  .plantilla { background: var(--card); border: 1px solid var(--line); border-radius: var(--r); padding: 14px; box-shadow: var(--sombra); }
  header { display: flex; gap: 12px; align-items: center; margin-bottom: 8px; }
  .p-ico { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 12px; background: var(--warn-suave); color: var(--warn); flex: none; }
  h3 { margin: 0; font: 700 17px var(--display); color: var(--ink); }
  header small { color: var(--sub); font-size: 13.5px; }
  ul { list-style: none; margin: 0 0 8px; padding: 0; display: grid; gap: 6px; }
  .chk { display: flex; gap: 12px; align-items: flex-start; padding: 10px; border-radius: 12px; background: var(--card2); border: 1px solid var(--line); cursor: pointer; }
  .chk input { width: 20px; height: 20px; margin-top: 2px; accent-color: var(--red); flex: none; }
  .chk span { display: grid; gap: 2px; }
  .chk small { color: var(--sub); font-size: 13px; line-height: 1.4; }
  .ok { color: var(--good); font-weight: 600; font-size: 14px; }
</style>
