# v2.03: variocolor en la 4.ª generación, en DeSmuME: regalos, Huevos y salvajes de la hierba. uso: vario4.py pt|dp|hg rom.nds salida [encuentros]
import sys,struct; sys.path.insert(0,'/home/claude/dex-universal/laboratorio/ds'); sys.path.insert(0,'/home/claude/tools/ds')
q,rom,sal=sys.argv[1:4]; NE=int(sys.argv[4]) if len(sys.argv)>4 else 8
from PIL import ImageStat,ImageChops
def lista(s,ini=0x2200000,fin=0x2400000):
    m=bytes(s.m.unsigned[ini:fin]); r={}
    import g3
    O=[(0,1,2,3),(0,1,3,2),(0,2,1,3),(0,3,1,2),(0,2,3,1),(0,3,2,1),(1,0,2,3),(1,0,3,2),(2,0,1,3),(3,0,1,2),(2,0,3,1),(3,0,2,1),(1,2,0,3),(1,3,0,2),(2,1,0,3),(3,1,0,2),(2,3,0,1),(3,2,0,1),(1,2,3,0),(1,3,2,0),(2,1,3,0),(3,1,2,0),(2,3,1,0),(3,2,1,0)]
    for i in range(0,len(m)-236,4):
        pid,z,ck=struct.unpack_from('<IHH',m,i)
        if not pid or z not in(0,4) or not ck: continue
        x=ck; D=[]
        for v in struct.unpack_from('<64H',m,i+8): x=(x*0x41c64e6d+0x6073)&0xffffffff; D.append(v^(x>>16))
        if sum(D)&0xffff!=ck: continue
        o=O[((pid&0x3e000)>>13)%24]; A=D[16*o[0]:16*o[0]+16]; B=D[16*o[1]:16*o[1]+16]
        if 0<A[0]<494: t=A[2]|A[3]<<16; r[pid]=(A[0],t,(B[11]>>14)&1,((pid^pid>>16^t^t>>16)&0xffff)<8)
    return r
if q=='pt':
    from ini2 import *; ex=h(C['GIVEPOKEMON'],392,60,0,0x800c)+b''.join(h(C['GIVEPOKEMON'],e,20,0,0x800c) for e in(447,133))+h(C['GIVEEGG'],175,1)+h(C['GIVEEGG'],446,1)
    s=arranca2(open(rom,'rb').read(),sal,ex)
elif q=='hg':
    import types; import hg_lab_a as lab; sys.modules['lab']=lab; from hg2_lab2 import *; con(rom,mon(447,20)+mon(133,20)+mon(152,20)+h(293)+h(138,175,1)+h(138,447,1)+salto(33,600,398)+FIN,sal+'.nds'); s=frio(sal+'.nds'); s.S.clear(); s.t(600)
else:
    from dpg import *; con(open(rom,'rb').read(),h(96)+b''.join(h(150,e,n,0,0x800c) for e,n in((392,60),(447,20),(133,20)))+h(151,175,1)+h(151,446,1)+salto(342,138,848)+h(97,2),sal+'.nds'); s=E(sal+'.nds'); inicio(s); ordenes(s,'b*28 w400 up*2 w20 a w300 left w20 up w20 a w900')
s.foto(); L=lista(s); print('equipo',[(hex(p),*v) for p,v in L.items()]); vistos=dict(L); s.e.savestate.save_file(sal+'.dst')
for v in range(NE):
    ref=s.e.screenshot().convert('RGB').crop((0,192,256,384)); ok=False
    for j in range(90):
        s.t(16,K['left' if j//2%2 else 'right']); s.t(4)
        if j>1 and sum(ImageStat.Stat(ImageChops.difference(ref,s.e.screenshot().convert('RGB').crop((0,192,256,384)))).mean)>20: ok=True; break
    if not ok: print('sin encuentro'); s.foto(); break
    s.t(560); s.foto(); s.t(440); N={p:x for p,x in lista(s).items() if p not in vistos}; vistos.update(N); print(v,[(hex(p),*x) for p,x in N.items()]); s.toca(128,90,60); s.toca(128,175,60); s.t(500); s.k('b',6,30)
s.hoja(sal+'.png',6)
# muchos encuentros desde el mismo punto, cada vez con otra espera
if len(sys.argv)>5:
    n=0; tot=0; nat=set()
    for v in range(int(sys.argv[5])):
        s.e.savestate.load_file(sal+'.dst'); s.t(7+13*v); ref=s.e.screenshot().convert('RGB').crop((0,192,256,384)); ok=False
        for j in range(90):
            s.t(16,K['left' if j//2%2 else 'right']); s.t(4)
            if j>1 and sum(ImageStat.Stat(ImageChops.difference(ref,s.e.screenshot().convert('RGB').crop((0,192,256,384)))).mean)>20: ok=True; break
        if not ok: continue
        s.t(700); N=[(p,x) for p,x in lista(s).items() if p not in L and x[0]!=387]; tot+=len(N); n+=sum(x[3] for p,x in N); nat|={p%25 for p,_ in N}
    print('salvajes',tot,'variocolor',n,'naturalezas',len(nat))
