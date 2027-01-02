# lectura y escritura de sectores aparte de Fragua, para no probarla consigo misma
import struct
U=0xf80
class P:
    def __init__(s,b,f): # f: 'e' o 'rs'
        s.b=bytearray(b); s.t=(0xf2c,0x3d88) if f=='e' else (0x890,0x3ac0); c=[]
        for k in(0,1):
            d={}
            for i in range(14):
                o=(k*14+i)*4096; i_,ck,fi,n=struct.unpack_from('<HHII',s.b,o+0xff4)
                if fi==0x8012025 and i_<14 and ck==s.suma(o,i_): d[i_]=o; cn=n
            c.append((cn,d) if len(d)==14 else (-1,None))
        s.n,s.s=max(c,key=lambda x:x[0]); s.cs=[x[0] for x in c]
    def tam(s,i): return s.t[0] if i==0 else min(U,s.t[1]-(i-1)*U) if i<5 else min(U,0x83d0-(i-5)*U)
    def suma(s,o,i):
        a=sum(struct.unpack_from(f'<{s.tam(i)//4}I',s.b,o))&0xffffffff; return ((a>>16)+a)&0xffff
    def pon(s,bl,o,d):
        for x in d:
            i={'j':0,'p':1,'c':5}[bl]+o//U; s.b[s.s[i]+o%U]=x; o+=1
    def lee(s,bl,o,n): return bytes(s.b[s.s[{'j':0,'p':1,'c':5}[bl]+(o+k)//U]+(o+k)%U] for k in range(n))
    def fin(s):
        for i,o in s.s.items(): struct.pack_into('<H',s.b,o+0xff6,s.suma(o,i))
        return bytes(s.b)
