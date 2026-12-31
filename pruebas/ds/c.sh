# c.sh nombre estado teclas guarda
cd /home/claude/dex-universal/pruebas/ds; export T=/tmp/nb2; timeout -s KILL 280 python3 paso.py $1 $2 $3 - $4 >/dev/null 2>&1
