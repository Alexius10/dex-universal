from j import *; import sys
v=sys.argv[1]; ns=[]
def carga(suf='gratis',ed=None):
    s=J(f'/tmp/gs/mej_{v}_{suf}.gbc',f'/tmp/gs/mej_{v}.st')
    if ed: ed(s.M)
    s.k('b',5); return s
def f(s,n): s.foto(n); ns.append(n)
def bolsa(s,der,abajo): s.k('start',1,60); s.k('down',1); s.k('a',1,60); s.k('right',der,60); s.k('down',abajo,30)
usar=lambda s: (s.k('a',1,60),s.k('a',1,150))
# Repelente
s=carga(); M=s.M; bolsa(s,2,0); usar(s); f(s,'r1'); a=M[0xd9eb]; s.k('a',2,80); s.k('a',1,60); s.k('a',1,150); f(s,'r2'); print('Repelente',a,'->',M[0xd9eb],'(255 -> 0) sigue',M[0xd5e1])
# Botiquín
def herir(M): M[0xda4c]=0; M[0xda4d]=3; M[0xda4a]=8
s=carga(ed=herir); M=s.M; mx=(M[0xda4e]<<8)+M[0xda4f]; bolsa(s,2,1); usar(s); f(s,'b1'); print('Botiquín PS',(M[0xda4c]<<8)+M[0xda4d],'de',mx,'estado',M[0xda4a],'objetos clave',M[0xd5e1])
# Memoria: Cyndaquil nv 20 sin saber nada más que Placaje
def olvida(M):
    M[0xda2a+31]=22
    for k in range(3): M[0xda2d+k]=0
for suf in ('gratis','dinero','objeto'):
    def pr(M):
        olvida(M); M[0xd573]=0;M[0xd574]=0x03;M[0xd575]=0xe8
        if suf=='objeto': M[0xd5b7]=2; M[0xd5ba]=0x24; M[0xd5bb]=2; M[0xd5bc]=0xff
    s=carga(suf,pr); M=s.M; bolsa(s,2,2); s.k('a',1,60); s.k('a',1,120); f(s,'m1'+suf); s.k('a',1,150); 
    if suf!='gratis': f(s,'m2'+suf); s.k('a',1,120)
    s.k('a',1,120); f(s,'m3'+suf); s.k('down',1,40); s.k('a',1,200); f(s,'m4'+suf); s.k('a',4,100)
    print('Memoria',suf,'movs',[M[0xda2c+k] for k in range(4)],'dinero',M[0xd573]*65536+M[0xd574]*256+M[0xd575],'objetos',[(M[0xd5b8+2*i],M[0xd5b9+2*i]) for i in range(M[0xd5b7])])
# sin dinero
def pobre(M): olvida(M); M[0xd573]=0;M[0xd574]=0;M[0xd575]=50
s=carga('dinero',pobre); bolsa(s,2,2); s.k('a',1,60); s.k('a',1,120); s.k('a',1,200); f(s,'msin'); print('sin dinero: movs',[s.M[0xda2c+k] for k in range(4)])
# Caramelo Raro hasta el tope (9)
s=carga(); M=s.M; s.k('start',1,60); s.k('down',1); s.k('a',1,60)
for i in range(7):
    s.k('a',1,60); s.k('a',1,80); s.k('a',1,150); 
    if i==5: f(s,'c5')
    s.k('b',6,60)
    if s.M[0xd5b7]!=1: print('GASTADO')
f(s,'c'); print('Caramelo: nivel',M[0xda2a+31],'(tope 9) objetos',[(M[0xd5b8],M[0xd5b9])])
hoja(ns,f'/tmp/gs/uso_{v}.png',6)
