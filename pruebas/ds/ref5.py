# ref5.py dir[,dir] [ov..]: quién llama (bl/blx) o apunta (palabra) a esas direcciones, en el código sacado de Negro (/tmp/nb/cod_negro). Con ov, solo esos
import glob,struct,sys,re
T=[int(x,16) for x in sys.argv[1].split(',')]; O=sys.argv[2:]
for f in sorted(glob.glob('/tmp/nb/cod_negro/*.bin')):
    n=f.split('/')[-1].split('_')[0]
    if O and n not in O: continue
    b=int(re.search(r'_([0-9a-f]+)\.bin',f)[1],16); d=open(f,'rb').read(); w=struct.unpack(f'<{len(d)//2}H',d[:len(d)//2*2])
    for i in range(len(w)-1):
        if w[i]>>11==30 and w[i+1]>>11 in (31,29):
            off=((w[i]&0x7ff)<<12)|((w[i+1]&0x7ff)<<1); off-=(off&0x400000)*2; t=b+i*2+4+off; t&=~3 if w[i+1]>>11==29 else ~0
            if t in T: print(n,'llama',hex(b+i*2),'->',hex(t))
        if i%2==0 and (w[i]|w[i+1]<<16)&~1 in T: print(n,'apunta',hex(b+i*2),'->',hex((w[i]|w[i+1]<<16)&~1))
