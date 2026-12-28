# rt.py rom estado_in estado_out "secuencia" [inyectar]
import sys
from pyboy import PyBoy
rom, ein, eout, seq = sys.argv[1:5]; iny = len(sys.argv) > 5
pb=PyBoy(rom, window='null', sound_emulated=False, ram_file=open('/home/claude/p251/s.sav','rb'))
def t(n):
    for _ in range(n): pb.tick()
pb.load_state(open(ein,'rb')); M=pb.memory
if iny:
    sp=int(sys.argv[5],16) if sys.argv[5] != '1' else 1; lv=int(sys.argv[6]) if len(sys.argv)>6 else 30
    M[0xdcd7]=1; M[0xdcd8]=sp; M[0xdcd9]=0xff
    b=0xdcdf
    for i in range(0x30): M[b+i]=0
    M[b]=sp; M[b+2]=0x21; M[b+0x17]=35; M[b+0x1f]=lv; M[b+0x22]=0; M[b+0x23]=50; M[b+0x24]=0; M[b+0x25]=50
    for i in range(10): M[b+0x26+i]= 30 if i%2 else 0
    for i,c in enumerate([0x81,0x94,0x8b,0x81,0x80,0x50]): M[0xde41+i]=c
    for i,c in enumerate([0x80,0x50]): M[0xddff+i]=c
    M[0xd8bc]=1; M[0xd8bd]=0x2d; M[0xd8be]=0xff
    import os
    mon=int(os.environ.get('MONEY','1000')); M[0xd84e]=mon>>16; M[0xd84f]=(mon>>8)&255; M[0xd850]=mon&255
    for i,mv in enumerate([int(x) for x in os.environ.get('MOVES','33').split(',')]): M[b+2+i]=mv; M[b+0x17+i]=10
    its=[int(x,16) for x in os.environ.get('ITEMS','').split(',') if x]
    M[0xd892]=len(its)
    for i,x in enumerate(its): M[0xd893+2*i]=x; M[0xd894+2*i]=1
    M[0xd893+2*len(its)]=0xff
for tok in seq.split():
    if tok[0]=='w': t(int(tok[1:])); continue
    k,_,n=tok.partition('*'); n=int(n or 1)
    for _ in range(n):
        d=k in ('up','down','left','right'); pb.button(k,8); t(20 if d else 40)
t(40)
pb.save_state(open(eout,'wb')); pb.screen.image.resize((320,288)).save(eout+'.png')
print('moves', [M[0xdcdf+2+i] for i in range(4)], 'pp', [M[0xdcdf+0x17+i] for i in range(4)], 'money', M[0xd84e]<<16|M[0xd84f]<<8|M[0xd850], 'cf74', hex(M[0xcf74]), 'lista', [hex(M[0xd2a0+i]) for i in range(12)])
