from pt import *; from capstone import *
md=Cs(CS_ARCH_ARM,CS_MODE_THUMB)
def dis(d,base,o,n=24):
    for x in md.disasm(d[o:o+n],base+o): print('   ',hex(x.address),x.mnemonic,x.op_str)
# cmp rX,#100
for nom,d,b in [('arm9',A9,0x2000000)]+[(f'ov{k}',bytes(o.data),o.ramAddress) for k,o in OV.items()]:
    r=[i for i in range(0,len(d)-1,2) if d[i]==0x64 and 0x28<=d[i+1]<=0x2f]
    if r and (nom in('arm9','ov5','ov6','ov13','ov16')): print(nom,'cmp #100:',[hex(b+i) for i in r])
# opciones: mov #0xf ; bic ; mov #1 ; orr ; strh
for i in range(0,0x100000,2):
    v=[u16(A9,i+2*k) for k in range(8)]
    if (v[0]&0xf8ff)==0x200f and (v[1]&0xffc0)==0x4380 and (v[2]&0xf8ff)==0x2001 and (v[3]&0xffc0)==0x4300 and (v[4]&0xf800)==0x8000: print('opciones?',hex(i+0x2000000)); dis(A9,0x2000000,i-6,50)
# repelente: ldrb;cmp #0;beq;sub #1;strb
d=bytes(OV[6].data)
for i in range(0,len(d)-12,2):
    v=[u16(d,i+2*k) for k in range(7)]
    if (v[0]&0xf800)==0x7800 and (v[1]&0xf8ff)==0x2800 and (v[2]&0xff00) in(0xd000,0xd900) and (v[3]&0xfe3f|0)==(0x1e00|(v[3]&0x3f)|0)&0xfe3f|0 and any((q&0xf800)==0x7000 for q in v[3:6]): print('repelente? ov6',hex(OV[6].ramAddress+i)); dis(d,OV[6].ramAddress,i-4,28)
