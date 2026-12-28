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
    s=J(rom,f'/tmp/gs/{v}2.st'); M=s.M; s.k('b',12); ns=[]
    M[0xd5b7]=1; M[0xd5b8]=0x20; M[0xd5b9]=5; M[0xd5ba]=0xff
    s.k('start',1,60); s.foto('e0'); ns.append('e0')
    for i,x in enumerate(['down']*(1 if len(sys.argv)<2 else int(sys.argv[1]))+['a','a','a','a']): s.k(x,1,50); s.foto(f'e{i+1}'); ns.append(f'e{i+1}')
    for i in range(30):
        s.k('a',1,140); s.foto(f'f{i}'); ns.append(f'f{i}')
    print('especie',M[0xda2a],'nivel',M[0xda2a+31],'movs',[M[0xda2a+2+k] for k in range(4)],'(131 a 31, con 58 Rayo Hielo)')
    hoja(ns[-14:],f'/tmp/gs/evo_{v}.png',6)

    # piedra: Piedra Lunar (8) con Clefairy (35) y Dratini
    s=J(rom,f'/tmp/gs/{v}2.st'); M=s.M; s.k('b',12); M[0xd5b7]=1; M[0xd5b8]=0x08; M[0xd5b9]=5; M[0xd5ba]=0xff
    M[0xda22]=2; M[0xda24]=35; M[0xda25]=0xff
    for k in range(48): M[0xda2a+48+k]=M[0xda2a+k]
    M[0xda2a+48]=35
    s.k('start',1,60); s.k('down',1,40); s.k('a',1,60); s.k('a',1,60); s.k('a',1,120); s.foto('pie'); s.k('down',1,30); s.k('a',1,900); s.foto('pie2'); s.k('a',8,150); s.foto('pie3'); print('piedra: especie 2',M[0xda2a+48],'(36)'); hoja(['pie','pie2','pie3'],f'/tmp/gs/pie_{v}.png',3)

