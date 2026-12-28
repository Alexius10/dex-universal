import sys,struct,ndspy.rom,ndspy.narc
R=ndspy.rom.NintendoDSRom.fromFile('/home/claude/roms/ds/hgss.nds'); N=lambda p: ndspy.narc.NARC(R.getFileByName(p)).files
mx=N('a/0/4/1'); ld=N('a/0/6/5'); print(len(mx),len(ld))
def matriz(i):
    d=mx[i]; w,h,hh,ha,n=d[0],d[1],d[2],d[3],d[4]; o=5+n
    if hh: H=struct.unpack_from('<%dH'%(w*h),d,o); o+=2*w*h
    else: H=None
    if ha: o+=w*h
    return w,h,H,struct.unpack_from('<%dH'%(w*h),d,o)
def perm(i):
    d=ld[i]; e=struct.unpack_from('<H',d,18)[0]; return struct.unpack_from('<1024H',d,20+e)
def tile(m,x,z):
    w,h,H,M=m; k=(z//32)*w+x//32; return (H[k] if H else None), perm(M[k])[(z%32)*32+x%32]
if __name__=='__main__':
    m=matriz(0); print(m[0],m[1]); w,h,H,M=m; print([ (k%w,k//w) for k in range(w*h) if H and H[k]==33])
    for z in range(384,416):
        print(z,''.join({True:'#',False:'.'}[bool(t>>15)] if (t&255)!=2 else 'h' for t in [tile(m,x,z)[1] for x in range(576,672)]))
    t=N('a/2/5/2')[33]; print(struct.unpack_from('<2H',t),[struct.unpack_from('<2H',t,76+4*i) for i in range((len(t)-76)//4)][:60])
    for i,d in enumerate(mx):
        ww=matriz(i)
        if ww[2] and any(q in (487,343,357) for q in ww[2]): print('matriz',i,ww[0],ww[1],[(q,k%ww[0],k//ww[0]) for k,q in enumerate(ww[2]) if q in range(343,358) or q==487])
