#!/usr/bin/env python3
"""Genera app/public/mapas/gen5.json: índices internos de Gen 5 -> ids de los paquetes (PokeAPI).
Uso: python3 generar_mapa_gen5.py <dir_csv_pokeapi> <salida.json>"""
import csv, json, sys, os
D, OUT = sys.argv[1], sys.argv[2]
leer = lambda n: list(csv.DictReader(open(os.path.join(D, n + '.csv'), encoding='utf-8')))
pokemon = leer('pokemon')
especies = {int(p['species_id']): p['identifier'] for p in pokemon if p['is_default'] == '1' and int(p['species_id']) <= 649}
moves = {int(m['id']): m['identifier'] for m in leer('moves') if int(m['id']) <= 559}
habs = {int(a['id']): a['identifier'] for a in leer('abilities') if int(a['id']) <= 164}
items = {}
ITEMS = {i['id']: i['identifier'] for i in leer('items')}
for r in leer('item_game_indices'):
    if r['generation_id'] == '5':
        items[int(r['game_index'])] = ITEMS[r['item_id']]
NATURALEZAS = [n['identifier'] for n in sorted(leer('natures'), key=lambda n: int(n['game_index']))]
TIPOS = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark']
json.dump({'especies': especies, 'movimientos': moves, 'habilidades': habs, 'objetos': items, 'tipos': TIPOS, 'naturalezas': NATURALEZAS},
          open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(especies), len(moves), len(habs), len(items))
