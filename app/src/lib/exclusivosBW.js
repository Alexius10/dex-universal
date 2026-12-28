// v1.87: huecos de los salvajes que cambian entre Negro y Blanco, por parejas: «Negro Blanco» y dónde (zona, letra del método, estación si la
// zona cambia con ella, y ranuras desde 0). Sacados comparando las dos ROM españolas. Fuera quedan Ciudad Negra y Bosque Blanco.
const METODOS = ['hierba', 'hierba_oscura', 'hierba_movida', 'surf', 'surf_ondas', 'pesca', 'pesca_ondas', 'masiva'];
export const HUECOS_BW = `
basculin-red-striped basculin-blue-striped 0d:0.1.2.3.4 0f:1 6d:0.1.2.3.4 6f:1 49d-0:0.1.2.3.4 49f-0:1 49d-1:0.1.2.3.4 49f-1:1 49d-2:0.1.2.3.4 49f-2:1 49d-3:0.1.2.3.4 49f-3:1 53d:0.1.2.3.4 53f:1 58d:0.1.2.3.4 58f:1 69d:0.2.3.4 69f:1 71d:0.2.3.4 71f:1 75d:0.1.2.3.4 75f:1 77d:0.1.2.3.4 77f:0.1.2 79d:0.1.2.3.4 79f:1 80d:0.1.2.3.4 80f:1 81d:0.1.2.3.4 81f:1 84d-0:0.1.2.3.4 84f-0:1 84d-1:0.1.2.3.4 84f-1:1 84d-2:0.1.2.3.4 84f-2:1 84d-3:0.1.2.3.4 84f-3:1 98d:0.1.2.3.4 98f:1 101d:0.2.3.4 101f:1 104d:0.2.3.4 104f:1 105d:0.2.3.4 105f:1 108d:0.1.2.3.4 108f:1
basculin-blue-striped basculin-red-striped 0e:0.1.2.3.4 0g:1 6e:0.1.2.3.4 6g:1 49e-0:0.1.2.3.4 49g-0:1 49e-1:0.1.2.3.4 49g-1:1 49e-2:0.1.2.3.4 49g-2:1 49e-3:0.1.2.3.4 49g-3:1 53e:0.1.2.3.4 53g:1 58e:0.1.2.3.4 58g:1 69e:1 69g:1 71e:1 71g:1 75e:0.1.2 75g:1 77e:0.1.2.3.4 77g:1.2 79e:0.1.2.3.4 79g:1 80e:0.1.2.3.4 80g:1 81e:0.1.2.3.4 81g:1 84e-0:0.1.2.3.4 84g-0:1 84e-1:0.1.2.3.4 84g-1:1 84e-2:0.1.2.3.4 84g-2:1 84e-3:0.1.2.3.4 84g-3:1 98e:0.1.2.3.4 98g:1 101e:1 101g:1 104e:1 104g:1 105e:1 105g:1 108e:0.1.2.3.4 108g:1
sawk throh 5a:7.9.11 5b:7.9.11 99a:7.9.11 99b:7.9.11 100a:7.9.11 100b:7.9.11 106a:5.7 106b:5.7 109a:7.9.11 109b:7.9.11
throh sawk 5c:9.11 99c:9.11 100c:9.11 106c:7 109c:9.11
cottonee petilil 6a:0.2.8.10 6b:0.2.8.10 105a:2 105b:2 108a:0.2.8.10 108b:0.2.8.10
whimsicott lilligant 6c:9.11 105c:7 108c:9.11
vullaby rufflet 52a:0.2.8.10 75a:4.5 99a:1.3 99b:1.3 100a:1.3 100b:1.3 101a:0.9.11
mandibuzz braviary 75b:4.5 101b:0.9.11
volbeat illumise 79h:0
huntail gorebyss 82g:3.4
gothita solosis 83a:0.7.9.11 83b:0.7.9.11 107a:0.7.9.11 107b:0.7.9.11
plusle minun 84h:0
gothorita duosion 95a:0.7.9.11 95b:0.7.9.11
gothitelle reuniclus 95c:9.11
houndour poochyena 95h:0
shroomish paras 101h:0
kakuna metapod 102a:5 102b:5
beedrill butterfree 102c:7
murkrow misdreavus 105a:6 105b:6
honchkrow mismagius 105c:6
`.trim().split('\n').flatMap(l => { const [n, b, ...d] = l.split(' '); return d.map(x => { const [, z, m, t, r] = /^(\d+)([a-h])(?:-(\d))?:(.+)$/.exec(x); return { zona: `zona-${z}`, metodo: METODOS[m.charCodeAt(0) - 97], ...(t ? { temporada: +t } : {}), ranuras: r.split('.').map(Number), par: [n, b] }; }); });
