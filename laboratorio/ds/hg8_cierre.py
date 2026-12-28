import sys; sys.path.insert(0,'/tmp/hg4'); from men import *
import ndspy.rom
v,g,sal=sys.argv[1:4]; rom={'hg':'/tmp/t146_HeartGold.nds','ss':'/tmp/t146_SoulSilver.nds','hgt':'/tmp/hg6/hgss_t.nds','sst':'/tmp/hg6/ss_t.nds','hgx':'/tmp/todopt_IPKS.nds','ssx':'/tmp/todopt_IPGS.nds'}[g]
OB=lambda i,n=1:h(125,i,n,RES); B0=S(0x11B,0x6a); MED=lambda n:h(*[x for i in range(n) for x in (295,i)]); TF=lambda *l:h(*[x for i in l for x in (36,i)])
A=lambda n,w=120:[('a',1,w)]*n; bolsa=[('x',1,60),(40,115,150)]; med,i1,USAR=(48,16,60),(60,55,60),(48,144,150)
MO=OB(422)+OB(424)+OB(426)+OB(427)
T={'am1':(MED(8)+TF(264),47),'am3':(MED(8)+TF(264,245,247),52),'campeon':(MED(8)+TF(264,245,247,418,246,244),56),'k12':(MED(12)+TF(264,245,247,418,246,244),62),'k16':(MED(16)+TF(264,245,247,418,246,244),99)}
if v in T:
    c,n=T[v]; corre(rom,B0+mon(143,n)+h(293)+c+OB(50,5),bolsa+[med,i1,USAR]+A(5,140)+A(6,140),sal,500,12)
if v=='cascada': corre(rom,B0+mon(152,20)+h(293)+MED(16)+MO+salto(126,28,20,0),A(6)+[('up',5,40)]+A(6)+[('up',4,60)],sal,500,12)
if v=='remolino': corre(rom,B0+mon(152,20)+h(293)+MED(16)+MO+salto(95,214,339,0),A(6)+[('up',3,40)]+A(6)+[('up',4,60)],sal,500,12)
if v=='pared': corre(rom,B0+mon(152,20)+h(293)+MED(16)+MO+salto(151,89,396,0),[('up',1,30)]+A(6)+[('up',3,40)],sal,500,12)
if v=='celebi': corre(rom,B0+S(0xC6)+mon(251,90)+h(293)+salto(117,16,56,0),A(170,110),sal,500,14)
if v=='arceus': corre(rom,B0+mon(493,60)+h(293)+salto(113,441,288,0),[('up',4,30,16)]+A(150,110),sal,500,14)
if v=='ray': corre(rom,B0+V(0x40F9,5)+mon(382,70)+h(293)+OB(1,5)+salto(526,16,28,0),A(24,130)+[('up',9,30,16)]+A(8,200),sal,500,12)
if v=='inicio': corre(rom,B0+mon(int(sys.argv[4]),int(sys.argv[5]))+h(293)+h(213,20,0,0),A(26,140),sal,500,12)
if v=='pichu': # la prueba salta solo la comprobación de variocolor
    r=ndspy.rom.NintendoDSRom.fromFile(rom); a=bytearray(r.arm9); o=0x46aee if 'hgss' in rom else 0x46af6; assert a[o:o+2]==b'\x0c\xd0'; a[o:o+2]=b'\xc0\x46'; r.arm9=bytes(a); t=f'/tmp/hg8/pichu_{g}.nds'; open(t,'wb').write(r.save())
    corre(t,B0+mon(172,30)+h(293)+salto(117,16,56,0),A(75,120),sal,500,14)
if v=='rem2': corre(rom,B0+mon(152,20)+h(293)+MED(16)+MO+salto(31,804,400,1),A(6)+[('down',1,40)]*4+A(5)+[('down',2,60)]*3+A(6)+[('down',4,60)],sal,500,12)
if v=='sinjoh': corre(rom,B0+mon(493,60)+h(293)+h(31,0x2DC)+V(0x40FB,7)+salto(522,16,20,0),[lambda s:[s.k('a',1,130) for i in range(75)]]+[('left',4,30),('down',1,30),('up',2,30)]+A(80,130),sal,500,14)
if v=='sinjoh2': corre(rom,B0+V(0x4104,1)+mon(493,60)+h(293)+V(0x4102,1)+V(0x4103,1)+V(0x40FB,13)+salto(522,20,18,0),[('up',4,30)]+A(70,130),sal,500,14)
if v=='giov': corre(rom,B0+S(0xC6)+mon(251,90)+h(293)+salto(117,16,56,0),A(168,110)+[lambda s:s.S.clear()]+A(90,160),sal,500,14)
