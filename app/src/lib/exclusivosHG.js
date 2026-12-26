// v1.76: huecos de los salvajes que cambian entre HeartGold y SoulSilver, por parejas: «HeartGold SoulSilver» y dónde (zona, letra del
// método y ranuras desde 0). Sacados comparando las dos ROM españolas. Algunos niveles también cambian: esos no se tocan.
const METODOS = ['hierba_manana', 'hierba_dia', 'hierba_noche', 'radio_hoenn', 'radio_sinnoh', 'surf', 'enjambre', 'arbol_raro', 'arbol_comun', 'arbol_secreto'];
export const HUECOS_HG = `
sentret rattata 1a7
rattata sentret 1a8.10
pidgey ledyba 3a0.2 4a0.2 26a0.2.8.9.10.11 112a3 136a3
caterpie weedle 3a1.3.4.5 3b1.3.8.10 4a1.3 4b1.3.8.10 20a0.2.4.5 20b0.1.2.3 23a0.2.4.5 23b0.2 24a0.1.2.3.4.5.6.7.8.9.10.11 24b0.1.2.3.4.5.6.7.8.9.10.11 24c0.1.2.3.4.5.6.7.8.9.10.11 24d0.1 24e0.1 112a2.11 112b0.2.11 136a2.11 136b0.2.11 137a0.1 137b0.1 2117i1.2
metapod kakuna 3a6.7 3b6.7.9.11 4a6.7 4b6.7.9.11 20a1.3 20b4.5.6.7 23a1.3 23b1.3 112a4.5 112b4.5 136a4.5 137a2.4.5 137b2.4.5 2117i4.5 2151j0
spinarak hoothoot 3c0.2 4c0.2 26c0.2.8.9.10.11 112c1.3 136c1.3
caterpie pidgey 4a8.10
metapod pidgey 4a9.11
rattata ekans 8a1.3 8b1.3 8c1.3 17a1.3 17b1.3 17c1.3 113c4.5 114c4.5
sandshrew rattata 14a1.3 14b1.3 14c1.3 15a1.3 15b1.3 15c1.3
nidoran-m nidoran-f 22a0.2 22b0.2 22c0.2 25a0 25b0.2 25c0.2
nidoran-f nidoran-m 22a1.3 22b1.3 22c1.3 25a1 25b1.3 25c1.3
nidoran-m pidgey 25a2
nidoran-f pidgey 25a3
pidgey nidoran-f 25a4
pidgey nidoran-m 25a5
growlithe vulpix 25a6.7 25b6.7.9.11 25c6.7 26a6.7 26b6.7.9.11 26c6.7 102a6.9 102b6.9 102c0.6.9 117a4.5 117b4.5.9.11 117c4.5 118a6.7 118b6.7 118c8.10
rattata meowth 38a0 38b0.2 38c0.2.6.7 39a0 39b0.2 39c0.2.6.7 117a0.2 117b0.2 117c0.2
rattata farfetchd 38a2 39a2
farfetchd meowth 38a6.7 39a6.7
tentacruel tentacool 42f1
mantine tentacruel 42f2.3.4
mankey mareep 52a0.2 52b0.2 52c0.2
mareep spearow 52a1.3 52b1.3
spearow mareep 52a4.5 52b4.5
mareep zubat 52c1.3
zubat mareep 52c4.5
zubat delibird 60a4.5 60b4.5 60c4.5 61a4.5 61b4.5 61c4.5 62a4.5 62b4.5 62c4.5 63a4.5 63b4.5 63c4.5
gligar graveler 67a4.5 67b4.5 67c4.5
phanpy teddiursa 67a6.7 67b6.7 67c6.7 80a2 80b2 80c2 86a4 86b4 86c4 87a4 87b4 87c4 88a3 88b3 88c3
graveler skarmory 67a9.11 67b9.11 67c9.11
donphan ursaring 79a4.5 79b4.5 79c4.5 80a4.5 80b4.5 80c4.5 81a4.5 81b4.5 81c4.5 85a4.5 85b4.5 85c4.5 86a1.3 86b1.3 86c1.3 87a6.7 87b6.7 87c6.7 88a4.5 88b4.5 88c4.5 89a4.5 89b4.5 89c4.5 105a4.5 105b4.5 105c4.5 110a4.5 110b4.5 110c4.5 134a4.5 134b4.5 134c4.5 135a4.5 135b4.5 135c4.5
sandslash raticate 103a1.3 103b1.3 103c1.3
dodrio arbok 103a9.11 103b9.11
raticate doduo 103c6.7 104a6.7 104b6.7
quagsire arbok 103c9.11
raticate arbok 104a1.3 104b1.3 104c1.3
doduo raticate 104a4.5 104b4.5
sandslash dodrio 104a9.11 104b9.11
sandslash quagsire 104c9.11
sandshrew zubat 106a4.5 106b4.5 106c4.5 107a4.5 107b4.5 107c4.5
sandslash geodude 106a8.10 106b8.10 106c8.10 107a8.10 107b8.10 107c8.10
caterpie ledyba 112a0 136a0
butterfree beedrill 112a6.7 136a6.7 137a6.7 2117h4.5 2151j1.2
pidgeotto ledian 112a8.10 136a8.10
spinarak ledian 112a9 136a9
pidgeotto ledyba 112b9 136b9
hoothoot kakuna 112c2 136c2
hoothoot weedle 112c5 136c5
ariados noctowl 112c8 136c8
noctowl beedrill 112c9 136c9
ariados kakuna 112c10 136c10
spinarak weedle 112c11 136c11
spearow ekans 113a4.5 113b4.5 114a4.5 114b4.5
rattata arbok 113a8.10 113b8.10 113c8.10 114a8.10 114b8.10 114c8.10
baltoy gulpin 113g0
spearow rattata 114c0.2
pidgey meowth 115a4.5 115b4.5 116a4.5 116b4.5
oddish meowth 115c1.3 116c1.3
rattata persian 117a8.10 117b8.10
murkrow persian 117c8.10
pidgeotto meowth 118a0.2 118b0.2
noctowl meowth 118c0.2
mankey rattata 119a0.2 119b0.2 119c0.2
rattata spearow 119a1.3 119b1.3
primeape raticate 119a9.11 119b9.11 119c9.11
sableye mawile 119g0
nidorina nidorino 122a0.2 122b0.2 122c0.2 123a0.2 123b0.2 123c0.2 124a0.2 124b0.2 124c0.2
nidorino nidorina 122a1.3 122b1.3 122c1.3 123a1.3 123b1.3 123c1.3 124a1.3 124b1.3 124c1.3
pidgey kakuna 136b4.5
butterfree pidgey 136b6.7
primeape persian 139a3.8 139b3.8 139c8
spinarak ledyba 2009h1.2 2010h1.2 2020i1.2 2021i1.2 2022i1.2 2023i1.2 2026i1.2 2027h1.2 2030h1.2 2031h1.2 2033h1.2 2034h1.2 2035h1.2 2038h1.2 2039h1.2 2040h1.2 2041h1.2 2042h1.2 2043h1.2 2049h1.2 2050h1.2 2056i1.2 2060h1.2 2067h1.2 2078h1.2 2093i1.2 2096h1.2 2147i3 2151h1.2 2152h1.2 2174h1.2 2414h1.2
seedot shroomish 2147i1.2 2147h1.2
shroomish seedot 2147i5 2147h5
ariados ledian 2147h3
`.trim().split('\n').flatMap(l => { const [h, s, ...d] = l.split(' '); return d.map(x => { const [, z, m, r] = /^(\d+)([a-z])(.+)$/.exec(x); return { zona: `zona-${z}`, metodo: METODOS[m.charCodeAt(0) - 97], ranuras: r.split('.').map(Number), par: [h, s] }; }); });
