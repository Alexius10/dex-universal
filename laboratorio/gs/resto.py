import sys; v=sys.argv[1]
exec(open('guion.py').read().split("s=run(pos([0x5c,185")[0])
rom=f'/tmp/gs/{v}.gbc'; o0=o
# menú del Casino
b=0x57; a=0x68ce if v=='oro' else 0x69b2
s=run(b*0x4000+a-0x4000,'menu',['a']*2); s.t(60); s.foto('menu')
# objeto del suelo
i=pos([1,27,3,24]); W=list(o[i:i+5])
def r29(y,x):
    s=J(rom,f'/tmp/gs/{v}2.st',[(W,[y,x]+W[2:])]); s.k('b',12); s.ir(24,3,1); return s
s=r29(3,48); M=s.M; s.k('up',1); s.k('a',1,120); s.foto('suelo'); ns.append('suelo'); s.k('a',4); print('mochila',[(M[0xd5b8+2*i],M[0xd5b9+2*i]) for i in range(M[0xd5b7])],'(36=Pepita)')
h=0
for y,x in ((10,40),(12,42),(14,20),(6,6),(8,8),(14,10),(4,34),(14,45),(6,44),(12,36),(4,20),(8,50),(14,52)):
    s=r29(y,x); M=s.M
    for i in range(24):
        s.k(('left','right')[i%2],1,30)
        if M[0xd116]: break
    if M[0xd116]:
        s.t(400); print('salvaje en',y,x,'especie',M[0xd0ef],'nivel',M[0xd0fc],'(246, 3)'); s.foto('salv'); ns.append('salv'); h+=1
        if h>1: break
# tienda
s=J(rom,f'/tmp/gs/{v}2.st',[([7,2,1,26,3],[3,3,1,26,3])]); M=s.M; s.k('b',12); M[0xd573]=0x0f;M[0xd574]=0x42;M[0xd575]=0x3f
s.ir(26,4,1); s.k('left',1); s.k('a',3,80); s.k('a',1,120); s.foto('t1'); s.k('down',2,20); s.t(20); s.foto('t2'); ns+=['t1','t2']
s.k('up',2,20); s.k('a',1,60); s.k('a',1,60); s.k('a',2,80); print('compra',[(M[0xd5b8+2*i],M[0xd5b9+2*i]) for i in range(M[0xd5b7])],'dinero',M[0xd573]*65536+M[0xd574]*256+M[0xd575])
# errantes: InitRoamMons; Cabezazo: TreeMonEncounter en la Ruta 29; Golpe Roca
def far(s,b,a,espera=300):
    M=s.M; R=s.pb.register_file
    for i,x in enumerate([0xf3,0x3e,b,0x21,a&255,a>>8,0xcf,0x18,0xfe]): M[0xc3a0+i]=x
    R.PC=0xc3a0
    for _ in range(espera):
        s.pb.tick()
        if 0xc3a7<=R.PC<=0xc3a8: return True
    return False
f=pos([0x3e,243,0xea,0x1a,0xdd]); s=J(rom,f'/tmp/gs/{v}2.st'); s.k('b',10)
print('errantes',far(s,f//0x4000,0x4000+f%0x4000),[(s.M[0xdd1a+7*k],s.M[0xdd1b+7*k]) for k in range(3)],'(146,145,251 a 41)')
t=pos([0xaf,0xea,0x17,0xd1,0xea,0x40,0xd0,0x21]); print('TreeMon',hex(t)); vis={}
for k in range(40):
    s=J(rom,'/tmp/gs/w.st' if False else f'/tmp/gs/{v}2.st') if k==0 else s
    if k==0: s.k('b',10); sp=s.pb.register_file.SP
    s.pb.register_file.SP=sp; M=s.M; M[0xda00]=24;M[0xda01]=3; M[0xda02]=k%7+4; M[0xda03]=k*3%50
    ok=far(s,t//0x4000,0x4000+t%0x4000)
    if M[0xd173]: vis[(M[0xd117],M[0xd040])]=vis.get((M[0xd117],M[0xd040]),0)+1
print('Cabezazo Ruta 29',vis,'(113 a 9)')
# intercambio de MIKI

k=[x for x in range(len(o)-4) if o[x]==0x95 and o[x+1]==0 and o[x+2] in(0x53,0x54,0x49,0x90) and o[x-1]==0x47]; print([hex(x) for x in k])
s=run(k[0]-2,'inter',['a']*3); s.t(60); s.foto('inter')
hoja(ns,f'/tmp/gs/r{v}.png')
