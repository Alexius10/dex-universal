from pt import *; from capstone import *
md=Cs(CS_ARCH_ARM,CS_MODE_THUMB); md.skipdata=True
o=OV[78]; d=bytes(o.data); B=o.ramAddress
def dis(a,z):
    for x in md.disasm(d[a-B:z-B],a): 
        e=''
        if x.mnemonic=='ldr' and 'pc' in x.op_str:
            imm=int(x.op_str.split('#')[1].rstrip(']'),16) if '#' in x.op_str else 0; e='  ; '+hex(u32(d,((x.address+4)&~3)+imm-B))
        print(hex(x.address),x.mnemonic,x.op_str,e)
for v in (387,390,393,0x186,0xc3): print(v,[hex(B+i) for i in range(0,len(d)-3,4) if u32(d,i)==v])
dis(0x21d2b10,0x21d2b4c)
for v in (387,): 
    for i in range(0,len(d)-3,4):
        if u32(d,i)==v and B+i!=0x21d2b40: print('--'); dis(B+i-0x50,B+i+8)
