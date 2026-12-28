import sys,struct; sys.path.insert(0,'/home/claude/tools/ds'); from dpg import *
q=sys.argv[1]; con(open(f'/tmp/h3_{q}.nds','rb').read(),h(96,150,392,100,0,0x800c)+struct.pack('<HBHB',540,0,540,1)+salto(342,138,848)+h(97,2),'/tmp/t4.nds'); s=E('/tmp/t4.nds'); inicio(s); ordenes(s,"b*28 w400 up*2 w20 a w300 left w20 up w20 a w900"); s.foto()
m=bytes(s.m.unsigned[0x2200000:0x2400000]); L=[]
for i in range(0,len(m)-40,4):
    if m[i:i+2]==struct.pack('<H',292) and m[i+4]==33 and m[i+20:i+22]==struct.pack('<H',396) and m[i+24]==44: L.append(0x2200000+i)
print('errantes en memoria',[hex(x) for x in L],[m[x-0x2200000:x-0x2200000+28].hex(' ') for x in L])
base=L[0]-0xc-0xd0
act=lambda: [s.r8(base+0xe2+20*k) for k in (0,1,2)]; ruta=lambda: [s.r8(base+0x10c+k) for k in(0,1,2)]
def rival():
    r=[x for x in poke(s) if x[1]<494 and x[1]!=392]; return sorted({(x[1],x[6]) for x in r})
def en_combate(): return s.r8(0x400006c) is None
print('activos',act(),'rutas',ruta()); from PIL import ImageStat
vistos=[]
for v in range(26):
    objetivo=None if v<1 else (1 if act()[1] else None)
    if v>=1 and not act()[1]: break
    s.m.write_byte(base+0x10c+1, 0 if objetivo==1 else 9); s.m.write_byte(base+0x10c,9)
    # andar hasta que cambie la pantalla de abajo
    from PIL import ImageChops
    ref=s.e.screenshot().convert('RGB').crop((0,192,256,384)); ok=False
    for j in range(60):
        s.t(16,K['left' if j//2%2 else 'right']); s.t(4)
        if j>1 and sum(ImageStat.Stat(ImageChops.difference(ref,s.e.screenshot().convert('RGB').crop((0,192,256,384)))).mean)>20: ok=True; break
    if not ok: print('sin encuentro'); s.foto(); break
    s.t(1000); r=rival(); 
    if v in(0,1,2): s.foto()
    a0=act(); s.toca(128,90,60); s.toca(64,50,60); s.t(700); s.k('a',10,40); s.k('b',10,30); s.t(200); print(v,'rival',r[-1:],'antes',a0,'después',act(),'rutas',ruta())
s.foto(); s.hoja('/tmp/t4.png',6)
