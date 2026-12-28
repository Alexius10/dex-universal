import sys,json,struct; from capstone import *
g,mod,a,b=sys.argv[1:5]; a=int(a,16);b=int(b,16); d=open(f'/tmp/bin_{g}/{mod}.bin','rb').read(); R=json.load(open(f'/tmp/bin_{g}/ram.json'))[mod]
md=Cs(CS_ARCH_ARM,CS_MODE_THUMB); o=a
while o<b:
    l=list(md.disasm(d[o:o+4],R+o,1))
    if not l: print(f'{o:x}: .short {d[o+1]:02x}{d[o]:02x}'); o+=2; continue
    i=l[0]; t=''
    if i.mnemonic.startswith('ldr') and 'pc' in i.op_str and '#' in i.op_str: 
        q=((R+o+4)&~3)+int(i.op_str.split('#')[1].rstrip(']'),16 if '0x' in i.op_str else 10)-R; t=f' ; ={struct.unpack("<I",d[q:q+4])[0]:#x}'
    print(f'{o:x}: {d[o:o+i.size].hex()} {i.mnemonic} {i.op_str}{t}'); o+=i.size
