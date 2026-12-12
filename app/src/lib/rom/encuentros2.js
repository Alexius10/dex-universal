// Otras formas de conseguir Pokémon en Cristal (v0.85, solo lectura): combates fijos, errantes, Casino, Concurso de Bichos,
// intercambios con personajes y eventos. Sirven para la Pokédex del hack (antes salían como «sin datos»).
// Datos del juego (pret/pokecrystal, comprobado en la ROM española):
// - loadwildmon = 0x5D especie nivel; a veces loadvar VAR_BATTLETYPE (0x1E 0x03 tipo) antes de startbattle (0x5F).
// - givepoke = 0x2D especie nivel objeto 0 (premios del Casino).
// - InitRoamMons: ld a,RAIKOU / ld [wRoamMon1Species],a / ld a,ENTEI / ld [wRoamMon2Species],a / ld a,40 …
// - ContestMons: (porcentaje, especie, nivel mín., nivel máx.) hasta 0xFF.
// - NPCTrades: 32 bytes por intercambio: diálogo, pide, da, mote[11], DV[2], objeto, ID[2], entrenador[11], sexo, relleno.
// Las firmas llevan la especie original: en un hack que ya cambió esos Pokémon con otra herramienta no se encuentran
// (todavía no se editan desde Fragua).

const FIJOS = [
  { id: 'cr-fijo-sudowoodo', lugar: 'Ruta 36', firma: [0x5d, 185, 20, 0x5f] },
  { id: 'cr-fijo-lapras', lugar: 'Cueva Unión (los viernes)', firma: [0x5d, 131, 20, 0x5f] },
  { id: 'cr-fijo-gyarados', lugar: 'Lago de la Furia (Gyarados rojo)', firma: [0x5d, 130, 30, 0x1e, 0x03, 0x07, 0x5f] },
  { id: 'cr-fijo-trampa-voltorb', lugar: 'Base del Team Rocket en Pueblo Caoba (falso objeto)', firma: [0x1e, 0x03, 0x09, 0x5d, 100, 23, 0x5f], desp: 3 },
  { id: 'cr-fijo-trampa-geodude', lugar: 'Base del Team Rocket en Pueblo Caoba (falso objeto)', firma: [0x1e, 0x03, 0x09, 0x5d, 74, 21, 0x5f], desp: 3 },
  { id: 'cr-fijo-trampa-koffing', lugar: 'Base del Team Rocket en Pueblo Caoba (falso objeto)', firma: [0x1e, 0x03, 0x09, 0x5d, 109, 21, 0x5f], desp: 3 },
  { id: 'cr-fijo-electrode', lugar: 'Base del Team Rocket en Pueblo Caoba (generador, 3)', firma: [0x84, 101, 0x00, 0x5d, 101, 23, 0x5f], desp: 3, veces: 3 },
  { id: 'cr-fijo-suicune', lugar: 'Torre Hojalata (Ciudad Iris)', firma: [0x5d, 245, 40, 0x1e, 0x03, 0x0c, 0x5f] },
  { id: 'cr-fijo-hooh', lugar: 'Torre Hojalata, en lo alto (con el Ala Arcoíris)', firma: [0x5d, 250, 60, 0x5f] },
  { id: 'cr-fijo-lugia', lugar: 'Islas Remolino (con el Ala Plateada)', firma: [0x5d, 249, 60, 0x5f] },
  { id: 'cr-fijo-snorlax', lugar: 'junto a la Cueva Diglett (Kanto, con la radio)', firma: [0x5d, 143, 50, 0x5f] },
  // Celebi: el santuario del Encinar necesita la GS Ball, que en este cartucho no se puede conseguir
  { id: 'cr-evento-celebi', lugar: 'Santuario del Encinar (necesita la GS Ball: evento no disponible)', firma: [0x5d, 251, 30, 0x5f], tipo: 'evento' },
];
const CASINO = [
  { id: 'cr-casino-abra', lugar: 'Casino de Ciudad Trigal', firma: [0x2d, 63, 5, 0, 0] },
  { id: 'cr-casino-cubone', lugar: 'Casino de Ciudad Trigal', firma: [0x2d, 104, 15, 0, 0] },
  { id: 'cr-casino-wobbuffet', lugar: 'Casino de Ciudad Trigal', firma: [0x2d, 202, 15, 0, 0] },
  { id: 'cr-casino-pikachu', lugar: 'Casino de Ciudad Azulona', firma: [0x2d, 25, 25, 0, 0] },
  { id: 'cr-casino-porygon', lugar: 'Casino de Ciudad Azulona', firma: [0x2d, 137, 15, 0, 0] },
  { id: 'cr-casino-larvitar', lugar: 'Casino de Ciudad Azulona', firma: [0x2d, 246, 40, 0, 0] },
];

function buscar(d, firma) {
  const out = [];
  for (let i = 0; i + firma.length <= d.length; i++) {
    let ok = true;
    for (let k = 0; k < firma.length && ok; k++) ok = d[i + k] === firma[k];
    if (ok) out.push(i);
  }
  return out;
}

function tablaIntercambios(d) {
  const valida = e => e[0] <= 3 && e[1] >= 1 && e[1] <= 251 && e[2] >= 1 && e[2] <= 251 && e[1] !== e[2] && e[30] <= 2
    && e.subarray(3, 14).includes(0x50) && e.subarray(19, 30).includes(0x50) && e[3] !== 0x50 && e[19] !== 0x50;
  const hits = [];
  for (let i = 0; i + 7 * 32 <= d.length; i++) {
    let ok = true;
    for (let k = 0; k < 7 && ok; k++) ok = valida(d.subarray(i + 32 * k, i + 32 * k + 32));
    if (ok) { hits.push(i); i += 7 * 32 - 1; }
  }
  return hits.length === 1 ? hits[0] : null;
}

/** ix.especie(numero) → id. Devuelve [{ id, nombre, tipo, especie, nivel, pide?, lugar }] */
export function leerEncuentros2(d, ix, texto) {
  const out = [];
  const esp = n => ix.especie(n);
  for (const f of FIJOS) {
    const h = buscar(d, f.firma);
    if (h.length !== (f.veces ?? 1) && !(f.veces && h.length > 0)) continue;
    const o = h[0] + (f.desp ?? 0), e = esp(d[o + 1]);
    if (!e) continue;
    out.push({ id: f.id, tipo: f.tipo ?? 'fijo', especie: e, nivel: d[o + 2], lugar: f.lugar });
  }
  for (const f of CASINO) {
    const h = buscar(d, f.firma);
    if (h.length !== 1) continue;
    const e = esp(d[h[0] + 1]);
    if (e) out.push({ id: f.id, tipo: 'casino', especie: e, nivel: d[h[0] + 2], lugar: f.lugar });
  }
  // Errantes: Raikou y Entei
  for (let i = 0; i + 13 <= d.length; i++) {
    if (d[i] === 0x3e && d[i + 2] === 0xea && d[i + 3] === 0xcf && d[i + 4] === 0xdf && d[i + 5] === 0x3e && d[i + 7] === 0xea && d[i + 8] === 0xd6 && d[i + 9] === 0xdf && d[i + 10] === 0x3e && d[i + 12] === 0xea) {
      for (const [k, p] of [[1, i + 1], [2, i + 6]]) { const e = esp(d[p]); if (e) out.push({ id: `cr-errante-${k}`, tipo: 'errante', especie: e, nivel: d[i + 11], lugar: 'errante por Johto (tras la Torre Quemada)' }); }
      break;
    }
  }
  // Concurso de Bichos
  const c = buscar(d, [0x14, 0x0a, 0x07, 0x12, 0x14, 0x0d, 0x07, 0x12]);
  if (c.length === 1) {
    let q = c[0], k = 0;
    while (d[q] !== 0xff && k < 16) { const e = esp(d[q + 1]); if (e) out.push({ id: `cr-concurso-${k}`, tipo: 'concurso', especie: e, nivel: d[q + 3], lugar: `Concurso de Bichos del Parque Nacional (${d[q]} %)` }); q += 4; k++; }
  }
  // Intercambios con personajes
  const t = tablaIntercambios(d);
  if (t != null) for (let k = 0; k < 7; k++) {
    const e = d.subarray(t + 32 * k, t + 32 * k + 32), pide = esp(e[1]), da = esp(e[2]);
    if (!pide || !da) continue;
    out.push({ id: `cr-intercambio-${k + 1}`, tipo: 'intercambio', especie: da, pide, lugar: `intercambio con ${texto ? texto(e.subarray(19, 30)) : 'un personaje'}` });
  }
  return out;
}
