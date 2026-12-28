import sys; sys.path.insert(0,'/tmp/hg3'); from lab2 import *
rom=sys.argv[1]; sal=sys.argv[2]
f=con(rom,mon(466,80)+h(293)+h(464)+b'\0'+h(464)+b'\1'+h(464)+b'\2'+salto(33,660,398,2)+FIN,'/tmp/hg3/c_err.nds'); s=frio(f); s.S.clear(); s.t(420); s.foto()
u=s.m.unsigned
def busca():
    for a in range(0x2200000,0x2300000,0x10000):
        b=bytes(u[a:a+0x10040])
        for o in range(0,0x10000,4):
            if b[o+12:o+14]==ESP[0] and b[o+32:o+34]==ESP[1] and b[o+52:o+54]==ESP[2]: return a+o
ESP=[struct.pack('<H',int(x)) for x in sys.argv[3].split(',')]
a=busca(); print('estructura',a and hex(a)); 
def ver(): print([(u.read_long(a+20*k),u.read_short(a+20*k+12),u.read_short(a+20*k+14),u.read_byte(a+20*k+16),u.read_byte(a+20*k+18)) for k in range(4)],[u.read_byte(a+80+k) for k in range(4)],flush=True)
ver()
def aqui(k): s.m.write_byte(a+80+k,0) if hasattr(s.m,'write_byte') else u.__setitem__(a+80+k,0)
def lucha(k,n):
    [u.__setitem__(a+80+z,0) for z in range(3)]
    for i in range(200):
        for d in ('left','right','up','down'): s.t(40,K[d])
        if i%3==0: 
            u[a+80+k]=0
        # en combate la pantalla de abajo cambia: se mira el color del fondo
        p=s.e.screenshot().convert('RGB').getpixel((4,380))
        if p not in F: break
    s.foto()
    for i in range(n): s.k('a',1,100); s.foto()
F={s.e.screenshot().convert('RGB').getpixel((4,380))}
for v in range(6):
    for k in range(3): u[a+80+k]=0
    lucha(0,20); s.t(400); s.k('b',4,60); ver()
s.hoja(sal,10)
