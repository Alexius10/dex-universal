import sys; sys.path.insert(0,'/home/claude/tools/ds')
from g3 import *; from arranque import *
def arranca2(rom,dst,extra=b'',m=342,x=138,z=848):
    open(dst+'.nds','wb').write(con_todo(rom,h(C['GIVEBAG'])+extra,m,x,z)); s=E(dst+'.nds'); ordenes(s,INTRO+" left*3 up*2 a w900 a w200 a w200 a w600"); s.e.savestate.save_file(dst+'.dst'); return s
