from pt import *; from capstone import *; import struct
md=Cs(CS_ARCH_ARM,CS_MODE_THUMB); md.skipdata=True
o78=OV[78]; d78=bytes(o78.data); B78=o78.ramAddress
def bls(d,B,dst):
    r=[]
    for i in range(0,len(d)-3,2):
        a,b=u16(d,i),u16(d,i+2)
        if a>>11==0x1e and b>>11==0x1f:
            v=((a&0x7ff)<<12)|((b&0x7ff)<<1); v-=(v&0x400000)<<1
            if B+i+4+v==dst: r.append(B+i)
    return r
def dis(d,B,a,z):
    for x in md.disasm(d[a-B:z-B],a):
        e=''
        if x.mnemonic=='ldr' and '[pc' in x.op_str:
            q=((x.address+4)&~3)+int(x.op_str.split('#')[1].rstrip(']'),16)-B
            if q+4<=len(d): e='  ; '+hex(u32(d,q))
        print(hex(x.address),x.mnemonic,x.op_str,e)
if __name__=='__main__':
    print('llamadas a GetSelectedSpecies',[hex(x) for x in bls(d78,B78,0x21d2b1c)])
    for s in bls(d78,B78,0x21d2b1c): print('--'); dis(d78,B78,s-16,s+18)
    # MakePokemonSprites: tres llamadas seguidas
    import collections
    # SystemVars: patrón 387/390/393 en arm9
    for i in range(0,len(A9)-3,4):
        if u32(A9,i)==387: print('387 en',hex(0x2000000+i),[u32(A9,i+4*k) for k in range(-2,4)])
