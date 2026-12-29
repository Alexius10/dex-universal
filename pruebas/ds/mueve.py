# mueve.py entrada salida zona personaje x z movimiento dirección: cambia de sitio a un personaje (movimiento 14-17 = quieto mirando arriba, abajo, izquierda, derecha)
from lab5 import narcs; import sys,struct
f,o,z,k,x,y,m,d=sys.argv[1:3]+list(map(int,sys.argv[3:9])); b=bytearray(open(f,'rb').read()); a,_=narcs(b,'a/1/2/5'); n=struct.unpack_from('<I',b,a+24)[0]
i,j=struct.unpack_from('<II',b,a+28+z*8); q=a+16+struct.unpack_from('<I',b,a+20)[0]; img=q+struct.unpack_from('<I',b,q+4)[0]+8+i; e=img+8+b[img+4]*20+k*36
struct.pack_into('<H',b,e+4,m); struct.pack_into('<H',b,e+12,d); struct.pack_into('<H',b,e+14,5); struct.pack_into('<HH',b,e+28,x,y); open(o,'wb').write(b)
