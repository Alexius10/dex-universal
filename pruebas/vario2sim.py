# v2.03: ejecuta las rutinas de variocolor de la 2.ª generación, tal como quedan en la ROM, con el Random del juego y el reloj (DIV) avanzando.
# uso: python3 vario2sim.py rom.gbc N [veces]
import sys,re,random,collections
d=open(sys.argv[1],'rb').read(); N=int(sys.argv[2]); veces=int(sys.argv[3]) if len(sys.argv)>3 else 200000; R=random.Random(3)
m=re.search(rb'\xcd(..)\x00{5}\x21(..)\x78\x22\x71',d,re.S); g=re.search(rb'\xcd(..)\x00{5}\x78\x12\x13\x79\x12\x13',d,re.S); h=re.search(rb'\x80\x77\xcd(..)\x11..\x01\x0b\x00\xcd',d,re.S); e=re.search(rb'\x23\xcd(..)\x79\x32\x70\x00{4}\x18',d,re.S)
assert m[1]==e[1]; lug=lambda q:(q.start()>>14)*0x4000+(q[1][0]|q[1][1]<<8)-0x4000
S,G,H=map(lug,(m,g,h)); u=re.search(rb'\xfa(..)\xfe\xc9\x20',d[m.start():m.start()+80],re.S); ESP=u[1][0]|u[1][1]<<8
class C:
    def __init__(s): s.mem=bytearray(0x10000); s.div=0; s.a=s.b=s.c=s.hl=0; s.cy=s.z=0
c=C(); banco=0
def rd(a): return (c.div>>8)&255 if a==0xff04 else d[a] if a<0x4000 else d[banco*0x4000+a-0x4000] if a<0x8000 else c.mem[a]
def ejecuta(off,Z=0):
    global banco; banco=off>>14; pc=off%0x4000+0x4000 if banco else off; pila=[]; 
    for _ in range(500):
        o=rd(pc); n=rd(pc+1); nn=n|rd(pc+2)<<8; pc+=1; t=4
        def salta(x): 
            nonlocal pc,t; pc+=1+(n-256 if n>127 else n) if x else 1; t=12 if x else 8
        if o==0xcd: pila.append(pc+2); pc=nn; t=24
        elif o in(0xc9,0xc0,0xc8,0xd0,0xd8):
            x={0xc9:1,0xc0:not c.z,0xc8:c.z,0xd0:not c.cy,0xd8:c.cy}[o]; t=16 if x else 8
            if x:
                if not pila: c.div+=t; return
                q=pila.pop()
                while isinstance(q,tuple): raise Exception('pila')
                pc=q
        elif o==0x47: c.b=c.a
        elif o==0x4f: c.c=c.a
        elif o==0x78: c.a=c.b
        elif o==0x22: c.mem[c.hl]=c.a; c.hl+=1; t=8
        elif o==0x71: c.mem[c.hl]=c.c; t=8
        elif o==0x0e: c.c=n; pc+=1; t=8
        elif o==0x21: c.hl=nn; pc+=2; t=12
        elif o==0xfa: c.a=rd(nn); pc+=2; t=16
        elif o==0xf0: c.a=rd(0xff00+n); pc+=1; t=12
        elif o==0xe0: c.mem[0xff00+n]=c.a; pc+=1; t=12
        elif o==0xfe: c.cy=c.a<n; c.z=c.a==n; pc+=1; t=8
        elif o==0xe6: c.a&=n; c.z=not c.a; c.cy=0; pc+=1; t=8
        elif o==0xf6: c.a|=n; c.z=not c.a; c.cy=0; pc+=1; t=8
        elif o==0xa7: c.z=not c.a; c.cy=0
        elif o==0xcb: assert n==0x37; c.a=(c.a>>4|c.a<<4)&255; c.cy=0; c.z=not c.a; pc+=1; t=8
        elif o in(0x38,0x20,0x30): salta({0x38:c.cy,0x20:not c.z,0x30:not c.cy}[o])
        elif o==0: pass
        elif o==0xc5: pila.append((c.b,c.c)); t=16
        elif o==0xc1: c.b,c.c=pila.pop(); t=12
        elif o==0x88: x=c.a+c.b+bool(c.cy); c.a=x&255; c.cy=x>255; c.z=not c.a
        elif o==0x98: x=c.a-c.b-bool(c.cy); c.a=x&255; c.cy=x<0; c.z=not c.a
        else: raise Exception(f'código {o:02x} en {pc-1:04x}')
        c.div+=t
    raise Exception('no acaba')
AZ=d[S+1]|d[S+2]<<8; mal=0
def prueba(nombre,off,huevo=False,esp=25):
    global mal; n=0; at=collections.Counter(); no=collections.Counter(); H_=d[H+48-4-0:H+48]
    c.mem[ESP&0xffff]=esp
    for k in range(veces):
        for _ in range(R.randrange(1,4)): c.div+=R.randrange(3000,70224); ejecuta(AZ)
        if huevo:
            dvd=re.search(rb'\x21(..)\x78\x22\x71',d[H:H+48],re.S); a=dvd[1][0]|dvd[1][1]<<8 if dvd else 0xd000; c.mem[a]=0x35; c.mem[a+1]=0x77; ejecuta(off); x,y=c.mem[a],c.mem[a+1]; assert c.hl==(H_[1]|H_[2]<<8) and H_[0]==0x21
        else: ejecuta(off); x,y=c.b,c.c
        v=(x&0x2f)==0x2a and y==0xaa; n+=v
        if v: at[x>>4]+=1
        else: no[x>>4]+=1
        if huevo and not v: assert (x,y)==(0x35,0x77)
    p=1/N if N else 1/8192; p2=p; sd=(veces*p*(1-p))**.5; bien=abs(n-veces*p)<=max(5*sd,veces/8192*3); mal+=not bien
    print(f'{nombre}: {n} de {veces} (esperados {veces*p:.0f} ± {sd:.0f})','Ataque',dict(sorted(at.items())),'' if bien else 'FALLO', '' if huevo else 'los demás, Ataque de %d a %d'%(min(no.values(),default=0),max(no.values(),default=0)))
prueba('salvaje',S); prueba('regalo',G); prueba('huevo',H,True)
if N==1: veces=20000; N=256/255; prueba('Unown (se deja escapar 1 de 256)',S,esp=201)
print('FALLOS',mal); sys.exit(bool(mal))
