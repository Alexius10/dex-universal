# Negro y Blanco: arranca una ROM en frío y ejecuta un guion propio en la habitación (guion 782, junto al inicial)
import sys,os,struct; from emu import *
h=lambda *x: struct.pack(f'<{len(x)}H',*x)
mon=lambda sp,lv,f=0: h(0x10C,0x8010,sp,f,lv)          # dar Pokémon
obj=lambda i,n=1: h(0xB5,i,n,0x8010)                   # dar objeto sin diálogo
TB=lambda t,u=0: h(0x85,t,u,0)                         # combate; 0x8d 0x8010 después apunta el resultado
FIN=h(0x30,0x2F,2)                                     # otras: 0x23 marca, 0x95 entrenador vencido, 0xd6 medalla, 0xC2 mapa x z dirección, 0xF0/F4/F1 Guardería (dejar, nivel, sacar)
def narcs(rom,ruta):
    fnt,fat=struct.unpack_from('<I',rom,0x40)[0],struct.unpack_from('<I',rom,0x48)[0]; d=0xf000
    def ent(d):
        o=fnt+struct.unpack_from('<I',rom,fnt+(d&0xfff)*8)[0]; i=struct.unpack_from('<H',rom,fnt+(d&0xfff)*8+4)[0]
        while rom[o]:
            n=rom[o]&127; nm=rom[o+1:o+1+n].decode(); c=rom[o]&128; o+=1+n
            if c: yield nm,struct.unpack_from('<H',rom,o)[0],True; o+=2
            else: yield nm,i,False; i+=1
    p=ruta.split('/')
    for x in p[:-1]: d=next(v for n,v,c in ent(d) if c and n==x)
    return struct.unpack_from('<II',rom,fat+next(v for n,v,c in ent(d) if not c and n==p[-1])*8)
def con(rom,cod,sal,guion=782):
    b=bytearray(open(rom,'rb').read()); a,z=narcs(b,'a/0/5/7'); n=struct.unpack_from('<I',b,a+24)[0]
    e=a+28+guion*8; ini,fin=struct.unpack_from('<II',b,e); btnf=a+16+struct.unpack_from('<I',b,a+20)[0]; img=btnf+struct.unpack_from('<I',b,btnf+4)[0]+8
    o=img+ini; k=0
    while struct.unpack_from('<H',b,o+k*4)[0]!=0xFD13: k+=1
    c=(k*4+2+3)&~3; assert c+len(cod)<=fin-ini
    for i in range(k): struct.pack_into('<I',b,o+i*4,c-(i*4+4))
    b[o+c:o+c+len(cod)]=cod; open(sal,'wb').write(b); return sal
def frio(rom):
    s=E(rom); s.t(2900); s.k('start',1,300); s.k('a',1,300)
    for i in range(106): s.k('a',1,60)
    return s
