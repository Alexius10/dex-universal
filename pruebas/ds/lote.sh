# lote.sh ROM "nombre mapa x z dir teclas marcas(,)" …: de tres en tres
H=$1; shift; cd /tmp/nb2; f(){ python3 -c "
import sys;print(''.join('2400'+int(x).to_bytes(2,'little').hex() for x in sys.argv[1].split(',') if x!='-'))" "$1"; }
n=0; for q in "$@"; do set -- $q; bash b.sh $H $1 ${O:-1:20} ${M:-483:100} $2 $3 $4 $5 $6 "$(f $7)${X:-}" & n=$((n+1)); [ $((n%3)) = 0 ] && wait; done; wait
