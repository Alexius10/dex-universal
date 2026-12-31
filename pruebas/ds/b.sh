# b.sh rom nombre objetos mons mapa x z dir teclas [EXTRA]
cd /home/claude/dex-universal/pruebas/ds; export T=/tmp/nb2 EXTRA=${10:-}
B=0 timeout -s KILL 280 python3 arma2.py $1 $2 $3 $4 $5 $6 $7 $8 >/dev/null 2>&1; timeout -s KILL 280 python3 paso.py $2 - $9 - g$2 >/dev/null 2>&1; [ -f $T/x_$2.png ]; true
