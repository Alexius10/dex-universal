# Dex Universal

App web instalable (PWA) de consulta de datos de Pokémon que se adapta a cualquier juego o ROM hack: todos los datos (especies, tipos, tabla de tipos, movimientos, habilidades, objetos, reglas de cada generación) vienen de **paquetes JSON**, no del código.

Proyecto de fans sin ánimo de lucro. No está afiliado a Nintendo, Game Freak ni The Pokémon Company.

## Estructura

| Carpeta | Contenido |
|---|---|
| `app/` | La app (Svelte 5 + Vite + vite-plugin-pwa). Los paquetes oficiales están en `app/public/paquetes/`. |
| `generador/` | Script que genera los paquetes oficiales desde los CSV de [PokeAPI](https://github.com/PokeAPI/pokeapi), más el informe de datos que faltan (`huecos.json`). |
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
- v0.4: editor de movimientos aprendidos (nivel, máquina, huevo, tutor); crear, duplicar y eliminar Pokémon; crear y eliminar movimientos; restaurar eliminados.
