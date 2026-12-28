import sys,json
# quién llama a una función: ll.py <hg|ss> <dir hex>
j,t=sys.argv[1],int(sys.argv[2],16); T=json.load(open(f'/tmp/hg4/{j}_ovs.json'))
for m in ['a9']+['ov'+k for k in T]:
    b=0x2000000 if m=='a9' else T[m[2:]][0]; d=open(f'/tmp/hg4/{j}_{m}.bin','rb').read()
    for i in range(0,len(d)-3,2):
        x=d[i]|d[i+1]<<8; y=d[i+2]|d[i+3]<<8
        if x>>11==0x1e and y>>11==0x1f:
            v=(x&0x7ff)<<12|(y&0x7ff)<<1; v=v-0x800000 if v&0x400000 else v
            if b+i+4+v==t: print(m,hex(b+i))
