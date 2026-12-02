#!/usr/bin/env python3
"""Genera app/public/mapas/nombres.json: nombre normalizado (es, en, fr, de, it) -> id de PokeAPI,
para identificar por su nombre las especies, movimientos, habilidades, objetos y tipos de una ROM.
Uso: python3 generar_mapa_nombres.py <dir_csv_pokeapi> <salida.json>"""
import csv, json, sys, os, unicodedata, re
D, OUT = sys.argv[1], sys.argv[2]
leer = lambda n: list(csv.DictReader(open(os.path.join(D, n + '.csv'), encoding='utf-8')))
IDIOMAS = {'7': 'es', '9': 'en', '5': 'fr', '6': 'de', '8': 'it'}

def norm(s):
    s = s.replace('♀', 'f').replace('♂', 'm').replace('⑮', 'f').replace('⑭', 'm')
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]', '', s)

def tabla(nombres, clave, ids, campo='name'):
    # Una tabla por idioma: un mismo nombre puede ser cosas distintas en idiomas distintos
    # (p. ej. "Charge" es Carga en inglés y Placaje en francés)
    out = {l: {} for l in IDIOMAS.values()}
    for r in leer(nombres):
        if r['local_language_id'] in IDIOMAS and r[clave] in ids:
            k = norm(r[campo]); t = out[IDIOMAS[r['local_language_id']]]
            if k and k not in t:
                t[k] = ids[r[clave]]
    return out

especies = {p['species_id']: p['identifier'] for p in leer('pokemon') if p['is_default'] == '1'}
movs = {m['id']: m['identifier'] for m in leer('moves') if int(m['id']) < 10000}
habs = {a['id']: a['identifier'] for a in leer('abilities') if int(a['id']) < 10000}
objs = {i['id']: i['identifier'] for i in leer('items')}
tipos = {t['id']: t['identifier'] for t in leer('types') if int(t['id']) < 10000}
res = {
    'especies': tabla('pokemon_species_names', 'pokemon_species_id', especies),
    'movimientos': tabla('move_names', 'move_id', movs),
    'habilidades': tabla('ability_names', 'ability_id', habs),
    'objetos': tabla('item_names', 'item_id', objs),
    'tipos': tabla('type_names', 'type_id', tipos),
    # Número de la Pokédex Nacional de cada especie (para ordenar y mostrar)
    'nacional': {v: int(k) for k, v in especies.items()},
}
json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print({k: (len(v) if k == 'nacional' else {l: len(x) for l, x in v.items()}) for k, v in res.items()}, os.path.getsize(OUT))
