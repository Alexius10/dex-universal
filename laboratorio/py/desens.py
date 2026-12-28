import sys, capstone, struct
d=open(sys.argv[1],'rb').read()
a=int(sys.argv[2],16); n=int(sys.argv[3],0) if len(sys.argv)>3 else 0x60
md=capstone.Cs(capstone.CS_ARCH_ARM, capstone.CS_MODE_THUMB)
for i in md.disasm(d[a:a+n], 0x08000000+a):
    extra=''
    if i.mnemonic=='ldr' and 'pc' in i.op_str:
        off=int(i.op_str.split('#')[1].rstrip(']'),16); la=((i.address+4)&~3)+off
        extra='  ; =%08x'%struct.unpack('<I',d[la-0x08000000:la-0x08000000+4])[0]
    print('%08x  %-8s %s%s'%(i.address,i.mnemonic,i.op_str,extra))
