import sys, struct, collections
d=open(sys.argv[1],'rb').read()
c=collections.Counter()
for i in range(0,len(d)-3,4):
    v=struct.unpack_from('<I',d,i)[0]
    if 0x08000000<=v<0x0A000000: c[v]+=1
lim=int(sys.argv[2],16) if len(sys.argv)>2 else 0x1000000
DEC={0:' ',0xff:'|'}
for i in range(26): DEC[0xbb+i]=chr(65+i); DEC[0xd5+i]=chr(97+i)
for a,n in c.most_common(4000):
    o=a-0x08000000
    if o<lim or n<6: continue
    s=''.join(DEC.get(b,'·') for b in d[o:o+16])
    print(hex(o), n, d[o:o+16].hex(), s)
