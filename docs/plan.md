# Dex Universal — plan (29-11-2026)

## Objetivo (corregido el 29-11-2026)
Una sola app web que une los dos proyectos:
1. **Editor de partidas (.sav) universal, estilo PKHeX**, que funcione con ROM hacks (Renegade Platinum, Blaze Black, etc.) usando los datos del propio hack. **Es el producto principal.**
2. **Modificación de ROMs** (randomizar, subir dificultad, Nuzlocke, cambiar Pokémon, movimientos, evoluciones…) de Gen 1 a 9, añadiendo juegos base uno a uno.

La consulta de datos (Pokédex, tipos, movimientos) y el editor de paquetes hechos en v0.1-v0.4 son herramientas secundarias de apoyo, no el producto.

## Error de enfoque reconocido
El usuario pidió desde el principio algo "muy parecido a PKHeX" (editor de .sav). Claude lo interpretó como app de consulta y movió la edición de partidas al segundo proyecto. Corregido el 29-11-2026.

## Arquitectura
- **Paquete de datos** (formato v0.5, docs/formato-paquete-datos.md): describe los datos de un juego o hack. Es el puente entre todos los módulos.
- **Lector de ROM por juego base**: extrae del ROM del hack especies, stats, tipos, movimientos, aprendizaje, evoluciones, habilidades y nombres, y genera el paquete. Así la app se adapta a cada hack sin programarlo a mano.
- **Editor de .sav por juego base**: el formato del .sav depende del juego base, no del hack. Valida contra el paquete del hack.
- **Escritor de ROM por juego base** (módulo ROM, más adelante).

## Reglas
- La app nunca incluye ni descarga ROMs; cada usuario carga la suya y todo se procesa en su dispositivo.
- Al escribir una ROM o un .sav se genera siempre un archivo nuevo; el original no se toca.
- Cada función indica qué modifica (solo la app / la ROM / la partida) y con qué juegos base es compatible.
- Límite conocido: hacks con motores ampliados (p. ej. algunos de GBA) pueden cambiar la estructura del .sav y requieren soporte específico; se comprueba hack a hack.
- Gen 8-9 (Switch, partidas cifradas, casi sin hacks de dificultad): al final.

## Orden
1. **Juego base Negro/Blanco (Gen 5)** — decisión del usuario 29-11-2026 (Blaze Black, Volt White…).
   1. Lector de ROM de Negro/Blanco → paquete del hack.
   2. Editor de .sav de Negro/Blanco: equipo y cajas (especie, nivel/experiencia, naturaleza, IVs/EVs, movimientos, habilidad, objeto, mote, variocolor), mochila, dinero, medallas.
2. Más juegos base (por decidir).
3. Módulo ROM.

## Hecho
- v0.5 (29-11-2026): lector de ROM de Negro/Blanco (datos del hack, incluidas formas) y lector de .sav (entrenador, equipo, cajas, ficha con validación). Probado con la ROM y partida del usuario: el ROM es un hack (cambios tipo Blaze Black, en español; la cabecera dice IRBO); las estadísticas recalculadas con los datos del hack coinciden con las guardadas en los 6 del equipo; 39 Pokémon en cajas, todas las sumas correctas.
- v0.6 (29-11-2026): edición de partidas (nivel, naturaleza, habilidad, objeto, movimientos, IV, EV, mote) y descarga de .sav nuevo. Verificado con un validador independiente en Python (sumas CRC16 de bloques y tabla, copia de respaldo, PK5). Pendiente: prueba del usuario en emulador.
- v0.7 (29-11-2026): mochila y dinero. El usuario no quiere editar medallas. Siguiente: cambiar especie y variocolor, crear Pokémon.
- v0.8 (29-11-2026): cambiar especie, género y variocolor; crear Pokémon (plantilla: un Pokémon del propio entrenador, para conservar idioma, juego y lugar de captura). Probado por el usuario en emulador (29-11-2026): la partida carga y los cambios aparecen, sin fallos detectados.
- v0.9 (29-11-2026): movimientos huevo (a/1/2/3) y lista de MT/MO desde el ARM9 de la ROM; movimiento de forma de Rotom. Comprobado con la ROM del usuario: MT iguales a las oficiales, huevo iguales salvo Placaje Eléctrico de Pichu (crianza especial).
- Pendiente en el lector: tutores especiales de BW (Cometa Draco, Votos, etc.) y tabla de tipos (se usa la oficial).

## Ampliación a todas las generaciones (decisión del usuario 29-11-2026)
Antes de seguir con otras funciones, la app debe funcionar con todos los juegos base. Orden acordado (por hacks disponibles):
1. Negro 2 / Blanco 2
2. Platino / HeartGold / SoulSilver (y Diamante/Perla)
3. Rojo Fuego / Esmeralda (y Rubí/Zafiro); hacks con motor ampliado (Radical Red, Unbound…) requieren soporte específico
4. Gen 1-2 (Rojo/Azul/Amarillo, Oro/Plata/Cristal)
5. Gen 6-7 (solo ROMs ya descifradas)
6. Switch (Gen 8-9): solo partidas, con los datos oficiales; Claude no ayuda a descifrar juegos de Switch
Cada familia: lector de ROM -> paquete, lector/escritor de .sav, edición, mochila, crear Pokémon, marcas de cambios. El usuario aportará ROM y partida reales de cada juego base para probar.

## Pruebas
El usuario tiene ROM y .sav del hack que juega para probar con datos reales.
