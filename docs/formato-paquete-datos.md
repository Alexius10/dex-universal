# Formato de paquete de datos — v0.5

App de apoyo al jugador universal (PWA). Este documento define el "contrato" de datos: la app no contiene datos de juego en el código; todo se lee de paquetes.

## 0. Decisiones confirmadas

- Plataforma: web instalable (PWA).
- App universal (Gen 1-9). Paquetes oficiales **uno por juego**.
- Nombres visibles: oficiales en español **actuales**, también en juegos antiguos.
- Herencia: un paquete hijo que modifica una lista la **reemplaza entera**.
- Formato JSON (decisión de Claude, reversible).
- Saga Leyendas (Arceus, Z-A) fuera de la primera fase (decisión de Claude, reversible).
- IDs internos = identificadores de PokeAPI en inglés (`flamethrower`, `fire`, `cyndaquil`). Son estables, únicos y coinciden con la mayoría de documentación de hacks (decisión de Claude, reversible). El nombre en español va en `nombre`.
- Paquete base de cada generación = su primer juego, completo. Los demás juegos de la generación lo extienden si el diff ocupa menos de la mitad; si no, son completos.

## 1. Principios

1. **Todo es dato.** Especies, tipos, tabla de tipos, movimientos, habilidades, naturalezas, objetos, máquinas y reglas vienen del paquete.
2. **Herencia.** Un paquete puede extender a otro y declarar solo diferencias.
3. **IDs estables separados del nombre.**
4. **Las reglas activan o desactivan partes de la app.**
5. **No se inventan datos.** Si falta un dato, se deja vacío y se registra en `huecos.json`.

## 2. Estructura (un archivo .json por paquete)

```json
{
  "manifiesto": {}, "reglas": {},
  "tipos": [], "tabla_tipos": {},
  "especies": [], "movimientos": [], "habilidades": [],
  "naturalezas": [], "objetos": [], "maquinas": [],
  "eliminar": {}
}
```

Las secciones son listas de entidades con `id`, salvo `manifiesto`, `reglas`, `tabla_tipos` y `eliminar`.

## 3. manifiesto

`id`, `nombre`, `version`, `formato` (`0.5`), `extiende` (id del base o null), `autor`, `notas`.

## 4. reglas

| Campo | Valores |
|---|---|
| `motor` | `gen1` … `gen9` |
| `stats` | Gen 1: `ps, ataque, defensa, especial, velocidad`. Gen 2+: `ps, ataque, defensa, at_esp, def_esp, velocidad` |
| `categoria_dano` | `por_tipo` (Gen 1-3) / `por_movimiento` (Gen 4+) |
| `variacion_individual` | `dv` / `iv` |
| `esfuerzo` | `stat_exp` / `ev` |
| `habilidades`, `naturalezas`, `objetos_equipables`, `genero` | true/false |
| `megaevolucion`, `movimientos_z`, `dinamax`, `teracristalizacion` | true/false |

## 5. tipos y tabla_tipos

```json
"tipos": [ { "id": "fire", "nombre": "Fuego", "categoria": "especial" } ],
"tabla_tipos": { "fire": { "grass": 2, "water": 0.5 } }
```

- `categoria` solo aparece si `categoria_dano = por_tipo`.
- `tabla_tipos[atacante][defensor]`, solo valores distintos de 1.
- El tipo `unknown` (???) existe en Gen 2-4 (lo usa Maldición).

## 6. especies

```json
{
  "id": "cyndaquil", "numero": 155, "nombre": "Cyndaquil",
  "tipos": ["fire"],
  "stats": { "ps": 39, "ataque": 52, "defensa": 43, "at_esp": 60, "def_esp": 50, "velocidad": 65 },
  "habilidades": [ { "id": "blaze", "oculta": false } ],
  "crecimiento": "parabolico", "ratio_captura": 45, "ratio_hembra": 0.125,
  "evoluciones": [ { "a": "quilava", "metodo": "subir_nivel", "condiciones": { "nivel_minimo": 14 } } ],
  "aprendizaje": { "nivel": [[1, "tackle"], [46, "flamethrower"]], "maquinas": [], "huevo": [], "tutor": [] }
}
```

- `crecimiento`: `lento`, `medio`, `rapido`, `parabolico`, `erratico`, `fluctuante`.
- `ratio_hembra`: 0-1, `null` = sin género. Solo si `reglas.genero`.
- `evoluciones.metodo`: `subir_nivel`, `intercambio`, `usar_objeto`, `muda`, `otro`.
- `evoluciones.condiciones` (todas opcionales): `nivel_minimo`, `objeto`, `objeto_equipado`, `momento` (`dia`/`noche`/`atardecer`), `amistad_minima`, `afecto_minimo`, `belleza_minima`, `movimiento`, `tipo_movimiento`, `ubicacion`, `genero`, `ataque_vs_defensa`, `especie_en_equipo`, `tipo_en_equipo`, `intercambio_por`, `lluvia`, `consola_boca_abajo`, `cerca_de_roca`, `detalle`.
- `aprendizaje.nivel`: nivel 0 = se aprende al evolucionar (Gen 7+).
- Formas: `forma_de` (id de la forma base, o `null` si la base no está en el juego), `tipo_forma` (`regional`, `alternativa`, `mega`, `gigamax`, `primigenia`), `requiere_objeto`. Los paquetes extraídos de una ROM añaden `indice_forma` (número de forma que usa el juego en sus partidas) para identificar la forma de cada Pokémon del .sav. Si una forma tiene el aprendizaje vacío, la app usa el de su forma base.

## 7. movimientos

```json
{ "id": "flamethrower", "nombre": "Lanzallamas", "tipo": "fire", "categoria": null,
  "potencia": 95, "precision": 100, "pp": 15, "prioridad": 0,
  "efecto": { "codigo": "quemar", "probabilidad": 10 }, "descripcion": "" }
```

- `categoria`: `fisico` / `especial` / `estado`; `null` = se deduce del tipo.
- `efecto.codigo` (provisional): `quemar`, `paralizar`, `dormir`, `congelar`, `envenenar`, `confundir`, `amedrentar`. Se cerrará el catálogo con la calculadora de daño.
- `descripcion`: texto del propio juego. Si ese juego no tiene texto en español (Gen 1-5), se usa el del juego posterior más cercano que lo tenga.
- `descripcion_de`: id del juego del que procede el texto, o `null` si es del propio juego.
- `descripcion_cambio`: `true` si el movimiento (o su efecto) cambió entre ambos juegos según los registros de cambios de PokeAPI; la app avisa de que el texto puede no corresponder.
- Los tres campos están siempre presentes (la herencia no puede borrar claves). Al reescribir la descripción en el editor, `descripcion_de` pasa a `null`.

## 8. habilidades, naturalezas, objetos, maquinas

- Habilidad: `id`, `nombre`, `descripcion`, `descripcion_de`, `descripcion_cambio` (mismas reglas que los movimientos).
- Naturaleza: `id`, `nombre`, `sube`, `baja` (`null` en las neutras).
- Objeto: `id`, `nombre`, `categoria`, `descripcion`, `descripcion_de`, `descripcion_cambio` (sin registro de cambios: siempre `false`).
- Máquina: `id` (`tm01`, `hm01`, `tr01`), `nombre` (`MT01`, `MO01`, `DT01`), `movimiento`.

## 9. Herencia

1. Entidades se combinan por `id`.
2. Los objetos se combinan campo a campo, recursivamente (`stats`, `aprendizaje`, `reglas`, `tabla_tipos`).
3. Las listas se reemplazan enteras.
4. En `tabla_tipos`, un valor 1 en el hijo anula la celda del base.
5. `eliminar: { "especies": [...], ... }` borra entidades del base.
6. Entidades con `id` nuevo se añaden.

## 10. Validación al cargar

Referencias existentes (tipos, movimientos, habilidades, evoluciones, `forma_de`, máquinas) y stats coherentes con `reglas.stats`. Errores bloqueantes vs. avisos.

## 11. Fuera de esta versión

Encuentros por ruta, entrenadores, catálogo completo de efectos, sprites, importación desde .sav, extracción desde ROM.
