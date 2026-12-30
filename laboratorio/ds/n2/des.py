# des.py juego trozo dir [n]
import sys,json,struct
from capstone import *
def abre(G,n):
    D=f'/tmp/n2/{G}'
    if n in('arm9','9'): return open(D+'/arm9.bin','rb').read(),0x2004000
    return open(f'{D}/ov/{n}.bin','rb').read(),int(next(o[1] for o in json.load(open(D+'/ov.json')) if o[0]==int(n)),16)
M=Cs(CS_ARCH_ARM,CS_MODE_THUMB)
def des(G,n,a,k=40,stop=False):
    d,b=abre(G,n); p=a-b; out=[]
    while k>0 and p<len(d):
        L=list(M.disasm(d[p:p+4],b+p,1))
        if not L: out.append((b+p,'dw',d[p:p+2].hex(),None)); p+=2; k-=1; continue
        i=L[0]; q=None
        if i.mnemonic.startswith('ldr') and 'pc' in i.op_str:
            r=((b+p+4)&~3)+int(i.op_str.split('#')[1].rstrip(']'),0); q=int.from_bytes(d[r-b:r-b+4],'little')
        out.append((i.address,i.mnemonic,i.op_str,q)); p+=i.size; k-=1
        if stop and (i.mnemonic=='pop' and 'pc' in i.op_str or i.mnemonic=='bx' and i.op_str=='lr'): break
    return out
if __name__=='__main__':
    for x in des(sys.argv[1],sys.argv[2],int(sys.argv[3],16),int(sys.argv[4]) if len(sys.argv)>4 else 40): print(hex(x[0]),x[1],x[2],'' if x[3] is None else '; ='+hex(x[3]))
