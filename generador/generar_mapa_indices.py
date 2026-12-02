#!/usr/bin/env python3
"""Genera app/public/mapas/gen5.json o gen4.json: índices internos del juego -> ids de los paquetes (PokeAPI).
Uso: python3 generar_mapa_gen5.py <dir_csv_pokeapi> <salida.json> [generación 4|5]"""
import csv, json, sys, os
D, OUT = sys.argv[1], sys.argv[2]
GEN = int(sys.argv[3]) if len(sys.argv) > 3 else 5
LIM = {4: (493, 467, 123), 5: (649, 559, 164)}[GEN]
leer = lambda n: list(csv.DictReader(open(os.path.join(D, n + '.csv'), encoding='utf-8')))
pokemon = leer('pokemon')
especies = {int(p['species_id']): p['identifier'] for p in pokemon if p['is_default'] == '1' and int(p['species_id']) <= LIM[0]}
moves = {int(m['id']): m['identifier'] for m in leer('moves') if int(m['id']) <= LIM[1]}
habs = {int(a['id']): a['identifier'] for a in leer('abilities') if int(a['id']) <= LIM[2]}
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
TIPOS = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel'] + (['unknown'] if GEN == 4 else []) + ['fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark']
json.dump({'especies': especies, 'movimientos': moves, 'habilidades': habs, 'objetos': items, 'tipos': TIPOS, 'naturalezas': NATURALEZAS, 'bolsillos': bolsillos},
          open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(especies), len(moves), len(habs), len(items))
