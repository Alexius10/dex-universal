# jugar.py nombre n cada: pulsa A n veces y hace una captura cada «cada»; deja T/j_nombre.png y el estado T/j_nombre.st
from emu import *; import sys
T=os.environ.get('T','/tmp/nb'); nom,n,c=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); s=E(f'{T}/L_{nom}.nds',sys.argv[4] if len(sys.argv)>4 else f'{T}/L_{nom}.st')
for i in range(n):
    s.k('a',1,60)
    if i%c==c-1: s.foto()
s.lamina(f'{T}/j_{nom}.png'); s.e.savestate.save_file(f'{T}/j_{nom}.st')
