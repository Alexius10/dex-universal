from j import *; import sys
v=sys.argv[1]; ns=[]
def carga(suf='gratis',ed=None,ed2=[]):
    s=J(f'/tmp/gs/mej_{v}_{suf}.gbc' if suf else f'/home/claude/roms/gs/{v}.gbc',f'/tmp/gs/mej_{v}.st',ed2)
    if ed: ed(s.M)
    s.k('b',5); return s
def f(s,n): s.foto(n); ns.append(n)
def far(s,b,a,regs={},n=200):
    M=s.M; R=s.pb.register_file
    c=[0xf3,0x3e,b,0x21,a&255,a>>8,0xcf,0x18,0xfe]
    for i,x in enumerate(c): M[0xc3a0+i]=x
    for k,x in regs.items(): setattr(R,k,x)
    R.PC=0xc3a0
    for _ in range(n):
        s.pb.tick()
        if 0xc3a7<=R.PC<=0xc3a8: return True
    return False
# Caramelo
s=carga(); M=s.M; L=[]
for i in range(6):
    s.k('b',10); s.t(40); s.k('start',1,60); s.k('down',1 if i==0 else 0); s.k('a',1,60); s.k('a',1,60); s.k('a',1,80); s.k('a',1,200)
    if i==5: f(s,'c5')
    s.k('b',14,60); L.append(M[0xda2a+31])
print('Caramelo niveles',L,'(tope 9), quedan',M[0xd5b9])
# medalla 1: sigue
M[0xd57c]=1; s.k('start',1,60); s.k('a',1,60); s.k('a',1,60); s.k('a',1,80); s.k('a',1,200); s.k('b',10); print('  con la 1.ª medalla',M[0xda2a+31])
# MT: Golpe Cabeza MT02 no; MT33 Puño Hielo no… se prueba MT con lo que aprende Cyndaquil: MT49 Corte Furia
def mt(M): M[0xd57e+48]=1; M[0xda2d]=0; M[0xda2e]=0
for suf in ('gratis',''):
    s=carga(suf,mt); M=s.M; s.k('start',1,60); s.k('down',1); s.k('a',1,60); s.k('right',3,60); 
    if suf: f(s,'mt0')
    s.k('a',1,80); s.k('a',1,80); 
    if suf: f(s,'mt1')
    s.k('a',4,120); 
    if suf: f(s,'mt2')
    s.k('a',4,120); print('MT49',suf or 'original','movs',[M[0xda2c+k] for k in range(4)],'cantidad',M[0xd57e+48])
# correr: casillas en 200 fotogramas hacia abajo en la Ruta 29 (pasillo de hierba)
for suf in ('gratis',''):
    r=[]
    for b in (0,1):
        s=carga(suf); s.ir(24,4,1); x0=s.mapa()
        if b: s.pb.button_press('b')
        s.pb.button_press('down'); s.t(64); r.append(s.mapa()[2]-x0[2]); s.pb.button_release('down'); s.pb.button_release('b')
    print('correr',suf or 'original','casillas en 64 fotogramas: andando',r[0],'con B',r[1])
# MO
cpm=0x4000+(51078 if v=='oro' else 51076)%0x4000
def mo(suf,esp,movs,mov):
    s=carga(suf); M=s.M; M[0xda22]=len(esp)
    for k,e in enumerate(esp): M[0xda23+k]=e
    M[0xda23+len(esp)]=0xff
    for k,ms in enumerate(movs):
        for j in range(4): M[0xda2c+48*k+j]=(ms+[0]*4)[j]
    M[0xd004]=0x55; ok=far(s,3,cpm,{'D':mov}); F=s.pb.register_file.F
    return ok,'no' if F&0x10 else f'sí, Pokémon {M[0xd005]}',hex(M[0xd004])
for t,a in (('Cyndaquil, Corte',([155],[[33]],0x0f)),('Pikachu+Lapras, Surf',([25,131],[[84],[45]],0x39)),('Pikachu, Surf',([25],[[84]],0x39)),('Magikarp, Golpe Cabeza',([129],[[150]],0x1d)),('Pikachu, sabe Surf',([25],[[84,57]],0x39))): print('MO',t,mo('gratis',*a),'| original',mo('',*a))
# daño
def dano(suf):
    s=carga(suf); M=s.M; o=[]
    for lado,ad in (('jug',0x5434),('riv',0x553d)):
        for mv,tp in ((7,0x14),(85,0x17),(242,0x1b),(33,0),(247,8)):
            for a in range(0xcae0,0xcbf0): M[a]=0
            for a in range(0xd0ef,0xd110): M[a]=0
            b=0xcaef if lado=='jug' else 0xcae8; M[b]=mv; M[b+2]=40; M[b+3]=tp
            for x in (0xd105,0xcb22): M[x]=0;M[x+1]=0x11
            for x in (0xd10b,0xcb28): M[x]=0;M[x+1]=0x22
            ok=far(s,0xd,ad); o.append((lado,mv,'físico' if s.pb.register_file.C==0x11 else 'especial' if s.pb.register_file.C==0x22 else '?',ok))
    return o
print('daño original',[(a,b,c) for a,b,c,_ in dano('')]); print('daño división ',dano('gratis'))
hoja(ns,f'/tmp/gs/res_{v}.png',4)
