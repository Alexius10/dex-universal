#!/usr/bin/env python3
"""Genera paquetes de datos oficiales (formato v0.4) a partir de los CSV de PokeAPI.

Uso: python3 generar_paquetes.py <dir_csv_pokeapi> <dir_salida>

Produce un .json por juego. El primer juego de cada generación es completo; los demás
extienden a ese si el diff ocupa menos de la mitad que el paquete completo.
También genera huecos.json con los datos que faltan o son aproximados.
"""
import csv, json, sys, os, collections, copy, re

CSV_DIR, OUT_DIR = sys.argv[1], sys.argv[2]
ES, EN = '7', '9'
FORMATO = '0.5'

def leer(nombre):
    with open(os.path.join(CSV_DIR, nombre + '.csv'), encoding='utf-8') as f:
        return list(csv.DictReader(f))

def entero(v):
    return int(v) if v not in ('', None) else None

# ---------------------------------------------------------------- juegos
JUEGOS = [  # (version_group_id, id_paquete, nombre)
    (1, 'rojo-azul', 'Pokémon Rojo y Azul'),
    (2, 'amarillo', 'Pokémon Amarillo'),
    (3, 'oro-plata', 'Pokémon Oro y Plata'),
    (4, 'cristal', 'Pokémon Cristal'),
    (5, 'rubi-zafiro', 'Pokémon Rubí y Zafiro'),
    (6, 'esmeralda', 'Pokémon Esmeralda'),
    (7, 'rojofuego-verdehoja', 'Pokémon Rojo Fuego y Verde Hoja'),
    (8, 'diamante-perla', 'Pokémon Diamante y Perla'),
    (9, 'platino', 'Pokémon Platino'),
    (10, 'heartgold-soulsilver', 'Pokémon Oro HeartGold y Plata SoulSilver'),
    (11, 'negro-blanco', 'Pokémon Negro y Blanco'),
    (14, 'negro2-blanco2', 'Pokémon Negro 2 y Blanco 2'),
    (15, 'x-y', 'Pokémon X e Y'),
    (16, 'rubiomega-zafiroalfa', 'Pokémon Rubí Omega y Zafiro Alfa'),
    (17, 'sol-luna', 'Pokémon Sol y Luna'),
    (18, 'ultrasol-ultraluna', 'Pokémon Ultrasol y Ultraluna'),
    (19, 'lets-go', 'Pokémon: Let’s Go, Pikachu! y Let’s Go, Eevee!'),
    (20, 'espada-escudo', 'Pokémon Espada y Escudo (con DLC)'),
    (23, 'diamantebrillante-perlareluciente', 'Pokémon Diamante Brillante y Perla Reluciente'),
    (25, 'escarlata-purpura', 'Pokémon Escarlata y Púrpura (con DLC)'),
]

vg_rows = {int(r['id']): r for r in leer('version_groups')}
VG_JUEGO = {vg: ident for vg, ident, _ in JUEGOS}
VG_GEN = {i: int(r['generation_id']) for i, r in vg_rows.items()}
VG_ORDEN = {i: int(r['order']) for i, r in vg_rows.items()}

huecos = collections.defaultdict(set)

# ---------------------------------------------------------------- nombres
def nombres(tabla, clave, campo='name'):
    es, en = {}, {}
    for r in leer(tabla):
        if r['local_language_id'] == ES: es[r[clave]] = r[campo]
        elif r['local_language_id'] == EN: en[r[clave]] = r[campo]
    return es, en

def nombre(es, en, k, categoria, ident):
    if es.get(k): return es[k]
    huecos['nombre_es_' + categoria].add(ident)
    return en.get(k) or ident

mov_es, mov_en = nombres('move_names', 'move_id')
esp_es, esp_en = nombres('pokemon_species_names', 'pokemon_species_id')
hab_es, hab_en = nombres('ability_names', 'ability_id')
obj_es, obj_en = nombres('item_names', 'item_id')
tip_es, tip_en = nombres('type_names', 'type_id')
nat_es, nat_en = nombres('nature_names', 'nature_id')
loc_es, loc_en = nombres('location_names', 'location_id')
loc_ident = {r['id']: r['identifier'] for r in leer('locations')}
forma_es, forma_en = nombres('pokemon_form_names', 'pokemon_form_id', 'form_name')

def textos(tabla, clave, campo='flavor_text', lang='language_id'):
    d = collections.defaultdict(dict)
    for r in leer(tabla):
        if r[lang] == ES:
            d[r[clave]][int(r['version_group_id'])] = ' '.join(r[campo].split())
    return d
mov_txt = textos('move_flavor_text', 'move_id')
hab_txt = textos('ability_flavor_text', 'ability_id')
obj_txt = textos('item_flavor_text', 'item_id')

def descripcion(txt, k, vg, cambios=None):
    """Devuelve (texto, juego_origen, cambio). Si el juego no tiene texto en español, usa el del
    juego posterior más cercano y marca si la mecánica cambió entre ambos (según los changelog)."""
    d = txt.get(k, {})
    if d.get(vg):
        return d[vg], None, False
    orden = VG_ORDEN[vg]
    cand = sorted((VG_ORDEN[v], v) for v in d if v in VG_JUEGO and VG_ORDEN[v] > orden and d[v])
    if not cand:
        return '', None, False
    ov, v = cand[0]
    cambio = any(orden < VG_ORDEN[c] <= ov for c in (cambios or []))
    return d[v], VG_JUEGO[v], cambio

# ---------------------------------------------------------------- tipos
tipos_rows = [r for r in leer('types') if (int(r['id']) < 10000 and r['identifier'] != 'stellar') or r['identifier'] == 'unknown']
TIPO_ID = {r['id']: r['identifier'] for r in tipos_rows}
TIPOS_ESPECIALES_GEN3 = {'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark'}
eff_actual = {(r['damage_type_id'], r['target_type_id']): int(r['damage_factor']) for r in leer('type_efficacy')}
eff_pasada = collections.defaultdict(list)
for r in leer('type_efficacy_past'):
    eff_pasada[(r['damage_type_id'], r['target_type_id'])].append((int(r['generation_id']), int(r['damage_factor'])))

def valor_pasado(lista, gen):
    """lista de (gen_hasta, valor): devuelve el valor vigente en gen o None si rige el actual."""
    cand = [(g, v) for g, v in lista if g >= gen]
    return min(cand)[1] if cand else None

def tipos_de_gen(gen):
    # El tipo ??? (unknown) solo existe en Gen 2-4 (Maldición)
    ids = [r['id'] for r in tipos_rows if int(r['generation_id']) <= gen and (r['identifier'] != 'unknown' or gen <= 4)]
    tipos = []
    for i in ids:
        ident = TIPO_ID[i]
        t = {'id': ident, 'nombre': nombre(tip_es, tip_en, i, 'tipos', ident)}
        if gen <= 3:
            t['categoria'] = 'especial' if ident in TIPOS_ESPECIALES_GEN3 else 'fisico'
        tipos.append(t)
    tabla = {}
    for a in ids:
        for d in ids:
            f = eff_actual.get((a, d), 100)
            p = valor_pasado(eff_pasada.get((a, d), []), gen)
            if p is not None: f = p
            if f != 100:
                tabla.setdefault(TIPO_ID[a], {})[TIPO_ID[d]] = f / 100
    return tipos, tabla

# ---------------------------------------------------------------- reglas
def reglas(vg):
    gen = VG_GEN[vg]
    lgpe = vg == 19
    stats = ['ps', 'ataque', 'defensa', 'especial', 'velocidad'] if gen == 1 else \
            ['ps', 'ataque', 'defensa', 'at_esp', 'def_esp', 'velocidad']
    return {
        'motor': f'gen{gen}',
        'stats': stats,
        'categoria_dano': 'por_tipo' if gen <= 3 else 'por_movimiento',
        'variacion_individual': 'dv' if gen <= 2 else 'iv',
        'esfuerzo': 'stat_exp' if gen <= 2 else 'ev',
        'habilidades': gen >= 3 and not lgpe,
        'naturalezas': gen >= 3,
        'objetos_equipables': gen >= 2 and not lgpe,
        'genero': gen >= 2,
        'megaevolucion': vg in (15, 16, 17, 18, 19),
        'movimientos_z': vg in (17, 18),
        'dinamax': vg == 20,
        'teracristalizacion': vg == 25,
    }

# ---------------------------------------------------------------- movimientos
moves = {r['id']: r for r in leer('moves') if int(r['id']) < 10000}
changelog = collections.defaultdict(list)
for r in leer('move_changelog'):
    changelog[r['move_id']].append(r)
meta = {r['move_id']: r for r in leer('move_meta')}
efecto_cambios = collections.defaultdict(list)
for r in leer('move_effect_changelog'):
    efecto_cambios[r['effect_id']].append(int(r['changed_in_version_group_id']))
hab_cambios = collections.defaultdict(list)
for r in leer('ability_changelog'):
    hab_cambios[r['ability_id']].append(int(r['changed_in_version_group_id']))

def cambios_mov(mid, efecto_id):
    c = [int(r['changed_in_version_group_id']) for r in changelog.get(mid, [])]
    for e in {efecto_id, moves[mid]['effect_id']}:
        c += efecto_cambios.get(e, [])
    return c

def campos_desc(texto, origen, cambio):
    # Campos siempre presentes (la herencia no puede borrar claves)
    return {'descripcion': texto, 'descripcion_de': origen, 'descripcion_cambio': bool(origen) and cambio}
AILMENT = {'1': 'paralizar', '2': 'dormir', '3': 'congelar', '4': 'quemar', '5': 'envenenar', '6': 'confundir'}
CLASE = {'1': 'estado', '2': 'fisico', '3': 'especial'}

def mov_en_vg(mid, vg):
    """Valores del movimiento vigentes en vg aplicando move_changelog (valores previos al cambio)."""
    m = dict(moves[mid])
    orden = VG_ORDEN[vg]
    posteriores = sorted((r for r in changelog.get(mid, []) if VG_ORDEN[int(r['changed_in_version_group_id'])] > orden),
                         key=lambda r: VG_ORDEN[int(r['changed_in_version_group_id'])])
    for campo in ('type_id', 'power', 'pp', 'accuracy', 'priority', 'effect_id', 'effect_chance'):
        for r in posteriores:
            if r[campo] != '':
                m[campo] = r[campo]
                break
    return m

def es_z(mid):
    m = moves[mid]
    return m['generation_id'] == '7' and m['pp'] == '1'

def es_max(mid):
    i = moves[mid]['identifier']
    return i.startswith('max-') or i.startswith('g-max-')

# ---------------------------------------------------------------- pokémon
pokemon = {r['id']: r for r in leer('pokemon')}
species = {r['id']: r for r in leer('pokemon_species')}
default_de_especie = {r['species_id']: r['id'] for r in pokemon.values() if r['is_default'] == '1'}
forms = leer('pokemon_forms')
forma_de_pokemon = {}
for f in forms:
    if f['is_default'] == '1':
        forma_de_pokemon[f['pokemon_id']] = f
pokemon_de_forma = {f['id']: f['pokemon_id'] for f in forms}

stats_act = collections.defaultdict(dict)
for r in leer('pokemon_stats'):
    stats_act[r['pokemon_id']][r['stat_id']] = int(r['base_stat'])
stats_pas = collections.defaultdict(lambda: collections.defaultdict(list))
for r in leer('pokemon_stats_past'):
    stats_pas[r['pokemon_id']][r['stat_id']].append((int(r['generation_id']), int(r['base_stat'])))

tipos_act = collections.defaultdict(list)
for r in sorted(leer('pokemon_types'), key=lambda r: int(r['slot'])):
    tipos_act[r['pokemon_id']].append(r['type_id'])
tipos_pas = collections.defaultdict(lambda: collections.defaultdict(list))
for r in leer('pokemon_types_past'):
    tipos_pas[r['pokemon_id']][int(r['generation_id'])].append((int(r['slot']), r['type_id']))

hab_act = collections.defaultdict(dict)
for r in leer('pokemon_abilities'):
    hab_act[r['pokemon_id']][r['slot']] = (r['ability_id'], r['is_hidden'] == '1')
hab_pas = collections.defaultdict(lambda: collections.defaultdict(list))
for r in leer('pokemon_abilities_past'):
    hab_pas[r['pokemon_id']][r['slot']].append((int(r['generation_id']), (r['ability_id'], r['is_hidden'] == '1')))
abilities = {r['id']: r for r in leer('abilities')}

STAT_CLAVE = {'1': 'ps', '2': 'ataque', '3': 'defensa', '4': 'at_esp', '5': 'def_esp', '6': 'velocidad', '9': 'especial'}
CRECIMIENTO = {'1': 'lento', '2': 'medio', '3': 'rapido', '4': 'parabolico', '5': 'erratico', '6': 'fluctuante'}

def stats_en_gen(pid, gen):
    claves = ['1', '2', '3', '9', '6'] if gen == 1 else ['1', '2', '3', '4', '5', '6']
    out = {}
    for s in claves:
        v = valor_pasado(stats_pas[pid].get(s, []), gen)
        if v is None:
            v = stats_act[pid].get(s)
        if v is None:
            huecos['stat_faltante'].add(f"{pokemon[pid]['identifier']}:{STAT_CLAVE[s]}")
        out[STAT_CLAVE[s]] = v
    return out

def tipos_en_gen(pid, gen):
    pas = tipos_pas[pid]
    cand = [g for g in pas if g >= gen]
    ids = [t for _, t in sorted(pas[min(cand)])] if cand else tipos_act[pid]
    return [TIPO_ID[t] for t in ids]

def habilidades_en_gen(pid, gen):
    slots = dict(hab_act[pid])
    for slot, lista in hab_pas[pid].items():
        v = valor_pasado(lista, gen)
        if v is not None:
            slots[slot] = v
    out = []
    for slot in sorted(slots):
        aid, oculta = slots[slot]
        if oculta and gen < 5:
            continue  # las habilidades ocultas existen desde la 5.ª generación
        if aid and int(abilities[aid]['generation_id']) <= gen:
            out.append({'id': abilities[aid]['identifier'], 'oculta': oculta})
    return out

# Aprendizaje por VG
METODO = {'1': 'nivel', '2': 'huevo', '6': 'huevo', '3': 'tutor', '4': 'maquinas'}
aprendizaje = collections.defaultdict(lambda: collections.defaultdict(lambda: collections.defaultdict(list)))
for r in leer('pokemon_moves'):
    met = METODO.get(r['pokemon_move_method_id'])
    if not met or int(r['move_id']) >= 10000:
        continue
    vg = int(r['version_group_id'])
    if met == 'nivel':
        aprendizaje[vg][r['pokemon_id']]['nivel'].append((int(r['level'] or 0), int(r['order'] or 0), r['move_id']))
    else:
        aprendizaje[vg][r['pokemon_id']][met].append(r['move_id'])
mov_vgs = collections.defaultdict(set)
for vg, d in aprendizaje.items():
    for pid, mets in d.items():
        for met, lista in mets.items():
            for x in lista:
                mov_vgs[x[2] if met == 'nivel' else x].add(vg)

machines = collections.defaultdict(list)
items = {r['id']: r for r in leer('items')}
for r in leer('machines'):
    machines[int(r['version_group_id'])].append(r)

def nombre_maquina(ident):
    for pre, es in (('tm', 'MT'), ('hm', 'MO'), ('tr', 'DT')):
        if ident.startswith(pre):
            return es + ident[len(pre):].upper()
    return ident.upper()

# Evoluciones
evos = collections.defaultdict(list)
for r in leer('pokemon_evolution'):
    evos[r['evolved_species_id']].append(r)
TRIGGER = {'1': 'subir_nivel', '2': 'intercambio', '3': 'usar_objeto', '4': 'muda'}
trig_ident = {r['id']: r['identifier'] for r in leer('evolution_triggers')}

def condiciones_evo(r, vg):
    c = {}
    if r['minimum_level']: c['nivel_minimo'] = int(r['minimum_level'])
    if r['trigger_item_id']: c['objeto'] = items[r['trigger_item_id']]['identifier']
    if r['held_item_id']: c['objeto_equipado'] = items[r['held_item_id']]['identifier']
    if r['time_of_day']: c['momento'] = {'day': 'dia', 'night': 'noche', 'dusk': 'atardecer'}.get(r['time_of_day'], r['time_of_day'])
    if r['minimum_happiness']:
        # PokeAPI da 160 (umbral de Gen 8+); en Gen 2-7 el umbral real era 220
        v = int(r['minimum_happiness'])
        c['amistad_minima'] = 220 if v == 160 and VG_GEN[vg] <= 7 else v
    if r['minimum_affection']: c['afecto_minimo'] = int(r['minimum_affection'])
    if r['minimum_beauty']: c['belleza_minima'] = int(r['minimum_beauty'])
    if r['known_move_id']: c['movimiento'] = moves[r['known_move_id']]['identifier']
    if r['known_move_type_id']: c['tipo_movimiento'] = TIPO_ID.get(r['known_move_type_id'])
    if r['location_id']: c['ubicacion'] = UBICACIONES_ES.get(loc_ident[r['location_id']]) or nombre(loc_es, loc_en, r['location_id'], 'ubicaciones', loc_ident[r['location_id']])
    if r['gender_id']: c['genero'] = {'1': 'hembra', '2': 'macho'}.get(r['gender_id'])
    if r['relative_physical_stats']: c['ataque_vs_defensa'] = {'1': 'mayor', '0': 'igual', '-1': 'menor'}[r['relative_physical_stats']]
    if r['party_species_id']: c['especie_en_equipo'] = species[r['party_species_id']]['identifier']
    if r['party_type_id']: c['tipo_en_equipo'] = TIPO_ID.get(r['party_type_id'])
    if r['trade_species_id']: c['intercambio_por'] = species[r['trade_species_id']]['identifier']
    if r['needs_overworld_rain'] == '1': c['lluvia'] = True
    if r['turn_upside_down'] == '1': c['consola_boca_abajo'] = True
    if r['near_special_rock'] == '1': c['cerca_de_roca'] = True
    if r['trigger_item_id'] == '' and r['evolution_trigger_id'] not in TRIGGER:
        c['detalle'] = trig_ident.get(r['evolution_trigger_id'], '')
    return c

def evoluciones_vg(vg, presentes):
    """Devuelve dict pid_origen -> lista de evoluciones válidas en vg."""
    out = collections.defaultdict(list)
    orden = VG_ORDEN[vg]
    for sp_dest, filas in evos.items():
        # Las filas de juegos de rama aparte (Let's Go, DBPR) solo valen para ese mismo juego
        validas = [r for r in filas if VG_ORDEN[int(r['version_group_id'])] <= orden
                   and (int(r['version_group_id']) not in (19, 23) or int(r['version_group_id']) == vg)]
        if not validas:
            continue
        # Por cada forma de destino, usar las filas del VG más reciente <= vg
        por_destino = collections.defaultdict(list)
        for r in validas:
            dest = pokemon_de_forma.get(r['evolved_pokemon_form_id']) if r['evolved_pokemon_form_id'] else default_de_especie[sp_dest]
            por_destino[(dest, r['required_pokemon_form_id'])].append(r)
        for (dest, req), filas_d in por_destino.items():
            ultimo = max(VG_ORDEN[int(r['version_group_id'])] for r in filas_d)
            for r in filas_d:
                if VG_ORDEN[int(r['version_group_id'])] != ultimo:
                    continue
                origen_sp = species[sp_dest]['evolves_from_species_id']
                origen = pokemon_de_forma.get(req) if req else default_de_especie.get(origen_sp)
                if origen in presentes and dest in presentes:
                    if r['location_id']:
                        huecos['evolucion_por_ubicacion_revisar'].add(f"{vg}:{pokemon[dest]['identifier']}")
                    out[origen].append({
                        'a': pokemon[dest]['identifier'],
                        'metodo': TRIGGER.get(r['evolution_trigger_id'], 'otro'),
                        'condiciones': condiciones_evo(r, vg),
                    })
    return out

def tipo_forma(ident, f):
    if f and f['is_mega'] == '1': return 'mega'
    if ident.endswith('-gmax'): return 'gigamax'
    if '-primal' in ident: return 'primigenia'
    if re.search(r'-(alola|galar|hisui|paldea)(-|$)', ident) and not ident.endswith('-cap'): return 'regional'
    return 'alternativa'

# v1.80 (petición del usuario): las formas regionales, solo con la región, y en español los nombres que PokeAPI no trae (WikiDex)
REGION = {'alola': 'Alola', 'galar': 'Galar', 'hisui': 'Hisui', 'paldea': 'Paldea'}
FORMAS_ES = {'Gigantamax Form': 'Gigamax', 'White-Striped Form': 'Forma Raya Blanca', 'Female': 'Hembra', 'Origin Forme': 'Forma Origen', 'Therian Forme': 'Forma Tótem',
    'Family of Three': 'Familia de Tres', 'Blue Plumage': 'Plumaje Azul', 'Yellow Plumage': 'Plumaje Amarillo', 'White Plumage': 'Plumaje Blanco', 'Hero Form': 'Forma Heroica',
    'Droopy Form': 'Forma Lánguida', 'Stretchy Form': 'Forma Recta', 'Three-Segment Form': 'Forma Trinodular', 'Roaming Form': 'Forma Andante', 'own-tempo': 'Ritmo Propio',
    'battle-bond': 'Fuerte Afecto', 'starter': 'Inicial', 'Forma teracristal': 'Forma Teracristal', 'Forma astral': 'Forma Astral'}
# v1.82 (petición del usuario): copias exactas de otra, con el mismo nombre y sin dibujo propio. Los modos de Koraidon y Miraidon son para montar o moverse por
# el mapa, no para combatir; Minior con la coraza puesta es igual sea cual sea su núcleo (los núcleos sí se quedan)
REPETIDAS = re.compile(r'^(koraidon|miraidon)-.+|^minior-(orange|yellow|green|blue|indigo|violet)-meteor$')
FORMAS_ID = {'zygarde-10-power-construct': 'Forma 10%, Agrupamiento', 'zygarde-50-power-construct': 'Forma 50%, Agrupamiento', 'tauros-paldea-combat-breed': 'Paldea Combatiente', 'tauros-paldea-blaze-breed': 'Paldea Ardiente', 'tauros-paldea-aqua-breed': 'Paldea Acuática', 'darmanitan-galar-zen': 'Galar, Modo Daruma',
    'urshifu-rapid-strike-gmax': 'Estilo Fluido Gigamax', 'toxtricity-low-key-gmax': 'Forma Grave Gigamax'}
UBICACIONES_ES = {'chargestone-cave': 'Cueva Electrorroca', 'dusty-bowl': 'Cuenca Polvorienta', 'eterna-forest': 'Bosque Vetusto', 'mt-coronet': 'Monte Corona', 'pinwheel-forest': 'Bosque Azulejo',
    'sinnoh-route-217': 'Ruta 217', 'twist-mountain': 'Monte Tuerca'}

def nombre_pokemon(pid):
    p = pokemon[pid]
    base = nombre(esp_es, esp_en, p['species_id'], 'especies', p['identifier'])
    if p['is_default'] == '1':
        return base
    f = forma_de_pokemon.get(pid)
    if f:
        fn = forma_es.get(f['id'])
        if not fn:
            fn = forma_en.get(f['id']) or f['form_identifier']
            if fn not in FORMAS_ES: huecos['nombre_es_formas'].add(p['identifier'])
        m = re.search(r'-(alola|galar|hisui|paldea)(-|$)', p['identifier'])
        if p['identifier'] in FORMAS_ID: fn = FORMAS_ID[p['identifier']]
        elif m and not p['identifier'].endswith('-cap'): fn = REGION[m[1]]
        else: fn = FORMAS_ES.get(fn, fn)
        if fn:
            # 'Mega-Venusaur', 'Rotom Lavado' ya incluyen el nombre de la especie
            return fn if base in fn else f'{base} ({fn})'
    return base

# ---------------------------------------------------------------- paquete completo de un VG
def pokemon_en_vg(vg, r):
    # Las formas totem son exclusivas de NPC: fuera
    presentes = {pid for pid in aprendizaje[vg] if '-totem' not in pokemon[pid]['identifier'] and not REPETIDAS.match(pokemon[pid]['identifier'])}
    gen = VG_GEN[vg]
    for f in forms:
        pid = f['pokemon_id']
        if f['is_battle_only'] != '1' or pid in presentes or '-totem' in pokemon[pid]['identifier'] or REPETIDAS.match(pokemon[pid]['identifier']):
            continue
        if VG_ORDEN[int(f['introduced_in_version_group_id'])] > VG_ORDEN[vg]:
            continue
        base = default_de_especie[pokemon[pid]['species_id']]
        if base not in presentes:
            continue
        tf = tipo_forma(pokemon[pid]['identifier'], f)
        if tf == 'mega' and not r['megaevolucion']: continue
        if tf == 'gigamax' and not r['dinamax']: continue
        if tf == 'primigenia' and not r['megaevolucion']: continue
        if pokemon[pid]['identifier'] == 'necrozma-ultra' and not r['movimientos_z']: continue
        presentes.add(pid)
    return presentes

def paquete_completo(vg, ident, nom):
    gen = VG_GEN[vg]
    r = reglas(vg)
    tipos, tabla = tipos_de_gen(gen)
    tipos_validos = {t['id'] for t in tipos}
    presentes = pokemon_en_vg(vg, r)
    evo = evoluciones_vg(vg, presentes)

    # Movimientos del juego
    maq = machines.get(vg, [])
    mids = set()
    for pid in presentes:
        for met, lista in aprendizaje[vg].get(pid, {}).items():
            mids.update(x[2] if met == 'nivel' else x for x in lista)
    mids.update(m['move_id'] for m in maq)
    mids.add('165')  # Forcejeo
    if gen <= 7 and vg != 19:
        for mid, m in moves.items():
            if int(m['generation_id']) <= gen and not es_z(mid) and not es_max(mid) and not (mov_vgs[mid] and mov_vgs[mid] <= {19}):
                mids.add(mid)
    if r['movimientos_z']:
        mids.update(mid for mid in moves if es_z(mid))
    if r['dinamax']:
        mids.update(mid for mid in moves if es_max(mid))
    mids = {m for m in mids if int(moves[m]['generation_id']) <= gen}

    movimientos = []
    for mid in sorted(mids, key=int):
        m = mov_en_vg(mid, vg)
        tipo = TIPO_ID.get(m['type_id'])
        if tipo not in tipos_validos:
            huecos['movimiento_tipo_no_valido'].add(f"{ident}:{m['identifier']}")
            continue
        clase = CLASE.get(m['damage_class_id'])
        if gen <= 3:
            categoria = 'estado' if clase == 'estado' else None
        else:
            categoria = clase
        mt = meta.get(mid, {})
        efecto = None
        if mt.get('meta_ailment_id') in AILMENT:
            prob = entero(m['effect_chance']) or (100 if clase == 'estado' else None)
            efecto = {'codigo': AILMENT[mt['meta_ailment_id']], 'probabilidad': prob}
        elif mt.get('flinch_chance') not in (None, '', '0'):
            efecto = {'codigo': 'amedrentar', 'probabilidad': entero(m['effect_chance']) or entero(mt['flinch_chance'])}
        movimientos.append({
            'id': m['identifier'],
            'nombre': nombre(mov_es, mov_en, mid, 'movimientos', m['identifier']),
            'tipo': tipo,
            'categoria': categoria,
            'potencia': entero(m['power']),
            'precision': entero(m['accuracy']),
            'pp': entero(m['pp']),
            'prioridad': entero(m['priority']) or 0,
            'efecto': efecto,
            **campos_desc(*descripcion(mov_txt, mid, vg, cambios_mov(mid, m['effect_id']))),
        })
    mov_ids = {m['id'] for m in movimientos}
    id_mov = {mid: moves[mid]['identifier'] for mid in mids}

    especies_out, hab_usadas = [], set()
    for pid in sorted(presentes, key=lambda p: (int(pokemon[p]['species_id']), int(p))):
        p = pokemon[pid]; sp = species[p['species_id']]
        ap = aprendizaje[vg].get(pid, {})
        nivel = sorted(ap.get('nivel', []))
        def lista(met):
            return sorted({id_mov[x] for x in ap.get(met, []) if x in id_mov and id_mov[x] in mov_ids})
        e = {
            'id': p['identifier'],
            'numero': int(p['species_id']),
            'nombre': nombre_pokemon(pid),
            'tipos': tipos_en_gen(pid, gen),
            'stats': stats_en_gen(pid, gen),
            'habilidades': habilidades_en_gen(pid, gen) if r['habilidades'] else [],
            'crecimiento': CRECIMIENTO[sp['growth_rate_id']],
            'ratio_captura': int(sp['capture_rate']),
            'evoluciones': evo.get(pid, []),
            'aprendizaje': {
                'nivel': [[lv, id_mov[x]] for lv, _, x in nivel if x in id_mov and id_mov[x] in mov_ids],
                'maquinas': lista('maquinas'),
                'huevo': lista('huevo'),
                'tutor': lista('tutor'),
            },
        }
        if r['genero']:
            e['ratio_hembra'] = None if sp['gender_rate'] == '-1' else int(sp['gender_rate']) / 8
        if p['is_default'] != '1':
            base_id = default_de_especie[p['species_id']]
            # Si la forma base no está en el juego (Deoxys en Esmeralda), la forma no apunta a ella
            e['forma_de'] = pokemon[base_id]['identifier'] if base_id in presentes else None
            e['tipo_forma'] = tipo_forma(p['identifier'], forma_de_pokemon.get(pid))
            e['requiere_objeto'] = None
            if not ap:
                huecos['forma_sin_aprendizaje_propio'].add(f"{ident}:{p['identifier']}")
        if any(t not in tipos_validos for t in e['tipos']):
            huecos['especie_tipo_no_valido'].add(f"{ident}:{p['identifier']}")
        hab_usadas.update(h['id'] for h in e['habilidades'])
        especies_out.append(e)

    hab_out = []
    if r['habilidades']:
        for aid, a in sorted(abilities.items(), key=lambda t: int(t[0])):
            if a['identifier'] in hab_usadas:
                hab_out.append({'id': a['identifier'], 'nombre': nombre(hab_es, hab_en, aid, 'habilidades', a['identifier']),
                                **campos_desc(*descripcion(hab_txt, aid, vg, hab_cambios.get(aid, [])))})

    nat_out = []
    if r['naturalezas']:
        for n in leer('natures'):
            nat_out.append({'id': n['identifier'], 'nombre': nombre(nat_es, nat_en, n['id'], 'naturalezas', n['identifier']),
                            'sube': None if n['increased_stat_id'] == n['decreased_stat_id'] else STAT_CLAVE[n['increased_stat_id']],
                            'baja': None if n['increased_stat_id'] == n['decreased_stat_id'] else STAT_CLAVE[n['decreased_stat_id']]})

    cats = {r2['id']: r2['identifier'] for r2 in leer('item_categories')}
    obj_gen = {r2['item_id'] for r2 in leer('item_game_indices') if int(r2['generation_id']) == gen}
    obj_out = []
    for iid in sorted(obj_gen, key=int):
        it = items[iid]
        obj_out.append({'id': it['identifier'], 'nombre': nombre(obj_es, obj_en, iid, 'objetos', it['identifier']),
                        'categoria': cats.get(it['category_id']), **campos_desc(*descripcion(obj_txt, iid, vg))})

    maq_out = []
    for m in sorted(maq, key=lambda m: (items[m['item_id']]['identifier'][:2], int(m['machine_number']))):
        if moves.get(m['move_id']) and moves[m['move_id']]['identifier'] in mov_ids:
            ii = items[m['item_id']]['identifier']
            maq_out.append({'id': ii, 'nombre': nombre_maquina(ii), 'movimiento': moves[m['move_id']]['identifier']})

    return {
        'manifiesto': {'id': ident, 'nombre': nom, 'version': '1.0.0', 'formato': FORMATO, 'extiende': None,
                       'autor': 'Generado desde PokeAPI', 'notas': 'Datos oficiales. Ver huecos.json.'},
        'reglas': r,
        'tipos': tipos,
        'tabla_tipos': tabla,
        'especies': especies_out,
        'movimientos': movimientos,
        'habilidades': hab_out,
        'naturalezas': nat_out,
        'objetos': obj_out,
        'maquinas': maq_out,
    }

# ---------------------------------------------------------------- herencia
SECCIONES = ['tipos', 'especies', 'movimientos', 'habilidades', 'naturalezas', 'objetos', 'maquinas']

def diff_obj(a, b):
    """Campos de b que difieren de a (objetos se comparan recursivamente, listas enteras)."""
    out = {}
    for k, v in b.items():
        if k not in a:
            out[k] = v
        elif isinstance(v, dict) and isinstance(a[k], dict) and v and a[k]:
            d = diff_obj(a[k], v)
            if d: out[k] = d
        elif v != a[k]:
            out[k] = v
    return out

def diff_paquete(base, hijo):
    out = {'manifiesto': dict(hijo['manifiesto'], extiende=base['manifiesto']['id'])}
    d = diff_obj(base['reglas'], hijo['reglas'])
    if d: out['reglas'] = d
    tabla = {}
    for a in set(base['tabla_tipos']) | set(hijo['tabla_tipos']):
        ba, ha = base['tabla_tipos'].get(a, {}), hijo['tabla_tipos'].get(a, {})
        for dd in set(ba) | set(ha):
            if ba.get(dd, 1) != ha.get(dd, 1):
                tabla.setdefault(a, {})[dd] = ha.get(dd, 1)
    if tabla: out['tabla_tipos'] = tabla
    eliminar = {}
    for s in SECCIONES:
        bmap = {e['id']: e for e in base[s]}
        hmap = {e['id']: e for e in hijo[s]}
        cambios = []
        for e in hijo[s]:
            if e['id'] not in bmap:
                cambios.append(e)
            else:
                d = diff_obj(bmap[e['id']], e)
                if d: cambios.append(dict(id=e['id'], **d))
        if cambios: out[s] = cambios
        borr = [i for i in bmap if i not in hmap]
        if borr: eliminar[s] = borr
    if eliminar: out['eliminar'] = eliminar
    return out

def merge_obj(a, b):
    out = copy.deepcopy(a)
    for k, v in b.items():
        if isinstance(v, dict) and isinstance(out.get(k), dict) and v:
            out[k] = merge_obj(out[k], v)
        else:
            out[k] = copy.deepcopy(v)
    return out

def resolver(base, hijo):
    """Implementación de referencia de las reglas de herencia (la app hará lo mismo)."""
    out = {'manifiesto': hijo['manifiesto'], 'reglas': merge_obj(base['reglas'], hijo.get('reglas', {}))}
    tabla = merge_obj(base['tabla_tipos'], hijo.get('tabla_tipos', {}))
    out['tabla_tipos'] = {a: {d: v for d, v in fila.items() if v != 1} for a, fila in tabla.items()}
    out['tabla_tipos'] = {a: f for a, f in out['tabla_tipos'].items() if f}
    elim = hijo.get('eliminar', {})
    for s in SECCIONES:
        orden = [e['id'] for e in base[s] if e['id'] not in set(elim.get(s, []))]
        m = {e['id']: e for e in base[s]}
        for e in hijo.get(s, []):
            if e['id'] in m:
                m[e['id']] = merge_obj(m[e['id']], e)
            else:
                m[e['id']] = e
                orden.append(e['id'])
        out[s] = [m[i] for i in orden]
    return out

def normalizar(p):
    q = {k: v for k, v in p.items() if k != 'manifiesto'}
    for s in SECCIONES:
        q[s] = sorted(q[s], key=lambda e: e['id'])
    return json.dumps(q, sort_keys=True, ensure_ascii=False)

# ---------------------------------------------------------------- validación
def validar(p):
    errores = []
    tipos = {t['id'] for t in p['tipos']}
    movs = {m['id'] for m in p['movimientos']}
    esp = {e['id'] for e in p['especies']}
    habs = {h['id'] for h in p['habilidades']}
    stats = set(p['reglas']['stats'])
    for a, fila in p['tabla_tipos'].items():
        for d in fila:
            if a not in tipos or d not in tipos: errores.append(f'tabla: {a}->{d}')
    for m in p['movimientos']:
        if m['tipo'] not in tipos: errores.append(f"mov {m['id']}: tipo {m['tipo']}")
    for e in p['especies']:
        if set(e['stats']) != stats: errores.append(f"{e['id']}: stats {sorted(e['stats'])}")
        if any(v is None for v in e['stats'].values()): errores.append(f"{e['id']}: stat nulo")
        for t in e['tipos']:
            if t not in tipos: errores.append(f"{e['id']}: tipo {t}")
        for h in e['habilidades']:
            if h['id'] not in habs: errores.append(f"{e['id']}: habilidad {h['id']}")
        for ev in e['evoluciones']:
            if ev['a'] not in esp: errores.append(f"{e['id']}: evoluciona a {ev['a']}")
        for lv, mv in e['aprendizaje']['nivel']:
            if mv not in movs: errores.append(f"{e['id']}: mov {mv}")
        for met in ('maquinas', 'huevo', 'tutor'):
            for mv in e['aprendizaje'][met]:
                if mv not in movs: errores.append(f"{e['id']}: mov {mv}")
        if e.get('forma_de') and e['forma_de'] not in esp: errores.append(f"{e['id']}: forma_de {e['forma_de']}")
    for mq in p['maquinas']:
        if mq['movimiento'] not in movs: errores.append(f"maquina {mq['id']}")
    return errores

# ---------------------------------------------------------------- main
os.makedirs(OUT_DIR, exist_ok=True)
completos, informe = {}, []
base_gen = {}
for vg, ident, nom in JUEGOS:
    full = paquete_completo(vg, ident, nom)
    errs = validar(full)
    gen = VG_GEN[vg]
    salida, modo = full, 'completo'
    if gen in base_gen:
        base = completos[base_gen[gen]]
        d = diff_paquete(base, full)
        if len(json.dumps(d, ensure_ascii=False)) < 0.5 * len(json.dumps(full, ensure_ascii=False)):
            if normalizar(resolver(base, d)) != normalizar(full):
                errs.append('ERROR: el diff resuelto no coincide con el paquete completo')
            else:
                salida, modo = d, 'extiende ' + base['manifiesto']['id']
    else:
        base_gen[gen] = ident
    completos[ident] = full
    with open(os.path.join(OUT_DIR, ident + '.json'), 'w', encoding='utf-8') as f:
        json.dump(salida, f, ensure_ascii=False, separators=(',', ':'))
    informe.append({'paquete': ident, 'modo': modo, 'especies': len(full['especies']),
                    'movimientos': len(full['movimientos']), 'habilidades': len(full['habilidades']),
                    'objetos': len(full['objetos']), 'maquinas': len(full['maquinas']),
                    'kb': round(os.path.getsize(os.path.join(OUT_DIR, ident + '.json')) / 1024), 'errores': errs[:20],
                    'n_errores': len(errs)})

with open(os.path.join(OUT_DIR, 'huecos.json'), 'w', encoding='utf-8') as f:
    json.dump({k: sorted(v) for k, v in sorted(huecos.items())}, f, ensure_ascii=False, indent=1)
with open(os.path.join(OUT_DIR, 'informe.json'), 'w', encoding='utf-8') as f:
    json.dump(informe, f, ensure_ascii=False, indent=1)
for i in informe:
    print(i['paquete'], i['modo'], i['especies'], i['movimientos'], i['habilidades'], i['objetos'], i['maquinas'], f"{i['kb']}KB", 'errores:', i['n_errores'], i['errores'][:3])
print({k: len(v) for k, v in huecos.items()})
