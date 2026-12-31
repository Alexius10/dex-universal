<script>
  import { esGen2 } from '../lib/rom/familia2.js';
  import { untrack } from 'svelte';
  import { especiesJuego } from '../lib/ui.js';
  import ElegirPokemon from './ElegirPokemon.svelte';
  import Paso from './Paso.svelte';
  import ElegirObjeto from './ElegirObjeto.svelte'; // v1.48
  import { autoguardar, mezclarCampos } from '../lib/autoguardar.svelte.js';
  // Pokémon iniciales y regalos (Cristal; Rojo Fuego desde v0.99). Al cambiar un inicial se puede ajustar también al rival, que lleva
  // el inicial que tiene ventaja sobre el tuyo: sus Pokémon de la línea antigua pasan a la línea nueva, con la
  // evolución que corresponda a su nivel.
  import { mejoresMovimientos, movsDe } from '../lib/dificultad.js';
  let { ix, ed, hack, titulo = true } = $props();

  const uid = Math.random().toString(36).slice(2);
  const regalos = $derived(ix.p.regalos ?? []);
  const base = $derived(new Map((hack.base.regalos ?? []).map(x => [x.id, x])));
  const nomEsp = $derived(new Map(ix.p.especies.map(e => [e.id, e.nombre])));
  const idEsp = $derived(new Map(especiesJuego(ix).filter(e => !e.forma_de).map(e => [e.nombre.toLowerCase(), e.id])));
  const nomObj = $derived(new Map((ix.p.objetos ?? []).map(o => [o.id, o.nombre])));
  const idObj = $derived(new Map((ix.p.objetos ?? []).map(o => [o.nombre.toLowerCase(), o.id])));
  let rival = $state(true), errores = $state({}), notas = $state({});

  // Línea evolutiva (la especie y todo lo que sale de ella)
  function linea(id) {
    const out = new Set([id]);
    let cola = [id];
    while (cola.length) { const e = ix.especies.get(cola.pop()); for (const v of e?.evoluciones ?? []) if (!out.has(v.a)) { out.add(v.a); cola.push(v.a); } }
    return out;
  }
  // La evolución por nivel que le corresponde a ese nivel
  function evolucionada(id, nivel) {
    for (let k = 0; k < 3; k++) {
      const v = (ix.especies.get(id)?.evoluciones ?? []).find(x => x.metodo === 'subir_nivel' && x.condiciones?.nivel_minimo && Object.keys(x.condiciones).length === 1 && x.condiciones.nivel_minimo <= nivel);
      if (!v) break;
      id = v.a;
    }
    return id;
  }

  async function guardar(x, f) {
    const esp = idEsp.get(f.esp.trim().toLowerCase());
    if (!esp) return `${x.nombre}: «${f.esp}» no existe en este juego.`;
    // v0.81: en Cristal, un Unown de regalo cuelga el juego al enseñarlo (su letra depende de datos que aún no existen)
    if (esp === 'unown' && esGen2(ix.p.manifiesto?.juego_base) && esp !== x.especie) return `${x.nombre}: Unown no puede ser inicial ni regalo en este juego; el juego se cuelga al enseñarlo.`;
    const nivel = x.sin_nivel ? x.nivel : Number(f.nivel);
    if (!Number.isInteger(nivel) || nivel < 1 || nivel > 100) return `${x.nombre}: el nivel debe estar entre 1 y 100.`;
    // v1.75: en HeartGold y SoulSilver el juego distingue por la especie los Pokémon de Oak y los premios de cada Casino
    if (/^(kanto|trigal|azulona)$/.test(x.nivel_comun ?? '') && esp !== x.especie) { const y = regalos.find(z => z.id !== x.id && z.nivel_comun === x.nivel_comun && z.especie === esp); if (y) return `${x.nombre}: ya lo da «${y.nombre}» y ahí no puede haber dos iguales.`; }
    let objeto = null;
    if (!x.huevo && !x.sin_objeto && f.obj.trim()) { objeto = idObj.get(f.obj.trim().toLowerCase()); if (!objeto) return `${x.nombre}: el objeto «${f.obj}» no existe.`; }
    if (esp === x.especie && nivel === x.nivel && (x.huevo || x.sin_objeto || objeto === (x.objeto ?? null))) return false;
    const nuevo = { ...$state.snapshot(x), especie: esp, nivel, ...(x.huevo ? {} : { objeto }) };
    {
      // v0.99: en Rojo Fuego los tres iniciales comparten nivel (y Hitmonlee y Hitmonchan también)
      const grupo = x.nivel_comun && nivel !== x.nivel ? regalos.filter(y => y.id !== x.id && y.nivel_comun === x.nivel_comun).map(y => ({ ...$state.snapshot(y), nivel })) : [];
      if (grupo.length) await ed.guardarVarios('regalos', [nuevo, ...grupo]); else await ed.guardar('regalos', nuevo);
      let n = 0;
      if (x.inicial && rival && esp !== x.especie) {
        const vieja = linea(x.especie), movs = movsDe(ix.p);
        const cambiados = [];
        for (const t of ix.p.entrenadores ?? []) {
          if (!(/^Rival\b/.test(t.nombre) || /^(Rival|Campeón)$/.test(t.clase ?? '') || t.jefe?.rival || t.aliado) || !t.equipo?.some(m => vieja.has(m.especie))) continue;
          const c = $state.snapshot(t);
          for (const m of c.equipo) if (vieja.has(m.especie)) {
            m.especie = evolucionada(esp, m.nivel);
            if (c.con_movimientos) m.movimientos = mejoresMovimientos(ix.especies.get(m.especie), m.nivel, movs);
          }
          cambiados.push(c);
        }
        if (cambiados.length) await ed.guardarVarios('entrenadores', cambiados);
        n = cambiados.length;
      }
      notas[x.id] = `${grupo.length ? `El nivel es común: también ${grupo.map(y => y.nombre.replace(/^Inicial: /, '')).join(' y ')}.` : ''}${n ? ` También se han cambiado ${n} equipos ${['pt', 'dp'].includes(ix.p.manifiesto?.juego_base) ? 'del rival, León y Maya' : ix.p.manifiesto?.juego_base === 'bw' ? 'de Bel y Cheren' : 'del rival'}.` : ''}`.trim();
    }
  }
  // Campos editables de cada fila
  const inicial = x => ({ esp: nomEsp.get(x.especie) ?? x.especie, nivel: x.nivel, obj: x.objeto ? nomObj.get(x.objeto) ?? x.objeto : '' });
  let campos = $state({});
  // Se rellenan de nuevo cuando el dato cambia por otra vía (aleatorio, restaurar…)
  const visto = {}, puestos = {};
  $effect(() => { for (const x of regalos) { const k = JSON.stringify(x); if (visto[x.id] !== k) { visto[x.id] = k; const n = inicial(x); campos[x.id] = mezclarCampos(untrack(() => campos[x.id]), puestos[x.id], n); puestos[x.id] = n; } } });
  // v1.47: se guardan solas las filas que han cambiado
  const auto = autoguardar({
    firma: () => JSON.stringify(campos), deshacer: () => ed.deshacer(),
    guardar: async () => {
      let algo = false, mal = '';
      for (const x of $state.snapshot(regalos)) {
        const f = campos[x.id]; if (!f) continue;
        if (JSON.stringify(f) === JSON.stringify(inicial(x))) { errores[x.id] = ''; continue; }
        auto.fila(x.id);
        const r = await guardar(x, $state.snapshot(f));
        errores[x.id] = typeof r === 'string' ? r : '';
        if (errores[x.id]) mal ||= errores[x.id]; else if (r !== false) algo = true;
      }
      return mal || (algo ? undefined : false);
    },
  });
</script>

{#if titulo}<h2>Iniciales y regalos</h2>{/if}
<datalist id="espr-{uid}">{#each especiesJuego(ix).filter(e => !e.forma_de) as e}<option value={e.nombre}></option>{/each}</datalist>
<label class="chk"><input type="checkbox" bind:checked={rival} /> Al cambiar un inicial, cambiar también al rival{['pt', 'dp'].includes(ix.p.manifiesto?.juego_base) ? ' y a León y Maya' : ix.p.manifiesto?.juego_base === 'bw' ? ' (Bel y Cheren)' : ''}</label>
<ul class="reg" use:auto.nodo>
  {#each regalos as x (x.id)}
    {@const b = base.get(x.id)}
    {@const f = campos[x.id]}
    {#if f}
      <li>
        <b>{x.nombre}</b>{#if b && (b.especie !== x.especie || b.nivel !== x.nivel || b.objeto !== x.objeto)} <small class="cambiado">antes {nomEsp.get(b.especie)} nv. {b.nivel}</small>{/if}
        <div class="fila">
          <div class="esp"><ElegirPokemon {ix} bind:texto={f.esp} etiqueta="Pokémon de {x.nombre}" lista={especiesJuego(ix).filter(e => !e.forma_de)} /></div>
          {#if !x.sin_nivel}<span class="nv"><span class="et">Nivel</span><Paso bind:valor={f.nivel} etiqueta="Nivel de {x.nombre}" /></span>{/if}
          {#if !x.huevo && !x.sin_objeto}<div class="ob-c"><ElegirObjeto {ix} bind:texto={f.obj} etiqueta="Objeto de {x.nombre}" /></div>{/if}
        </div>
        {#if errores[x.id]}<p class="error" role="alert">{errores[x.id]}</p>{:else if notas[x.id]}<small class="ok">{notas[x.id]}</small>{/if}
      </li>
    {/if}
  {/each}
</ul>
{#if ix.p.manifiesto?.juego_base === 'frlg'}
<p class="nota">Los tres iniciales comparten nivel en el juego, igual que Hitmonlee y Hitmonchan: al cambiar uno cambian todos.</p><details class="mas-info"><summary>Más información</summary><p>Los textos de la elección del inicial y del Dojo Karate se reescriben con el nombre nuevo. El resto (el vendedor de Magikarp, los empleados de Silph, el Prof. Oak más adelante…) sigue nombrando al Pokémon original. Los Pokémon del Casino de Azulona y los combates fijos (Snorlax, legendarios…) aún no se cambian aquí.</p></details>
{:else if ['e', 'rs'].includes(ix.p.manifiesto?.juego_base)}
<p class="nota">Los tres iniciales comparten nivel en el juego y no pueden llevar objeto: al cambiar el nivel de uno cambian todos. Algunos textos del juego pueden seguir nombrando al Pokémon original.</p>
{:else if ix.p.manifiesto?.juego_base === 'hgss'}
<p class="nota">Comparten nivel los tres iniciales, los tres de Oak, los tres de Máximo, los premios de cada Casino y los siete fósiles: al cambiar uno cambian todos.</p><details class="mas-info"><summary>Más información</summary><p>Los textos de la entrega nombran al Pokémon nuevo; las conversaciones de otros personajes pueden seguir nombrando al original. El Pokémon del Huevo de Togepi nace con Paranormal y el Prof. Elm lo reconoce y te da la Piedraeterna. El de la Guarida Dragón lleva Velocidad Extrema si aciertas las preguntas. En los Casinos no cambia el precio. El Shuckle y el Spearow prestados y los Pokémon de las Ruinas Sinjoh aún no se cambian aquí.</p></details>
{:else if ix.p.manifiesto?.juego_base === 'bw'}
<p class="nota">Los tres iniciales comparten nivel, igual que los nueve fósiles. La pantalla de elección enseña y nombra al Pokémon nuevo, con su tipo.</p><details class="mas-info"><summary>Más información</summary><p>El dibujo grande de la elección se hace con el sprite del Pokémon nuevo, tomado de tu ROM, así que es más sencillo que los tres originales. El líder de Ciudad Gres habla del tipo que se le da mal a tu inicial, y la chica de la Solar de los Sueños, del que ganará tu nuevo Pokémon: las dos frases cambian. La niña de Ciudad Porcelana seguirá contando el cuento de Zorua, aunque te dé otro Pokémon.</p></details>
{:else if ix.p.manifiesto?.juego_base === 'b2w2'}
<p class="nota">Los tres iniciales comparten nivel, igual que los nueve fósiles. La pantalla de elección enseña y nombra al Pokémon nuevo, con su tipo.</p><details class="mas-info"><summary>Más información</summary><p>El dibujo grande de la elección se hace con el sprite del Pokémon nuevo, tomado de tu ROM, así que es más sencillo que los tres originales. También cambian los personajes que te preguntan por tu inicial, y el concurso de Pueblo Terracota pregunta por la altura y el peso del nuevo. El de la Ruta 6 y el de Ciudad Porcelana llevan su habilidad oculta, si la tienen. El Zorua sigue siendo un Pokémon de N aunque sea otro, y el del nieto de Mirto siempre es variocolor.</p></details>
{:else if ['pt', 'dp'].includes(ix.p.manifiesto?.juego_base)}
<p class="nota">Los tres iniciales comparten nivel, igual que los siete fósiles. La pantalla de elección y {ix.p.manifiesto.juego_base === 'pt' ? 'las casas de Eevee y Porygon nombran' : 'la casa de Eevee nombran'} al Pokémon nuevo.</p>
{:else}
<p class="nota">Los textos del juego no cambian: el Prof. Elm, por ejemplo, seguirá diciendo el nombre del inicial original.</p><details class="mas-info"><summary>Más información</summary><p>Si cambias el Huevo, el Prof. Elm no reconocerá al Pokémon que nace y no te dará la Piedraeterna. El Shuckle de Ciudad Orquídea, el Huevo Raro y el Spearow de Kenya los da el código del juego o dependen de la especie, así que no se cambian aquí.</p></details>
{/if}

<style>
  .reg { list-style: none; padding: 0; margin: 8px 0; display: grid; gap: 8px; }
  .reg li { padding: 8px 0; border-bottom: 1px solid var(--line); display: grid; gap: 6px; }
  .fila { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .nv { display: inline-flex; align-items: center; gap: 8px; }
  .et { font-size: 13px; color: var(--sub); }
  label { display: grid; gap: 3px; font-size: 13px; color: var(--sub); }
  .chk { display: flex; gap: 6px; align-items: center; font-size: 14px; min-height: 38px; }
  .esp { flex: 1 1 220px; min-width: 0; }
  .ob-c { flex: 1 1 180px; min-width: 0; }
  input { padding: 7px; border: 1px solid var(--borde-ctl); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card2); min-height: 40px; min-width: 0; }
  .ok { font-size: 14px; color: var(--sub); }
  .cambiado { color: var(--warn); }
</style>
