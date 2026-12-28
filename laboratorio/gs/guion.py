from j import *; import sys
v=sys.argv[1]; o=open(f'/home/claude/roms/gs/{v}.gbc','rb').read(); ns=[]
def pos(p,n=0):
    h=[];i=o.find(bytes(p))
    while i>=0: h.append(i); i=o.find(bytes(p),i+1)
    return h[n]
def run(off,nombre,pasos,antes=None):
    s=J(f'/tmp/gs/{v}.gbc',f'/tmp/gs/{v}2.st'); M=s.M; s.k('b',10)
    M[0xd57a]=0x20;M[0xd57b]=0x00
    if antes: antes(s)
    B=off//0x4000; a=0x4000+off%0x4000
    M[SB]=B; M[SB+1]=a&255; M[SB+2]=a>>8; M[SM]=1; M[SR]=0xff
    for x in pasos: s.k(x,1,60); 
    s.foto(nombre); ns.append(nombre); return s
import re
sym={l.split()[1]:int(l.split()[0].split(':')[1],16) for l in open('/home/claude/ref/symgs/pokegold.sym') if ' ' in l and ':' in l and not l.startswith(';')}
SB=sym['wScriptBank'];SM=sym['wScriptMode'];SR=sym['wScriptRunning']
def comb(s,t): 
    M=s.M
    for _ in range(12):
        if M[0xd116]: break
        s.k('a',1,60)
    s.t(500); s.foto(ns[-1]); print(t,'combate',M[0xd116],'especie',M[0xd0ef],'nivel',M[0xd0fc])
P=lambda ini,sp: pos([0x83,sp,0x00])-0
s=run(pos([0x5c,185,20,0x5e]),'g1',[]); comb(s,'Sudowoodo→Snorlax(143) 21')
for sp,t,e in ((250,'Ho-Oh→Mewtwo','(150) 55'),(249,'Lugia→Articuno','(144) 56')):
    i=[k for k in range(len(o)-3) if o[k]==0x83 and o[k+1]==sp and o[k+2]==0 and o[k-5]==0x6a][0]
    # empieza en faceplayer: 6a 47 4c x x 83
    s=run(i-5,f'g{sp}',['a','a']); comb(s,t+e)
c=0 if v=='oro' else 1
for sp,n,t in ((63,10,'Abra→Houndour(228) 11'),(23 if v=='oro' else 27,10,'→Magmar(126) 12'),(147,10,'Dratini→Scizor(212) 13'),(122,15,'Mr.Mime→Tyranitar(248) 14')):
    h=pos([0x2d,sp,n,0,0],c if sp in(63,147) else 0)
    s=run(h-6,f'c{sp}',['a']*3+['b']*3); M=s.M; k=M[0xda22]; q=0xda2a+48*(k-1)
    cau=[i+1 for i in range(251) if M[0xdbe4+i//8]>>(i%8)&1]
    print(t,'equipo',k,'especie',M[q],'nivel',M[q+31],'capturados',cau)
hoja(ns,f'/tmp/gs/g{v}.png')
