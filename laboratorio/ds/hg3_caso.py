import sys; sys.path.insert(0,'/tmp/hg3'); from lab2 import *
import json; M=json.load(open('/tmp/hg3/mapas.json')); q=sys.argv[1]; rom=sys.argv[2] if len(sys.argv)>2 else '/tmp/hg3/hgss_t.nds'
A=lambda n,w=90:[('a',1,w)]*n
def F(*f): return h(*[x for i in f for x in (31,i)])
def S(*f): return h(*[x for i in f for x in (30,i)])
ini=mon(447,70)+h(293)
agua=mon(131,100)+h(293)+h(139,0,0,57)+h(*[x for i in range(8) for x in (295,i)])
C={'mewtwo':(ini+F(773)+salto(M['D03R0103'],56,25,0),[('up',1,30)]+A(10)),
'zapdos':(ini+F(663)+salto(M['R10'],1419,185,0),[('up',1,30)]+A(12)),
'hooh':(ini+h(41,0x40FA,1)+S(0x10A)+salto(M['D17R0112'],15,27,0),[('up',1,60)]*12+[('a',1,240)]*36),
'lugia':(ini+h(41,0x40FA,1)+S(0x10B)+salto(M['D40R0104'],31,45,0),[('up',1,60)]*16+[('a',1,240)]*36),
'hooh2':(ini+F(0x242)+S(0x244)+salto(M['D17R0112'],15,27,0),[('up',1,60)]*14+[('a',1,150)]*14),
'lugia2':(agua+F(0x243)+S(0x245)+salto(M['D40R0104'],31,45,0),[('up',1,60)]*10+[('right',1,40)]*3+[('up',1,40)]*7+[('left',1,40)]*3+[('up',6,40)]*2+[('a',1,130)]*4+[('a',1,400)]+[('up',5,40)]*3+[('a',1,160)]*12),
'hooh3':(ini+F(0x244)+h(41,0x40FA,1)+salto(M['D17R0112'],15,27,0),[('up',1,60)]*13+[('a',1,240)]*42+[('up',1,60)]*5+[('a',1,170)]*10),
'lugia3':(agua+F(0x245)+h(41,0x40FA,1)+salto(M['D40R0104'],31,45,0),[('up',1,60)]*6+[('a',1,240)]*30+[('up',1,60)]*3+[('a',1,240)]*10+[('up',1,60)]*10+[('right',1,40)]*3+[('up',1,40)]*7+[('left',1,40)]*3+[('up',6,40)]*2+[('a',1,130)]*4+[('a',1,400)]+[('up',5,40)]*3+[('a',1,160)]*12),
'gyarados':(ini+F(483)+salto(M['T29'],525,72,0),[('up',1,30)]+A(12)),
'kyogre':(ini+h(125,535,1,RES)+F(721)+salto(M['D52R0102'],16,12,0),[('up',1,30)]+A(12)),
'electrode':(ini+h(41,0x40A9,4)+F(501,502,503)+salto(M['D35R0103'],22,12,2),[('left',1,30)]+A(10)),
'lapras':(ini+F(778)+salto(M['D25R0103'],18,89,0),[('up',1,30)]+A(10)),
'suicune':(ini+F(673)+salto(M['R25'],1421,38,0),[('up',1,30)]+A(12)),
'latios':(ini+F(780,781)+salto(M['T03'],1040,83,2),[('left',1,30)]+A(14)),
'snorlax':(ini+F(609)+salto(M['R11'],1353,304,3),[('right',1,30)]+A(14)),
'sudowoodo':(ini+F(450)+salto(M['R36'],414,246,3),[('right',1,30)]+A(12)),
'torre':(ini+F(457,458,459)+salto(M['D18R0102'],15,19,0),[('up',1,60)]*2+A(14)),
'onix':(mon(172,20)+h(293)+salto(M['T22R0601'],2,6,0),[('up',1,30)]+A(24,110)),
'prest':(ini+h(362)+bytes([6,20])+h(75)+S(0xBF)+F(0xABD)+salto(M['T24R0201'],5,6,0),[('up',1,30)]+A(4,130)+[('right',1,60)]+A(10,130)),
'surge':(mon(172,20)+h(293)+F(759)+salto(M['T11R0601'],19,11,0),[('up',1,30)]+A(18,110)),
'dodrio':(mon(172,20)+h(293)+salto(M['T30R0301'],5,6,0),[('up',1,30)]+A(24,110)),
}
cod,pasos=C[q]; f=con(rom,cod+FIN,f'/tmp/hg3/c_{q}.nds'); s=frio(f); s.S.clear(); s.t(420); s.foto()
if len(sys.argv)>3: pasos=pasos[:int(sys.argv[3])]
for t,n,e in pasos: s.k(t,n,e); s.foto()
if len(sys.argv)>3: s.S=s.S[:int(sys.argv[3])]
s.hoja(f'/tmp/hg3/c_{q}.png',8); import os; os.remove(f)
