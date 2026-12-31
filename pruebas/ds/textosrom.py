# textosrom.py rom ruta salida: saca un archivo NARC de la ROM (para leer sus textos con textos.mjs o textosGen5)
from lab5 import *
b=bytearray(open(sys.argv[1],'rb').read()); a,z=narcs(b,sys.argv[2]); open(sys.argv[3],'wb').write(b[a:z])
