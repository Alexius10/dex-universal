import sys,json,re; sys.path.insert(0,'/tmp/n2'); from des import *
G=sys.argv[1]; T=[int(x,16) for x in sys.argv[2].split(',')]
ovs=['9']+[str(o[0]) for o in json.load(open(f'/tmp/n2/{G}/ov.json'))]
for n in ovs:
    d,b=abre(G,n)
    for p in range(0,len(d)-3,2):
        h=d[p]|d[p+1]<<8; h2=d[p+2]|d[p+3]<<8
        if h>>11==0x1e and h2>>11 in(0x1f,0x1d):
            o=((h&0x7ff)<<12|(h2&0x7ff)<<1); o=o-(1<<23) if o&(1<<22) else o; t=(b+p+4+o)&~(3 if h2>>11==0x1d else 0)
            if t in T: print(n,hex(b+p),'->',hex(t))
    for p in range(0,len(d)-3,4):
        v=struct.unpack_from('<I',d,p)[0]
        if v&1 and v-1 in T: print(n,'puntero',hex(b+p),hex(v))
