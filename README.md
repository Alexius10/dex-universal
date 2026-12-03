# Fragua · Hacks y partidas de Pokémon (antes Dex Universal)

App web instalable (PWA) para **editar partidas (.sav) de Pokémon, incluidas las de ROM hacks**, usando los datos del propio hack (que la app lee de la ROM). Incluye consulta de datos y editor de paquetes, y en el futuro modificación de ROMs. Todos los datos de juego vienen de **paquetes JSON**, no del código. Ver `docs/` y el plan en el proyecto.

Juegos base compatibles con el editor de partidas: **Pokémon Negro / Blanco** (lectura y edición). Los archivos del usuario (ROM y .sav) se procesan solo en su dispositivo; este repositorio no contiene ROMs.

Proyecto de fans sin ánimo de lucro. No está afiliado a Nintendo, Game Freak ni The Pokémon Company.

## Estructura

| Carpeta | Contenido |
|---|---|
| `app/` | La app (Svelte 5 + Vite + vite-plugin-pwa). Los paquetes oficiales están en `app/public/paquetes/`. |
| `generador/` | Scripts que generan los paquetes oficiales y la tabla de índices de Gen 5 (`app/public/mapas/gen5.json`) desde los CSV de [PokeAPI](https://github.com/PokeAPI/pokeapi), más el informe de datos que faltan (`huecos.json`). |
| `docs/` | Especificación del formato de paquete. |

## Desarrollo

```bash
cd app
npm install
npm run dev      # servidor local
npm run build    # genera app/dist
```

## Regenerar los paquetes oficiales

```bash
git clone --depth 1 https://github.com/PokeAPI/pokeapi.git /tmp/pokeapi
python3 generador/generar_paquetes.py /tmp/pokeapi/data/v2/csv /tmp/paquetes
cp /tmp/paquetes/*.json app/public/paquetes/ && rm app/public/paquetes/{huecos,informe}.json
```

`app/public/paquetes/indice.json` lista los paquetes que muestra la app.

## Publicación

Cada push a `main` construye la app y la publica en GitHub Pages (`.github/workflows/deploy.yml`).

## Versiones

- v0.1: Pokédex, movimientos, tabla de tipos, importar paquetes.
- v0.2: editor de hacks (especies, movimientos, tabla de tipos), exportar JSON.
- v0.3: descripciones en todos los juegos (texto del juego posterior más cercano cuando falta en español, con aviso si la mecánica cambió).
- v0.28: la app pasa a llamarse **Fragua** (subtítulo «Hacks y partidas de Pokémon»), con logo nuevo (llama con lente): icono de la app, icono para la pantalla de inicio (adaptable en Android y para iPhone), pestaña del navegador y cabecera. Se quita una fuente antigua que se descargaba sin usarse. Los datos guardados no cambian.
- v0.29: **Pokémon salvajes de Cristal** en «Hack»: hierba y cuevas (mañana, día y noche), Surf, enjambres, pesca (Caña Vieja, Buena y Supercaña, con los Pokémon que dependen de la hora) y Cabezazo y Golpe Roca, con los nombres de los lugares leídos de la ROM. Se leen y se escriben en la ROM; las tablas se localizan por su estructura y se ha comprobado que son las que usa el código del juego. Los hacks de Cristal creados antes se actualizan solos si la ROM está guardada en el dispositivo (si no, la app la pide una vez); los cambios hechos se conservan. Oro y Plata todavía no.
- v0.30: **Entrenadores de Cristal** en «Hack»: los 541 entrenadores con su clase y nombre; se cambia cada Pokémon (especie, nivel, objeto y 4 movimientos) y el tamaño del equipo (de 1 a 6). Los equipos comparten un espacio fijo de la ROM: la app muestra cuánto queda (1372 bytes libres en la ROM española) y no escribe nada si no cabe. En Cristal no hay combates dobles, así que esas opciones no se muestran.
- v0.31: **Dificultad automática** para Cristal (en «Hack» › Entrenadores): sube los niveles de todos los entrenadores un % a elegir (máximo 100), evoluciona por nivel a los que ya deberían haber evolucionado y refuerza a los jefes (líderes, Alto Mando, Campeón, rival, Rolán y Rojo) con un Pokémon más del tipo principal de su equipo y los mejores movimientos que aprenden o ya llevaban. Se calcula desde el juego original; después se puede retocar a mano.
- v0.32: **Evoluciones por intercambio y amistad** (en «Hack»): lista de todas, con las de intercambio marcadas; cada una se cambia por evolución a un nivel o con una piedra, con valores propuestos que se pueden cambiar antes de aplicar.
- v0.33: **Objetos y tiendas de Cristal** (en «Hack»): los 263 objetos de los mapas (85 ocultos) editables uno a uno; las 34 tiendas (quitar y añadir, hasta 14 objetos); ayudas para Nuzlocke: quitar Revivir y Revivir Máx. (los del suelo se cambian por otro de valor parecido), Poké Balls en la tienda de Ciudad Cerezo desde el principio, y objetos del suelo al azar con precio parecido (entre la mitad y el doble; las MT, MO y objetos clave no cambian).
- v0.34: **Probabilidad de los efectos de los ataques** en Cristal (quemar, paralizar, amedrentar, bajar estadísticas…): se lee de la ROM y se cambia en el editor del movimiento (1-100 %). Los efectos seguros, como Onda Trueno, no tienen probabilidad. Se nombran también los efectos que el paquete oficial no recoge (bajadas y subidas de estadísticas, Tri-Ataque, Ladrón) y ya no se marcan como cambio.
- v0.35: **Iniciales y regalos de Cristal**: los 3 iniciales (especie, nivel y objeto; también cambian la imagen y el grito al elegirlos), el Huevo del Sr. Pokémon, el Eevee de Bill, el Tyrogue del Rey Karateka y el Dratini de la Guarida Dragón. Opción de ajustar al rival: sus Pokémon de la línea del inicial cambiado pasan a la nueva, evolucionados según su nivel. Los textos del juego no cambian.
- v0.27: toques de juego en la estética: color de cada juego (punto en la cabecera, línea bajo la cabecera, chips de Juegos con su color y cursor ▶, tarjeta de entrenador en Partida), plataforma de combate bajo el sprite de las fichas, avisos y resultado de generar con el doble marco de las cajas de texto de los juegos (con la flecha ▼), cursor ▶ al pasar por las listas.
- v0.26: sprites por defecto sin cargar ROM: cada Pokédex muestra los sprites de su juego desde el repositorio público PokeAPI/sprites (Cristal y Negro/Blanco animados en la ficha; juegos sin sprites propios, imágenes de HOME en la ficha y sprites ligeros en listas). Se descargan al verlos y se guardan para usarlos sin conexión. Si el juego activo tiene sprites leídos de una ROM, mandan esos.
- v0.25: los juegos leídos de una ROM sin sprites (hacks creados antes de v0.24) muestran un aviso en todas las secciones para elegir la ROM una vez; si la ROM está guardada en el dispositivo, los sprites se leen solos. Versión visible al final de Juegos.
- v0.24: sprites de todas las generaciones leídos de la ROM del usuario (Amarillo, Cristal, Rojo Fuego/Verde Hoja, Esmeralda, Platino, HG/SS además de 5.ª gen), con normal y variocolor (salvo 1.ª gen, que no tiene). Animados en la ficha: Cristal con las animaciones del propio juego; Esmeralda y 4.ª gen con sus dos fotogramas. Biblioteca de juegos base: la ROM se guarda en el dispositivo (opcional, activado por defecto) y desde entonces se crea el hack y se genera la ROM sin volver a elegir el archivo. Los hacks creados antes pueden leer sus sprites desde Crear hack.
- v0.23: rediseño visual. Tema claro, oscuro o automático (botón en la cabecera; se recuerda). Tipografías propias incluidas en la app (Bricolage Grotesque y Figtree, también sin conexión). Cabecera translúcida, barra de secciones flotante con indicador que se desplaza, fichas de Pokémon y movimientos con cabecera iluminada por sus colores de tipo, controles y botones nuevos, transiciones suaves al cambiar de sección, abrir fichas y desplegar editores (se desactivan con «reducir movimiento»). Crear hack: texto de inicio más corto y lista de juegos compatibles.
- v0.22: revisión de errores. Platino: se editan también los Pokémon de hierba de día y de noche (sustituyen a las ranuras 3 y 4). Quitar un juego o hack pide confirmación y quita también las copias que dependen de él. El botón «atrás» del móvil vuelve a la ficha anterior en vez de cerrar la app. La ROM generada se libera de memoria al generar otra y deja de ofrecerse si cambias el hack. Selectores de archivo sin filtro de extensión (en algunos móviles no dejaban elegir .nds/.gba/.sav). Las partidas que no son de Negro/Blanco se rechazan en vez de editarse. Sin opción de habilidad oculta antes de la 5.ª gen. Potencia 1 aceptada al escribir. Compatibilidad con navegadores algo más antiguos (Juegos). Se pide al navegador guardar los hacks de forma persistente; los mapas de índices quedan en caché sin conexión.
- v0.21: Pokémon salvajes en «Crear hack» para Platino, HeartGold/SoulSilver, Negro/Blanco y Negro 2/Blanco 2: lista de zonas con el nombre del lugar (tomado de la propia ROM), buscador por zona o Pokémon y editor por forma de encuentro (hierba, surf, pesca, Golpe Roca; mañana/día/noche en HG/SS; estaciones en 5.ª gen) con especie y niveles de cada ranura. Las probabilidades son las fijas del juego. Se conservan sin tocar enjambres, radio, Pokéradar y ranuras de cartucho GBA.
- v0.20: equipos de los entrenadores en «Crear hack» (3.ª, 4.ª y 5.ª generación): especie, nivel, objeto y movimientos de cada Pokémon, añadir o quitar Pokémon, activar movimientos propios u objetos. Se conservan los datos que no se editan (dificultad, género/habilidad, forma, cápsula). En GBA los equipos que crecen se copian al espacio libre.
- v0.19: Amarillo (1.ª gen) y Cristal (2.ª gen), Game Boy / Game Boy Color: las tablas se localizan por su estructura (sirve aunque se hayan editado). Lectura de Pokémon, movimientos, MT/MO, tutores y movimientos huevo de Cristal; escritura de estadísticas, tipos, ratio de captura, crecimiento, género (2.ª), movimientos por nivel (los de nivel 1 de la 1.ª gen van en los datos de la especie), MT/MO/tutores y evoluciones; tipo, potencia, precisión y PP de los movimientos. Los bloques que crecen se copian al espacio libre de su banco y se corrige la suma de comprobación global. Probado el arranque con PyBoy.
- v0.18: Rojo Fuego / Verde Hoja y Esmeralda (3.ª generación, GBA): las tablas de datos se localizan en la ROM (posiciones conocidas de las versiones comprobadas o búsqueda por datos conocidos), con la tabla de caracteres de 3.ª gen. Lectura de Pokémon, movimientos, MT/MO, movimientos huevo, habilidades, objetos, tabla de tipos y entrenadores; escritura igual que en DS (los movimientos por nivel que crecen se copian al espacio libre del final de la ROM). En 3.ª gen la categoría física/especial depende del tipo y no se puede elegir.
- v0.17: Platino (4.ª generación): lectura y escritura igual que HeartGold/SoulSilver (movimientos huevo leídos del overlay 5).
- v0.16: HeartGold/SoulSilver (4.ª generación): lectura de la ROM (textos de 4.ª gen con su tabla de caracteres, Pokémon y formas, movimientos, MT/MO, movimientos huevo, habilidades, objetos, tabla de tipos y entrenadores) y escritura en «Crear hack» (lo mismo que en 5.ª gen; combates individuales y dobles). Mapa de índices de 4.ª gen. Los paquetes oficiales de 3.ª y 4.ª gen ya no incluyen habilidades ocultas (no existían).
- v0.15: Crear hack: tipo de combate de cada entrenador (individual, doble, triple, rotatorio) y botón «Hacer todos individuales». Se puede partir también de un hack que ya se esté jugando (la partida sigue sirviendo). Las copias editables heredan los índices internos y el juego de referencia de su ROM. Lectura de nombres de entrenador (texto comprimido de Gen 5).
- v0.14: sección «Crear hack» (editor de ROMs). Se parte de una ROM limpia de Negro 2/Blanco 2 o Negro/Blanco, se editan Pokémon y movimientos con los editores de la app y se descarga la ROM modificada y un parche .bps. Se escriben: estadísticas, tipos, habilidades, ratio de captura, género, crecimiento, movimientos por nivel, compatibilidad con MT y evoluciones; tipo, categoría, potencia, precisión, PP y prioridad de los movimientos. Lo que no se cambia queda byte a byte igual que en la ROM original. Los sprites de las listas se dibujan solo al verse.
- v0.13: sprites de los Pokémon sacados de la ROM que carga el usuario (Pokédex, fichas y partida, con la versión variocolor en la partida). Se guardan solo en su navegador; nunca se suben al repositorio ni se exportan con los paquetes. Funcionan con Negro/Blanco, Negro 2/Blanco 2 y sus hacks; en Boundless Black 2 salen todas las especies, pero las formas propias del hack (megas, gigamax, regionales…) aún no tienen sprite.
- v0.12: lector de ROM genérico de 5.ª generación: Negro/Blanco, Negro 2/Blanco 2 y sus hacks, incluidos los ampliados (p. ej. Boundless Black 2, con Pokémon de todas las generaciones y el tipo Hada). Pokémon, movimientos, habilidades y objetos se identifican por su nombre en la ROM (español, inglés, francés, alemán o italiano), así que los índices cambiados de un hack no confunden a la app; lo que no existe oficialmente se marca como propio del hack. Los Pokémon de generaciones posteriores se comparan con el juego oficial más reciente que los tiene. El editor de partidas sigue siendo solo de Negro/Blanco.
- v0.11: los datos leídos de una ROM marcan en ámbar lo que cambia respecto al juego oficial: tipos, estadísticas (con el valor oficial), habilidades, crecimiento, ratio de captura, evoluciones, movimientos nuevos o cambiados de nivel y quitados; en movimientos, tipo, categoría, potencia, precisión, PP, prioridad y efecto. Filtro «Solo con cambios» en la Pokédex.
- v0.10: rediseño y limpieza: navegación inferior en móvil, pantalla de partida con tarjetas por tipo y barra de cambios pendientes, sección Juegos (antes Paquetes) con juegos oficiales por generación y herramientas avanzadas plegadas; naturalezas con la estadística que suben y bajan en los selectores.
- v0.9: el lector de ROM saca también los movimientos huevo y la lista de MT/MO del propio hack (del código ARM9, con descompresión propia); los Rotom con forma incluyen su movimiento de forma.
- v0.8: cambiar la especie (incluidas formas como Rotom Calor), el género y el variocolor de un Pokémon de la partida (PID nuevo coherente con género, habilidad y variocolor), y crear Pokémon nuevos en el equipo o en una caja a partir de los datos del entrenador.
- v0.7: mochila (añadir, quitar y cambiar cantidades en los cinco bolsillos, con el bolsillo correcto de cada objeto) y dinero (hasta 999.999). Sumas de control de los 70 bloques de la partida. Corregidos índices repetidos de objetos de Gen 5 en PokeAPI (Escama Marina, MT29…).
- v0.6: edición de partidas de Negro/Blanco: nivel, naturaleza, habilidad, objeto, movimientos (solo aprendibles en el hack o libres), IV, EV y mote; recálculo de experiencia, estadísticas y PP; descarga de un .sav nuevo con todas las sumas de control y la copia de respaldo al día.
- v0.5: módulo Partida: lectura de ROMs de Negro/Blanco y sus hacks (datos del hack -> paquete, incluidas formas) y lectura de partidas (.sav): entrenador, equipo, cajas, ficha de cada Pokémon con validación (estadísticas recalculadas, habilidad y movimientos según el hack). Corregido el umbral de amistad de las evoluciones en Gen 2-7 (220).
- v0.4: editor de movimientos aprendidos (nivel, máquina, huevo, tutor); crear, duplicar y eliminar Pokémon; crear y eliminar movimientos; restaurar eliminados.
