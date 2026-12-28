from j import *; import sys,json
def prueba(v,suf):
    s=J(f'/tmp/gs/{v}{suf}.gbc',f'/tmp/gs/{v}0.st'); M=s.M; R=s.pb.register_file
    T=json.load(open(f'/tmp/gs/{v}{suf}.json')); mal=0;n=0;nom=0
    s.k('b',20); s.t(60)
    def far(b,a,B=0,C=0):
        code=[0xf3,0x3e,b,0x21,a&255,a>>8,0x01,C,B,0xcf,0x18,0xfe]
        for i,x in enumerate(code): M[0xc3a0+i]=x
        R.SP=SP; R.PC=0xc3a0
        for _ in range(200):
            s.pb.tick()
            if 0xc3aa<=R.PC<=0xc3ab: return True
        return False
    SP=R.SP
    d=open(f'/tmp/gs/{v}{suf}.gbc','rb').read()
    rtp=0x4000+235312%0x4000; gtn=0x4000+235770%0x4000
    for t in T:
        if t['c']==12 and t['n']==2: continue
        M[0xd118]=t['c']; M[0xd11b]=t['n']; M[0xd116]=2
        if not far(0xe,rtp): print('no vuelve',t); mal+=1; break
        k=M[0xdd55]; got=[[M[0xdd5d+48*i],M[0xdd5d+48*i+31]] for i in range(k)]; n+=1
        if got!=t['e']: mal+=1; mal<4 and print(t,got)
        if t['c']!=12:
            far(0xe,gtn,t['n'],t['c'])
            b=[]; q=0xcf6b
            while M[q]!=0x50 and len(b)<12: b.append(M[q]); q+=1
            nom+= len(b)>0 and len(b)<12
    print(v,suf or 'normal','leídos',n,'mal',mal,'nombres',nom)
for v in ('oro','plata'):
    for x in ('','tras'): prueba(v,x)
