#!/usr/bin/env python3
"""Genera app/public/mapas/genN.json: índices internos del juego -> ids de los paquetes (PokeAPI).
Uso: python3 generar_mapa_gen5.py <dir_csv_pokeapi> <salida.json> [generación 1-5]"""
import csv, json, sys, os
D, OUT = sys.argv[1], sys.argv[2]
GEN = int(sys.argv[3]) if len(sys.argv) > 3 else 5
LIM = {1: (151, 165, 0), 2: (251, 251, 0), 3: (386, 354, 76), 4: (493, 467, 123), 5: (649, 559, 164)}[GEN]
leer = lambda n: list(csv.DictReader(open(os.path.join(D, n + '.csv'), encoding='utf-8')))
pokemon = leer('pokemon')
especies = {int(p['species_id']): p['identifier'] for p in pokemon if p['is_default'] == '1' and int(p['species_id']) <= LIM[0]}
if GEN == 3:
    # En 3.ª gen el índice interno de especie no es el n.º nacional (Hoenn va después de 25 huecos): se usa el de Esmeralda
    pid = {p['id']: p['identifier'] for p in pokemon}
    especies = {int(r['game_index']): pid[r['pokemon_id']] for r in leer('pokemon_game_indices') if r['version_id'] == '9'}
moves = {int(m['id']): m['identifier'] for m in leer('moves') if int(m['id']) <= LIM[1]}
habs = {int(a['id']): a['identifier'] for a in leer('abilities') if int(a['id']) <= LIM[2]}
if GEN == 3:
    # En 3.ª gen el 76 es una habilidad sin usar (Cacofonía) y Bucle Aire es la 77
    habs.pop(76, None); habs[77] = 'air-lock'
items = {}
ITEMS = {i['id']: i['identifier'] for i in leer('items')}
ITEM_CAT = {i['identifier']: i['category_id'] for i in leer('items')}
CAT_POCKET = {c['id']: c['pocket_id'] for c in leer('item_categories')}
POCKET = {'1': 'objetos', '2': 'medicinas', '3': 'objetos', '4': 'mt', '5': 'bayas', '6': 'objetos', '7': 'objetos', '8': 'clave'}
for r in leer('item_game_indices'):
    if r['generation_id'] == str(GEN):
        k = int(r['game_index'])
        if k not in items:  # en índices repetidos se queda el primero
            items[k] = ITEMS[r['item_id']]
# Correcciones de índices repetidos o erróneos en PokeAPI para Gen 5
if GEN == 5: items.update({227: 'deep-sea-scale', 356: 'tm29', 628: 'dna-splicers', 636: 'dropped-item'})
bolsillos = {k: POCKET.get(CAT_POCKET.get(ITEM_CAT.get(v, ''), ''), 'objetos') for k, v in items.items()}
NATURALEZAS = [n['identifier'] for n in sorted(leer('natures'), key=lambda n: int(n['game_index']))]
TIPOS = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel'] + (['unknown'] if GEN in (3, 4) else []) + ['fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark']
json.dump({'especies': especies, 'movimientos': moves, 'habilidades': habs, 'objetos': items, 'tipos': TIPOS, 'naturalezas': NATURALEZAS, 'bolsillos': bolsillos},
          open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(especies), len(moves), len(habs), len(items))
