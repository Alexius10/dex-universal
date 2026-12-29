#!/bin/bash
# Deja listo un entorno nuevo para las pruebas (las ROM van aparte, en /home/claude/roms; ver pruebas/README.md)
cd "$(dirname "$0")/.." && D=$(pwd)
pip install --break-system-packages --root-user-action=ignore -q playwright ndspy pyboy py-desmume unicorn keystone-engine capstone numpy pillow pyelftools
apt-get update -qq; apt-get install -y -qq libmgba-dev clang gcc
gcc -O2 -o laboratorio/gba/gbarun laboratorio/gba/gbarun.c -lmgba
[ -d /home/claude/roms ] && python3 laboratorio/gba/estados.py
mkdir -p /tmp/gs /tmp/fz /tmp/nb /home/claude/ref; [ -d /home/claude/ref/pokeplatinum ] || git clone -q --depth 1 https://github.com/pret/pokeplatinum /home/claude/ref/pokeplatinum
cp "/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc" /tmp/base_full.gbc
(cd app && npm ci --silent && npm run build --silent)
[ "$D" = /home/claude/dex-universal ] && ln -sfn $D/pruebas /home/claude/pruebas && ln -sfn $D/laboratorio /home/claude/tools
python3 -c "import desmume,pyboy,unicorn,keystone,capstone,ndspy,playwright" && echo LISTO
