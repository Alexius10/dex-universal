// v1.92: Botiquín y Recordador en Negro y Blanco. uso: node bw-botiquin.mjs negro|blanco
import { leer, escribir, rom, cuenta, L } from './base.mjs'; const { ok, fin } = cuenta(), g = process.argv[2] ?? 'negro', r = rom(`ds/nb/${g}.nds`), b = await leer(r), J = JSON.stringify;
const { verificarRom } = await import(L + 'verificarRom.js'), { abrirNDS, narc } = await import(L + 'rom/nds.js'), { ordenes5 } = await import(L + 'rom/guiones5.js'), { abrirTextos5, plano5 } = await import(L + 'rom/textos5.js');
const con = (q, pg) => ({ ...structuredClone(q), reglas: { ...q.reglas, parches_gba: { ...(q.reglas?.parches_gba ?? {}), ...pg } } });
const dentro = async d => { const R = await abrirNDS(async (o, n) => d.slice(o, o + n)), s = narc(await R.archivo('a/0/5/7'))[859], t = abrirTextos5(narc(await R.archivo('a/0/0/3'))[347]).map(x => plano5(x).s), sis = narc(await R.archivo('a/0/0/2')); return { R, s, t, desc: k => plano5(abrirTextos5(sis[53])[k]).s, iv: abrirTextos5(sis[158]).slice(-2).map(x => plano5(x).s), nom: k => plano5(abrirTextos5(sis[54])[k]).s }; };
async function caso(nombre, rb, base, pg, cambio) {
  const e = con(base, pg), w = escribir(rb, base, e), d = new Uint8Array(w.rom), q = await leer(d), p = q.reglas.parches_gba ?? {}, x = await dentro(d);
  ok(!w.noAplicados.length && w.cambios.some(c => cambio.test(c)), `${nombre}: ${w.cambios} | ${w.noAplicados}`);
  ok(['botiquin', 'ivev'].every(k => !!p[k] === !!e.reglas.parches_gba[k]) && J(p.recordador) === J(e.reglas.parches_gba.recordador) && J(p.mochila) === J(e.reglas.parches_gba.mochila), `${nombre}: al abrir ${J(p)}`);
  const v = verificarRom(base, e, q); ok(!v.mal.length && !v.extra.length, `${nombre}: comprobación ${v.bien}/${v.total} ${J(v.mal)} ${J(v.extra)}`);
  const O = ordenes5(x.s), usa = O.filter(o => o.c === 0x34).map(o => x.s[o.a] | x.s[o.a + 1] << 8); ok(O.filter(o => o.c === 0x104).length >= 1 && O.filter(o => o.c === 0x1e9).length >= 2 && usa.every(n => x.t[n]?.length > 5), nombre + ': guion y frases ' + usa);
  for (const s of ['zonas', 'regalos', 'encuentros', 'objetos_mapa', 'tiendas', 'tutores', 'intercambios']) if (J(q[s]) !== J(b[s])) ok(false, nombre + ': ' + s + ' cambia');
  const z = structuredClone(q), y = z.especies[0].stats; y[Object.keys(y)[0]]++; const n = escribir(d, q, z); ok(n.cambios.every(c => !/Botiq|Record|Mochila/.test(c)) && !n.noAplicados.length, nombre + ': encima, no se repite'); return { d, q, x };
}
const solo = await caso('solo Botiquín', r, b, { botiquin: true }, /^Botiquín$/); ok(solo.x.nom(113) === 'Botiquín' && solo.x.nom(114) !== 'Recordador', 'nombres');
const dos = await caso('encima, Recordador con dinero', solo.d, solo.q, { recordador: { tipo: 'dinero', cantidad: 65535 } }, /^Recordador/); ok(/65535 \$/.test(dos.x.desc(114)) && /cuesta 65535 \$/.test(dos.x.t.join()), 'textos del precio');
const tres = await caso('cambia a un objeto', dos.d, dos.q, { recordador: { tipo: 'objeto', objeto: 'heart-scale' } }, /^Coste del Recordador$/); ok(/Esc\. Corazón/.test(tres.x.desc(114)), 'descripción: ' + tres.x.desc(114));
await caso('y a gratis, con IV y EV', tres.d, tres.q, { ivev: true, recordador: { tipo: 'gratis' } }, /^Coste/);
await caso('solo Recordador, con mochila elegida y Repelente', r, b, { recordador: { tipo: 'gratis' }, repelente: true, caramelo: true, mochila: [{ objeto: 'master-ball', n: 3 }] }, /^Recordador/);
const a = structuredClone(dos.q); delete a.reglas.parches_gba; const w = escribir(dos.d, dos.q, a); ok(w.noAplicados.length === 2, 'no se quitan de una ROM que ya los lleva ' + w.noAplicados); const wq = (await leer(new Uint8Array(w.rom))).reglas.parches_gba; ok(wq?.botiquin && wq.recordador?.cantidad === 65535, 'y siguen igual');
const iv = await caso('solo IV y EV… y Botiquín', r, b, { ivev: true, botiquin: true }, /^IV y EV/); ok(iv.x.iv.join() === '\u0001 IV,\u0001 EV', 'textos IV y EV ' + J(iv.x.iv));
fin();
