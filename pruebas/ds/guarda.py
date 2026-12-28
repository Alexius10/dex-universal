# guarda.py rom version(negro|blanco) pasos: deja un Pokémon en la Guardería, simula los pasos y lo saca; captura del equipo en T/g_<version>_<ROM>.png
from lab5 import *; T=os.environ.get('T','/tmp/nb'); rom,v,p=sys.argv[1],sys.argv[2],int(sys.argv[3]); A={'negro':0x21c33dc,'blanco':0x21c33d4}[v]
n='g_'+v+'_'+os.path.basename(rom)[:-4]; cod=h(0x2E)+mon(495,5)+mon(498,5)+b''.join(h(0x23,x) for x in (2401,2402,2430))+h(0xF0,1)+h(0xF4,0x8010,0)+h(0xF1,0)+h(0xC2,319,747,643,1); s=E(con(rom,cod+FIN,f'{T}/{n}.nds')); g=s.m.register_arm9
def cb(a,z):
    if not 0x2000000<=g.r0<0x2400000: return 1
    q=s.r32(g.r0+8)+0xe0
    if s.r32(q)<p: s.m.write_long(q,p); print('GUAR pasos',p,flush=True)
    return 1
s.t(2900); s.k('start',1,300); s.k('a',1,300)
for i in range(106):
    s.k('a',1,60)
    if i==60: s.m.register_exec(A,cb)
s.t(900); s.k('b',3,60); s.k('x',1,60); s.toca(56,50,150); s.foto(); s.lamina(f'{T}/{n}.png',1)
