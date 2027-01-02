<script>
  import { nombreDe, etiquetaNat } from '../lib/ui.js';
  import { umbralGenero, indiceForma } from '../lib/sav/pk5.js';
  import { huecosCaja, tamEquipo } from '../lib/sav/partida.js';
  let { ix, mapa, sav, crear, cerrar } = $props();
  // Especies que el juego puede guardar: con índice interno (datos leídos de ROM) o n.º 1-649 (datos oficiales)
  const elegibles = ix.p.especies.filter(x => (x.indice_juego != null || (x.numero >= 1 && x.numero <= 649)) && (!x.forma_de || indiceForma(x) > 0));
  const porNombre = new Map(elegibles.map(x => [x.nombre.toLowerCase(), x]));
  let especieTxt = $state(''), nivel = $state(5), variocolor = $state(false), genero = $state('macho');
  let nat = $state(Math.floor(Math.random() * 25)), error = $state('');
  const libresEquipo = 6 - tamEquipo(sav.buf);
  const destinos = [
    ...(libresEquipo > 0 ? [{ v: 'equipo', t: `Equipo (${libresEquipo} ${libresEquipo === 1 ? 'hueco' : 'huecos'})` }] : []),
    ...sav.cajas.map((c, b) => ({ v: String(b), t: `${c.nombre} (${huecosCaja(sav.buf, b).length} libres)`, n: huecosCaja(sav.buf, b).length })).filter(x => x.n > 0),
  ];
  let destino = $state(destinos[0]?.v ?? '');
  const eSel = $derived(porNombre.get(especieTxt.trim().toLowerCase()) ?? null);
  const umbral = $derived(eSel ? umbralGenero(eSel.ratio_hembra) : 255);
  const naturalezas = mapa.naturalezas.map((id, i) => ({ i, nombre: etiquetaNat(nombreDe(ix.naturalezas, id), i) }));
  function enviar(ev) {
    ev.preventDefault(); error = '';
    if (!eSel) return (error = `"${especieTxt}" no es una especie de este juego.`);
    const n = Number(nivel);
    if (!Number.isInteger(n) || n < 1 || n > 100) return (error = 'Nivel: entero entre 1 y 100.');
    if (!destino) return (error = 'No hay huecos libres en el equipo ni en las cajas.');
    crear({ especie: eSel, nivel: n, destino, variocolor, naturaleza: Number(nat),
      genero: umbral === 255 ? null : umbral === 254 ? 'hembra' : umbral === 0 ? 'macho' : genero });
  }
</script>
<form class="editor" novalidate onsubmit={enviar}>
  <datalist id="dl-especies-crear">{#each elegibles as x}<option value={x.nombre}></option>{/each}</datalist>
  <div class="fila2">
    <label>Especie <input list="dl-especies-crear" bind:value={especieTxt} placeholder="Escribe una especie" /></label>
    <label>Nivel <input type="number" inputmode="numeric" bind:value={nivel} /></label>
    <label>Destino <select bind:value={destino}>{#each destinos as d}<option value={d.v}>{d.t}</option>{/each}</select></label>
  </div>
  <div class="fila2">
    <label>Naturaleza <select bind:value={nat}>{#each naturalezas as x}<option value={x.i}>{x.nombre}</option>{/each}</select></label>
    {#if umbral !== 255 && umbral !== 0 && umbral !== 254}<label>Género <select bind:value={genero}><option value="macho">Macho</option><option value="hembra">Hembra</option></select></label>{/if}
    <label class="chk"><input type="checkbox" bind:checked={variocolor} /> Variocolor</label>
  </div>
  <p class="sub">Se crea con tus datos de entrenador, en una Poké Ball, con IV aleatorios, sin EV y con los últimos movimientos que aprende por nivel. Después puedes ajustarlo con Editar.</p>
  {#if error}<p class="error">{error}</p>{/if}
  <div class="acciones"><button type="submit" class="prim">Crear</button><button type="button" onclick={cerrar}>Cancelar</button></div>
</form>
