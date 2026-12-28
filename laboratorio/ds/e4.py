import sys; from emu import *
s=E(sys.argv[1],sys.argv[2]); b=0x1ff86c0
exec(open('e3.py').read().split("b=0x1ff86c0\n")[1].split("do('w900")[0])
for fase in sys.argv[4:]: do(fase); ver(fase[:30])
s.hoja('/tmp/e3.png'); s.e.savestate.save_file(sys.argv[3])
