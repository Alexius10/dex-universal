from men import *
v,rom,sal=sys.argv[1:4]; med,mt=(48,16,60),(112,16,60); i1=(60,55,60); USAR,DAR=(48,144,150),(48,175,150); clave=(240,16,60)
json=__import__('json'); M=json.load(open('/tmp/hg3/mapas.json')); OB=lambda i,n=1:h(125,i,n,RES)
bolsa=[('x',1,60),(40,115,150)]; B0=S(0x11B,0x6a)
TB=lambda n:h(213,n,0,0)
cand=[med,i1,USAR,('a',1,120)]+[('a',1,150)]*4
libre=lambda s:(lambda p:p[1]>120 and p[0]<60)(s.e.screenshot().convert('RGB').getpixel((60,330)))
def pasos(s,n,a='left',b='right'):
    c=0; s.k('b',2,60); s.foto()
    for i in range(n//2):
        s.t(20,K[a]); s.t(20,K[b]); c+=2
        if not libre(s): break
    print('PASOS',sal,c); s.foto()
if v=='tope': corre(rom,B0+mon(19,12)+h(293),bolsa+cand+[('b',1,120)]*3+[med,i1,USAR]+[('a',1,150)]*3,sal)
if v=='golpe':
    def pelea(s):
        for i in range(70):
            s.k('a',1,110)
            if i in (3,5,7,9): s.foto()
            if libre(s): break
        s.foto()
    corre(rom,B0+mon(150,100)+h(293)+h(139,0,0,396)+h(137,129,12,216,0,0,RES)+h(589,242,95)+b'\0',[pelea,('b',1,100),('x',1,60),(40,75,200)],sal,1100,8)
if v=='gana':
    def pelea(s):
        for i in range(60):
            s.k('ab'[i%5 in (3,4)],1,110)
            if libre(s) and i>8: break
        s.foto()
    corre(rom,B0+mon(150,100)+h(293)+mon(19,13)+TB(486),[pelea]+[('b',1,100)]*3+bolsa+[med,i1,USAR,('right',1,30)]+[('a',1,140)]*12,sal,1100,10)
if v=='medalla': corre(rom,B0+mon(150,100)+h(293)+mon(19,13)+INS[:4],bolsa+[med,i1,USAR,('right',1,30)]+[('a',1,140)]*7,sal,420,12)
if v=='repel':
    def hierba(n):
        def f(s):
            s.k('b',2,60); s.foto(); c=0
            for i in range(n):
                for d in ('left','right','up','down'): s.t(40,K[d]); c+=2
                if not libre(s): break
            s.t(300); s.foto(); print('PASOS',sal,c,'combate' if not libre(s) else 'nada')
        return f
    us=[clave,i1,USAR,('a',1,120)]+[('b',1,120)]*3
    corre(rom,B0+mon(150,100)+h(293)+salto(33,660,398,2),bolsa+us+[hierba(50)]+bolsa+us+[hierba(50)],sal,420,10)
if v=='guarde':
    cod=B0+mon(143,60)+h(293)+mon(19,2)+h(373,1)+h(3,300,RES)+h(361,RES,0)
    f=con(rom,cod+FIN,f'/tmp/hg4/t_{sal}.nds'); s=frio(f); u=s.m.unsigned
    for i in range(400):
        p=u.read_long(0x21d2248)
        if p>>24==2 and u.read_long(0x21d2248):
            o=u.read_long(p+0x2301c+7*16); dc=p+0x10+o
            if 0x2000000<dc<0x2400000 and u.read_long(dc): break
        s.t(1)
    s.t(60); print('GUARDE',i,hex(p),hex(dc),u.read_long(dc),u.read_long(dc+0xe8)); u.__setitem__(slice(dc+0xe8,dc+0xec),[0]*4) if False else [u.__setitem__(dc+0xe8+k,x) for k,x in enumerate((5000).to_bytes(4,'little'))]
    print('pasos',u.read_long(dc+0xe8)); s.S.clear(); s.t(1000); s.foto()
    for p in [('x',1,60)]: s.k(*p)
    s.toca(40,75,200); s.foto(); s.hoja(f'/tmp/hg4/{sal}.png',4); os.remove(f)
