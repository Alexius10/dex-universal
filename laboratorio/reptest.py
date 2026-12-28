import sys
from pyboy import PyBoy
pb=PyBoy(sys.argv[1], window='null', sound_emulated=False)
for i in range(900): pb.tick()
T=0xc200; M=pb.memory
def run(bank, addr, stop=None, n=400):
    code=[0x21,addr&255,addr>>8,0x3e,bank,0xcf,0x18,0xfe]
    for k,b in enumerate(code): M[T+k]=b
    pb.register_file.PC=T
    for f in range(n):
        pb.tick()
        pc=pb.register_file.PC
        if pc==T+6: return 'fin', pb.register_file.F
        if stop and pc==stop: return 'stop', None
    return 'timeout', None
def paso(v):
    M[0xdca1]=v; r,f=run(0x25,0x6bd7); return (v, M[0xdca1], 'C' if f&0x10 else 'nc')
print('DoRepelStep', [paso(v) for v in (0xff,5,1,0)])
def chk(rep, nv, esp, r1=0xf3, r2=0xf4):
    M[0xdca1]=rep; M[0xdd01]=0; M[0xdd02]=20; M[0xdcfe]=10; M[0xd143]=nv; M[0xd22e]=esp; M[0xdfcf]=r1; M[0xdfd6]=r2
    r,f=run(0x0a,0x61e6); return 'combate' if f&0x10 else 'no'
print('Check: sin repel nv5', chk(0,5,19), '| repel nv5', chk(0xff,5,19), '| repel nv10', chk(0xff,10,19), '| repel nv12', chk(0xff,12,19), '| Raikou nv5', chk(0xff,5,0xf3), '| Entei nv5', chk(0xff,5,0xf4), '| Suicune nv5', chk(0xff,5,0xf5))
for v in [int(x,16) for x in sys.argv[3].split(",")]:
    M[0xdca1]=v; r,_=run(3,int(sys.argv[2],16),stop=0x104d); print('objeto', hex(v),'->',hex(M[0xdca1]), r, 'hl', hex(pb.register_file.HL))
pb.stop(save=False)
