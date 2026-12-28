from j import *; import json,sys
for v in ('oro','plata'):
    rom=f'/tmp/gs/evo_{v}.gbc'; D=json.load(open(f'/tmp/gs/evo_{v}.json')); d=open(rom,'rb').read()
    s=J(rom,f'/tmp/gs/{v}2.st'); M=s.M; R=s.pb.register_file; s.k('b',10); SP=R.SP; BK=d[0x8bab]; print(v,'banco',hex(BK))
    def far(b,a):
        for i,x in enumerate([0xf3,0x11,0x00,0xcf,0x3e,b,0x21,a&255,a>>8,0xcf,0xf5,0xc1,0x18,0xfe]): M[0xc3a0+i]=x
        R.SP=SP; R.PC=0xc3a0
        for _ in range(300):
            s.pb.tick()
            if 0xc3ac<=R.PC<=0xc3ad: return True
        return False
    fill=0x4000+0x424ee%0x4000; pre=0x4000+0x4279e%0x4000; m1=m2=0
    for e in D:
        for nv in (7,33,70,100):
            M[0xd004]=e['n']; M[0xd040]=nv; M[0xd1e8]=0
            for k in range(4): M[0xcf00+k]=0
            sk=[l for l in open('/home/claude/ref/symgs/pokegold.sym') if l.endswith(' wSkipMovesBeforeLevelUp\n') or l.endswith(' wEvolutionOldSpecies\n')] if e['n']==1 and nv==7 else sk
            for l in sk: M[int(l[3:7],16)]=0
            assert far(BK,fill),(e,nv)
            q=[]
            for a,m in e['nv']:
                if a>nv: break
                if m in q: continue
                q=(q+[m])[-4:]
            got=[x for x in (M[0xcf00+k] for k in range(4)) if x]
            if got!=q: m1+=1; m1<3 and print(e['n'],nv,q,got)
        M[0xd004]=e['n']; far(BK,pre); esp=next((x['n'] for x in D if e['n'] in x['ev'][:9]),e['n'])
        if M[0xd004]!=esp: m2+=1; m2<4 and print('pre',e['n'],esp,M[0xd004])
    print(v,'FillMoves mal',m1,'GetPreEvolution mal',m2)
    # Caramelo Raro desde el menú
    s=J(rom,f'/tmp/gs/{v}2.st'); M=s.M; s.k('b',12); ns=[]
    M[0xd5b7]=1; M[0xd5b8]=0x20; M[0xd5b9]=5; M[0xd5ba]=0xff
    s.k('start',1,60); s.foto('e0'); ns.append('e0')
    for i,x in enumerate(['down']*(1 if len(sys.argv)<2 else int(sys.argv[1]))+['a','a','a','a']): s.k(x,1,50); s.foto(f'e{i+1}'); ns.append(f'e{i+1}')
    for i in range(16):
        s.k('a',1,140); s.foto(f'f{i}'); ns.append(f'f{i}')
    print('especie',M[0xda2a],'nivel',M[0xda2a+31],'movs',[M[0xda2a+2+k] for k in range(4)],'(131 a 31, con 58 Rayo Hielo)')
    hoja(ns,f'/tmp/gs/evo_{v}.png',6)
