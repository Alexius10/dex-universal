import sys
R=['b','c','d','e','h','l','[hl]','a']; RP=['bc','de','hl','sp']; RP2=['bc','de','hl','af']; CC=['nz','z','nc','c']
ALU=['add a,','adc a,','sub ','sbc a,','and ','xor ','or ','cp ']
def dis(d,pc,base):
    o=d[pc]; n=lambda:d[pc+1]; nn=lambda:d[pc+1]|d[pc+2]<<8
    rel=lambda: (pc+2+((n()^0x80)-0x80))
    a=lambda off: hex((off-base)%0x4000+(0x4000 if base>=0x4000 else 0)) if True else ''
    x,y,z=o>>6,(o>>3)&7,o&7; p,q=y>>1,y&1
    if o==0xcb:
        c=d[pc+1]; X,Y,Z=c>>6,(c>>3)&7,c&7
        ops=['rlc','rrc','rl','rr','sla','sra','swap','srl']
        return 2,(f"{ops[Y]} {R[Z]}" if X==0 else f"{['','bit','res','set'][X]} {Y},{R[Z]}")
    if x==1: return 1,('halt' if o==0x76 else f"ld {R[y]},{R[z]}")
    if x==2: return 1,f"{ALU[y]}{R[z]}"
    if x==0:
        if z==0:
            if y==0: return 1,'nop'
            if y==1: return 3,f"ld [{hex(nn())}],sp"
            if y==2: return 2,'stop'
            if y==3: return 2,f"jr {hex(rel())}"
            return 2,f"jr {CC[y-4]},{hex(rel())}"
        if z==1: return (3,f"ld {RP[p]},{hex(nn())}") if q==0 else (1,f"add hl,{RP[p]}")
        if z==2: return 1,['ld [bc],a','ld a,[bc]','ld [de],a','ld a,[de]','ld [hli],a','ld a,[hli]','ld [hld],a','ld a,[hld]'][y]
        if z==3: return 1,(f"inc {RP[p]}" if q==0 else f"dec {RP[p]}")
        if z==4: return 1,f"inc {R[y]}"
        if z==5: return 1,f"dec {R[y]}"
        if z==6: return 2,f"ld {R[y]},{hex(n())}"
        return 1,['rlca','rrca','rla','rra','daa','cpl','scf','ccf'][y]
    if z==0:
        if y<4: return 1,f"ret {CC[y]}"
        return [(2,f"ldh [ff{n():02x}],a"),(2,f"add sp,{n()}"),(2,f"ldh a,[ff{n():02x}]"),(2,f"ld hl,sp+{n()}")][y-4]
    if z==1:
        if q==0: return 1,f"pop {RP2[p]}"
        return 1,['ret','reti','jp hl','ld sp,hl'][p]
    if z==2:
        if y<4: return 3,f"jp {CC[y]},{hex(nn())}"
        return [(1,'ld [c],a'),(3,f"ld [{hex(nn())}],a"),(1,'ld a,[c]'),(3,f"ld a,[{hex(nn())}]")][y-4]
    if z==3:
        if y==0: return 3,f"jp {hex(nn())}"
        if y==6: return 1,'di'
        if y==7: return 1,'ei'
        return 1,f"db {hex(o)}"
    if z==4: return (3,f"call {CC[y]},{hex(nn())}") if y<4 else (1,f"db {hex(o)}")
    if z==5:
        if q==0: return 1,f"push {RP2[p]}"
        return (3,f"call {hex(nn())}") if p==0 else (1,f"db {hex(o)}")
    if z==6: return 2,f"{ALU[y]}{hex(n())}"
    return 1,f"rst {hex(y*8)}"
d=open(sys.argv[1],'rb').read(); pc=int(sys.argv[2],16); end=pc+int(sys.argv[3])
while pc<end:
    l,s=dis(d,pc,0); bank=pc//0x4000; ad=pc%0x4000+(0x4000 if bank else 0)
    print(f"{pc:06x} {bank:02x}:{ad:04x}  {' '.join('%02x'%b for b in d[pc:pc+l]):10s} {s}"); pc+=l
