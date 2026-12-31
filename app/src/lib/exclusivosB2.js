// v1.98: huecos de los salvajes que cambian entre Negro 2 y Blanco 2, como en exclusivosBW.js («Negro 2, Blanco 2» y dónde). Incluye los Claros
// Ocultos (letras i, j y k: muy raro, raro y poco común). Sacados comparando las dos ROM españolas.
const METODOS = ['hierba', 'hierba_oscura', 'hierba_movida', 'surf', 'surf_ondas', 'pesca', 'pesca_ondas', 'masiva', 'claro_1', 'claro_2', 'claro_3'];
export const HUECOS_B2 = `
basculin-red-striped basculin-blue-striped 0d:0.2.3.4 0f:1 3d:0.1.2.3.4 3f:1 5d:2 9d:0.2.3.4 9f:1 28d-0:0.1.2.3.4 28f-0:1 28d-1:0.1.2.3.4 28f-1:1 28d-2:0.1.2.3.4 28f-2:1 28d-3:0.1.2.3.4 28f-3:1 33d:0.2.3.4 33f:1 36d:0.2.3.4 36f:1 44d:0.2.3.4 44f:1 45d:0.2.3.4 45f:1 71d:0.2.3.4 71f:1 73d:0.2.3.4 73f:1 75d:0.2.3.4 75f:1 78d:0.2.3.4 78f:1 79d:0.2.3.4 79f:1 82d:0.2.3.4 82f:1 85d:0.1.2.3.4 85f:1 86d:0.1.2.3.4 86f:1 95d:0.2.3.4 95f:1 97d:0.2.3.4 97f:1 99d:0.1.2.3.4 99f:0.1.2 101d:0.2.3.4 101f:1 102d:0.1.2.3.4 102f:1 103d:0.1.2.3.4 103f:1 107d-0:0.2.3.4 107f-0:1 107d-1:0.2.3.4 107f-1:1 107d-2:0.2.3.4 107f-2:1 107d-3:0.2.3.4 107f-3:1 119d:0.2.3.4 119f:1 121d:2 122d:0.2.3.4 122f:1 123d:0.2.3.4 123f:1 126d:0.2.3.4 126f:1 128d:0.1.2.3.4 128f:1 129d-0:0.2.3.4 129f-0:1 129d-1:0.2.3.4 129f-1:1 129d-2:0.2.3.4 129f-2:1 129d-3:0.2.3.4 129f-3:1 130d:0.2.3.4 130f:1 131d:0.2.3.4 131f:1 132d:2
basculin-blue-striped basculin-red-striped 0e:0.1 0g:1 3e:0.1.2.3.4 3g:1 5e:2 9e:1.2 9g:1 28e-0:0.1.2.3.4 28g-0:1 28e-1:0.1.2.3.4 28g-1:1 28e-2:0.1.2.3.4 28g-2:1 28e-3:0.1.2.3.4 28g-3:1 33e:1 33g:1 36e:1 36g:1 44e:0.2 44g:1 45e:0.2 45g:1 71e:1.2 71g:1 73e:1 73g:1 75e:1.2 75g:1 78e:1.2 78g:1 79e:1 79g:1 82e:1.2 82g:1 85e:0.1.2.3.4 85g:1 86e:0.1.2.3.4 86g:1 95e:1.2 95g:1 97e:1 97g:1 99e:0.1.2.3.4 99g:1 101e:1 101g:1 102e:0.1.2.3.4 102g:1 103e:0.1.2.3.4 103g:1 107e-0:1.2 107g-0:1 107e-1:1.2 107g-1:1 107e-2:1.2 107g-2:1 107e-3:1.2 107g-3:1 119e:1 119g:1 121e:2 122e:1 122g:1 123e:1.2 123g:1 126e:1 126g:1 128e:0.1.2.3.4 128g:1 129e-0:0.2 129g-0:1 129e-1:0.2 129g-1:1 129e-2:0.2 129g-2:1 129e-3:0.2 129g-3:1 130e:1.2 130g:1 131e:1 131g:1 132e:2
cottonee petilil 1a:1.5.8.10 1b:1.5.8.10 9a:0.2.4.8.10 9b:0.2.4.8.10 72a:0.1.2.4.6.8.10 72b:0.1.2.4.6.8.10 123a:1.6.8.10 123b:1.3.8.10 126a:0.8.10 126b:0.8.10
buneary skitty 1a:3.7 1b:3.7
lopunny delcatty 1c:8.10
whimsicott lilligant 1c:9.11 9c:9.11 72c:8.10 123c:8.10 126c:9.11
shelmet karrablast 2a-0:1 2a-1:1 2a-2:1 107a-0:1.9.11 107b-0:1.9.11 107a-1:1.9.11 107b-1:1.9.11 107a-2:1.9.11 107b-2:1.9.11 107a-3:1.9.11 107b-3:1.9.11 116a-0:1 116a-1:1 116a-2:1 117a-0:1 117a-1:1 117a-2:1 119a:0.9.11 119b:0.9.11
karrablast shelmet 2a-0:9.11 2a-1:9.11 2a-2:9.11 107a-0:7 107b-0:7 107a-1:7 107b-1:7 107a-2:7 107b-2:7 107a-3:7 107b-3:7 116a-0:9.11 116a-1:9.11 116a-2:9.11 117a-0:9.11 117a-1:9.11 117a-2:9.11 119a:7 119b:7
sawk throh 8a:6.7.9.11 8b:6.7.9.11 124a:4.6.7 124b:4.6.7 127a:4.7.9.11 127b:4.7.9.11 131a:1.7 131b:1.7
throh sawk 8c:9.11 124c:7 127c:9.11 131c:9.11
magby elekid 46a:2.6 47a:0.6 47b:0.6
spoink numel 48a:1 49a:0 50a:6 51a:0 52a:0 53a:0 54a:0 55a:0 56a:6 57a:0 58a:0 59a:0 60a:0
grumpig camerupt 48a:7.9.11 48b:1.7.9.11 49a:6 50a:0 51a:6 52a:6 53a:6 54a:6 55a:6 56a:0 57a:6 58a:6 59a:6 60a:6
gothita solosis 61a:1 62a:1 63a:1 64a:1 65a:1 66a:1 67a:1 68a:1 69a:1 70a:1 106a:0.7.9.11 106b:0.7.9.11 125a:0.7.9.11 125b:0.7.9.11
gothorita duosion 61a:9.11 62a:9.11 63a:9.11 64a:9.11 65a:4.9.11 66a:9.11 67a:4.9.11 68a:4.9.11 69a:4.9.11 70a:4.9.11 118a:0.8.10 118b:0.8.10
volbeat illumise 101h:0
trubbish minccino 104a:4.5.7 105a:4.5.7 106a:3 106b:3 125a:3 125b:3
huntail gorebyss 104g:3.4 105g:3.4
minccino trubbish 106a:6.8.10 106b:6.8.10 125a:6.8.10 125b:6.8.10
plusle minun 107h:0
gothitelle reuniclus 118c:9.11
heracross pinsir 120a:4.6 120b:4.6 126a:7 126b:7 1002i:3
audino azumarill 123c:7
sudowoodo mr-mime 129h:0
ariados ledian 130h:0
vullaby rufflet 131a:8.10 131b:8.10
pinsir heracross 1002i:0.1.2
beedrill butterfree 1014j:0.1.2.3
medicham hariyama 1015j:3
hariyama medicham 1015k:0.1.2.3
`.trim().split('\n').flatMap(l => { const [n, b, ...d] = l.split(' '); return d.map(x => { const [, z, m, t, r] = /^(\d+)([a-k])(?:-(\d))?:(.+)$/.exec(x); return { zona: `zona-${z}`, metodo: METODOS[m.charCodeAt(0) - 97], ...(t ? { temporada: +t } : {}), ranuras: r.split('.').map(Number), par: [n, b] }; }); });
