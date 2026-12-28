import sys; from emu import *
# uso: e2.py rom estado_ent estado_sal "ordenes"   a*5 toca:x,y w100 foto
s=E(sys.argv[1],sys.argv[2])
from arranque import ordenes; ordenes(s,sys.argv[4])
s.foto(); s.hoja('/tmp/e2.png'); s.e.savestate.save_file(sys.argv[3]); print('contador',s.r32(0x1ff869c))
