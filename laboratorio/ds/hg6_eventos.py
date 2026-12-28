import sys; sys.path.insert(0,'/tmp/hg4'); from men import *
v,g,sal=sys.argv[1:4]; rom=f'/tmp/hg6/{g}.nds' if '_' in g else f'/home/claude/roms/ds/{g}.nds'
B0=S(0x11B,0x6a); A=lambda n,w=100:[('a',1,w)]*n
OB=lambda i,n=1:h(125,i,n,RES)
if v=='museo': corre(rom,B0+mon(152,60)+h(293)+OB(1,5)+salto(471,23,6,3),[('right',3,30,16)]+A(46,110),sal,500,10)
if v=='celebi': corre(rom,B0+S(0xC6)+mon(251,50)+h(293)+salto(117,16,56,0),A(int(sys.argv[4]) if len(sys.argv)>4 else 40,120),sal,500,10)
if v=='arceus': corre(rom,B0+mon(493,60)+h(293)+salto(113,441,288,0),[('up',4,30,16)]+A(60,120),sal,500,10)
if v=='shaymin': corre(rom,B0+S(0xB5)+mon(492,50)+h(293)+salto(184,5,8,0),[('a',1,60)]+A(16,150),sal,500,10)
if v=='latios': corre(rom,B0+mon(152,60)+h(293)+OB(1,5)+OB(536)+V(0x4083,2)+V(0x4043,int(sys.argv[4]) if len(sys.argv)>4 else 0)+salto(51,int(sys.argv[5]),int(sys.argv[6]),1),A(50,130),sal,600,10)
if v=='oak': corre(rom,B0+S(0x185)+V(0x40F9,4)+mon(int(sys.argv[4]),50)+h(293)+salto(505,8,7,0),A(30,130),sal,500,10)
if v=='ray': corre(rom,B0+V(0x40F9,5)+mon(382,70)+h(293)+OB(1,5)+salto(526,16,28,0),A(24,130)+[('up',9,30,16)]+A(8,200),sal,500,10)
if v=='lati2':
    def paso(s):
        for i in range(8): s.k('left',1,40,16)
        s.foto()
    corre(rom,B0+mon(152,60)+h(293)+OB(1,5)+OB(536)+V(0x4083,2)+salto(51,1048,78,1),A(9,130)+[('down',1,40,16),paso]+A(12,200)+[('up',1,40,16),paso]+A(12,200),sal,600,10)
