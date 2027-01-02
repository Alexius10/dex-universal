# v2.09: partidas de prueba de HeartGold y SoulSilver. uso: hgsav.py rom salida [cuarto]: equipo, Huevo y mochila; en la Ruta 29 o, con «cuarto», donde empieza
import sys,types; sys.path.insert(0,'/home/claude/dex-universal/laboratorio/ds'); sys.path.insert(0,'/home/claude/tools/ds')
import hg_lab_a as lab; sys.modules['lab']=lab; from hg2_lab2 import *
rom,sal=sys.argv[1:3]; S=lambda *f: b''.join(h(30,x) for x in f); OB=lambda i,n=1:h(125,i,n,RES)
con(rom,S(0x11B,0x6a,0x6B,0x11C,0x11D)+mon(447,20)+mon(133,20)+h(293)+mon(152,20)+mon(249,50)+OB(4,7)+OB(492,3)+OB(499,2)+OB(485,5)+OB(17,9)+OB(328)+OB(149,4)+OB(420)+OB(57,2)+OB(137,1)+OB(450)+h(138,175,1)+(b'' if len(sys.argv)>3 else salto(33,600,398))+FIN,sal+'.nds')
s=frio(sal+'.nds'); s.S.clear(); s.t(600); s.foto(); s.k('x',1,80); s.foto(); s.e.savestate.save_file(sal+'.st'); s.hoja(sal+'.png',4)
# ROM que abre el PC al hablar: h(174,6,1,0,0,175)+h(158)+b'\0'+h(150)+h(174,6,1,1,0,175)
