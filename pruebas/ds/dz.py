# dz.py rom arm9|N(overlay) dir [n]: desensambla (Thumb; con A delante de la dirección, ARM). También: dz.py rom sacar carpeta (todo el código, para buscar)
import sys,ndspy.rom,ndspy.codeCompression as cc
from capstone import *
r=ndspy.rom.NintendoDSRom.fromFile(sys.argv[1]); O=r.loadArm9Overlays() if sys.argv[2]=='sacar' or sys.argv[2]!='arm9' else {}
def arm9():
    a=r.arm9
    try: a=cc.decompress(a)
    except Exception: pass
    return a,r.arm9RamAddress
if sys.argv[2]=='sacar':
    import os; os.makedirs(sys.argv[3],exist_ok=True); a,b=arm9(); open(f'{sys.argv[3]}/arm9_{b:x}.bin','wb').write(a)
    for i,o in O.items(): open(f'{sys.argv[3]}/ov{i}_{o.ramAddress:x}.bin','wb').write(o.data)
    raise SystemExit
d,b=arm9() if sys.argv[2]=='arm9' else (O[int(sys.argv[2])].data,O[int(sys.argv[2])].ramAddress)
arm=sys.argv[3][0]=='A'; a=int(sys.argv[3].lstrip('A'),16); n=int(sys.argv[4]) if len(sys.argv)>4 else 40; m=Cs(CS_ARCH_ARM,CS_MODE_ARM if arm else CS_MODE_THUMB); p=a-b; k=0
while k<n and p<len(d):
    L=list(m.disasm(d[p:p+4],b+p,1)); 
    if not L: print(hex(b+p),'dw',d[p:p+2].hex()); p+=2; k+=1; continue
    i=L[0]; x=''
    if 'pc' in i.op_str and i.mnemonic.startswith('ldr'):
        try: q=((b+p+4)&~3)+int(i.op_str.split('#')[1].rstrip(']'),0); x=' ; ='+hex(int.from_bytes(d[q-b:q-b+4],'little'))
        except Exception: pass
    print(hex(i.address),i.mnemonic,i.op_str+x); p+=i.size; k+=1
