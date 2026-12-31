# elige.py rom nombre 54c 118: Negro 2 y Blanco 2, va directo a la escena de Bel con los tres iniciales y la recorre con A
import sys; from arma2 import *
rom,nom,dest=sys.argv[1],sys.argv[2],int(sys.argv[3],16)
import struct
cod=b''.join(h(0x23,x) for x in (2401,2402,2430)); a=SITIO+len(cod)+2+4; cod+=struct.pack('<Hi',0x1e,dest-a)
s=frio2(con2(rom,cod,f'{T}/L_{nom}.nds'),int(sys.argv[4])); s.t(200); s.foto()
for i in range(int(os.environ.get('VECES',31))):
    s.k('a',1,75); s.foto()
s.lamina(f'{T}/x.png'); s.e.savestate.save_file(f'{T}/L_{nom}.st')
