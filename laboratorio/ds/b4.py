from b2 import *
def tgt(d,B,i):
    a,b=u16(d,i),u16(d,i+2)
    if a>>11==0x1e and b>>11==0x1f:
        v=((a&0x7ff)<<12)|((b&0x7ff)<<1); v-=(v&0x400000)<<1; return B+i+4+v
c=[(B78+i,tgt(d78,B78,i)) for i in range(0,len(d78)-3,2) if tgt(d78,B78,i)]
for k in range(len(c)-2):
    if c[k][1]==c[k+1][1]==c[k+2][1] and B78<=c[k][1]<B78+len(d78) and c[k+2][0]-c[k][0]<40: print([hex(x) for x in c[k]],hex(c[k+2][0]))
i=next(i for i in range(0,len(d78)-3,2) if u32(d78,i) and tgt(d78,B78,i)==0x2005858)
