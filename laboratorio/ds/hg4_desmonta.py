import sys; from capstone import *
# dis.py <hg|ss> <a9|ovN> <dir hex> <n bytes>
import json; j,m,a,n=sys.argv[1:5]; a=int(a,16); T=json.load(open(f'/tmp/hg4/{j}_ovs.json')); b=0x2000000 if m=='a9' else T[m[2:]][0]
d=open(f'/tmp/hg4/{j}_{m}.bin','rb').read(); c=Cs(CS_ARCH_ARM,CS_MODE_THUMB); o=a-b; e=o+int(n,0)
while o<e:
    r=list(c.disasm(d[o:o+4],b+o,1))
    if not r: print(hex(b+o),d[o:o+2].hex()); o+=2; continue
    i=r[0]; s=''
    if 'pc, #' in i.op_str and i.mnemonic=='ldr': q=((b+o+4)&~3)+int(i.op_str.split('#')[1].rstrip(']'),0)-b; s='; '+hex(int.from_bytes(d[q:q+4],'little'))
    print(hex(i.address)[2:],i.bytes.hex(),i.mnemonic,i.op_str,s); o+=i.size
