from pt import *
print('arm9',hex(len(A9)),'ram',hex(R.arm9RamAddress),'entry',hex(R.arm9EntryAddress),'post',R.arm9PostData[:12].hex() if R.arm9PostData else None)
i=A9.find(bytes.fromhex('2106c0de')); print('módulo',hex(i)); s=i-28; v=[u32(A9,s+4*k) for k in range(7)]; print([hex(x) for x in v])
a,b,ini=v[0]-0x2000000,v[1]-0x2000000,v[2]
print('autoload:'); q=ini-0x2000000
for o in range(a,b,12): print('  dest',hex(u32(A9,o)),'tam',hex(u32(A9,o+4)),'bss',hex(u32(A9,o+8)),'en',hex(q)); q+=u32(A9,o+4)
print('overlays',len(OV),'comprimidos',sum(o.compressed for o in OV.values()))
mx=sorted((o.ramAddress+o.ramSize+o.bssSize,k) for k,o in OV.items())[-6:]; print([(hex(x),k) for x,k in mx]); print(sorted({hex(o.ramAddress) for o in OV.values()}))
import re
for n in (256,): 
    r=[(hex(m.start()),m.end()-m.start()) for m in re.finditer(rb'\x00{256,}|\xff{256,}',A9)]; print('huecos arm9',r[:20])
print('MT',dondequiera(h(264,337,352,347))); print('tienda común',dondequiera(h(4,1,3,3,2,4,17,1)));print('Jubileo',dondequiera(h(0x8f,14,0xffff)),dondequiera(h(137,14,0xffff)))
print('iniciales',dondequiera(w(387,390,393)))
