import sys; from emu import *
rell=bytes((i*7+3)&255 for i in range(0x6000)); s=E(sys.argv[1]); 
def ver(n):
    b=0x1ff8680+0x28; mal=[i for i in range(0,0x6000,1) if s.r8(b+i)!=rell[i]]; print(n,'contador',s.r32(0x1ff869c),'bytes pisados',len(mal),hex(mal[0]) if mal else '')
s.t(900); ver('título'); s.foto(); s.k('a',6,60); s.foto()
for i in range(5): s.k('a',12,30); s.foto()
ver('intro'); s.hoja('/tmp/e1.png'); s.e.savestate.save_file('/tmp/pt1.st')
