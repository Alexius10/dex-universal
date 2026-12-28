import ndspy.rom, ndspy.narc, ndspy.codeCompression as cc, struct
R=ndspy.rom.NintendoDSRom.fromFile('/home/claude/roms/pt/PKPLT(ES).nds')
A9=bytes(R.arm9); OV=R.loadArm9Overlays(); u16=lambda d,o:struct.unpack_from('<H',d,o)[0]; u32=lambda d,o:struct.unpack_from('<I',d,o)[0]
def narc(p): return ndspy.narc.NARC(R.getFileByName(p)).files
def todos(d,b):
    r=[];i=d.find(b)
    while i>=0: r.append(i); i=d.find(b,i+1)
    return r
h=lambda *x:struct.pack('<%dH'%len(x),*x); w=lambda *x:struct.pack('<%dI'%len(x),*x)
def dondequiera(b,n=6):
    o=[('arm9',hex(i+0x2000000)) for i in todos(A9,b)]
    for k,v in OV.items(): o+=[(f'ov{k}',hex(i),hex(v.ramAddress+i)) for i in todos(bytes(v.data),b)]
    return o[:n]
