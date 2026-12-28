SDL_VIDEODRIVER=dummy timeout 280 python3 e2.py ${ROM:-/tmp/pt_prueba.nds} /tmp/pt$1.st /tmp/pt$2.st "$3" 2>&1 | tail -1
