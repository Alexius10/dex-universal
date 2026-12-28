# caso4.py <caso> <rom> <salida>: combates fijos, intercambios y préstamos con el hack «todo» de hl4.mjs
import sys; sys.path.insert(0,'/tmp/hg3'); from lab2 import *
import json,os; from PIL import Image,ImageChops
M=json.load(open('/tmp/hg3/mapas.json')); q,rom,sal=sys.argv[1:4]
A=lambda n,w=110:[('a',1,w)]*n
F=lambda *f:h(*[x for i in f for x in (31,i)]); S=lambda *f:h(*[x for i in f for x in (30,i)]); V=lambda v,x:h(41,v,x)
OBJ=lambda i:h(125,i,1,RES); INS=lambda i:h(295,i)
ini=mon(447,70)+h(293); eq=lambda e:mon(e,20)+h(293)
ar,ab,iz,de=[('up',1,30)],[('down',1,30)],[('left',1,30)],[('right',1,30)]
RADIO=lambda i:(i,h(779,5,RES,17,RES,1),h(779,5,RES,17,RES,0))
C={
'moltres':(ini+F(0x307)+salto(M['D41R0105'],10,10,0),ar+A(12)),
'articuno':(ini+F(0x306)+salto(M['D11R0105'],27,23,0),ar+A(12)),
'zapdos':(ini+F(663)+salto(M['R10'],1419,185,0),ar+A(12)),
'mewtwo':(ini+F(773)+salto(M['D03R0103'],56,25,0),ar+A(12)),
'suicune':(ini+F(673)+salto(M['R25'],1421,38,0),ar+A(12)),
'electrode':(ini+V(0x40A9,4)+F(501,502,503)+salto(M['D35R0103'],22,12,2),iz+A(12)),
'gyarados':(ini+F(483)+salto(M['T29'],525,72,0),ar+A(14)),
'orbe':(ini+OBJ(534)+OBJ(535)+F(0x2D0,0x2D1)+salto(M['D52R0102' if 'hg_' in rom else 'D52R0101'],16,12,0),ar+A(14)),
'rayquaza':(ini+F(0x2D2)+V(0x40F9,6)+salto(M['D52R0103'],16,12,0),ar+A(14)),
'lapras':(ini+F(778)+salto(M['D25R0103'],18,89,0),ar+A(12),[(58,h(17,0x4000,5),h(17,0x4000,6))]),
'snorlax11':(ini+F(609)+salto(M['R11'],1353,304,3),de+A(14),[RADIO(197)]),
'snorlax12':(ini+F(0x31B)+salto(M['R12'],1410,306,3),de+A(14),[RADIO(199)]),
'sudowoodo':(ini+OBJ(477)+S(0x1D0)+F(450)+salto(M['R36'],414,246,3),de+A(18)),
'lati':(ini+V(0x4083,4)+F(780,781 if 'hg_' in rom else 0x312)+salto(M['T03'],1040,83,2),iz+A(14),[(750,h(546)+b'\0'+h(0x4000,17,0x4000,0),h(546)+b'\0'+h(0x4000,17,0x4000,99))]),
'machop':(eq(63)+salto(M['T25R1005'],3,6,2),iz+A(46)),
'voltorb':(eq(54)+salto(M['T26R0301'],5,6,0),ar+A(46)),
'onix':(eq(172)+salto(M['T22R0601'],2,6,0),ar+A(46)),
'dodrio':(eq(58)+salto(M['T30R0301'],5,6,0),ar+A(46)),
'steelix':(ini+INS(5)+S(0xC2)+h(146,38)+F(0x1D9)+salto(M['T26GYM0101'],6,6,0),ar+A(54)),
'magneton1':(eq(77)+salto(M['R10R0201'],6,5,0),ar+A(46)),
'magneton2':(eq(77)+salto(M['R10R0202'],6,5,0),ar+A(46)),
'xatu':(eq(37)+salto(M['T03PC0101'],5,17,2),iz+A(46)),
'pikachu':(eq(133)+F(0x2F7)+salto(M['T11R0601'],19,11,0),ar+A(50),[(834,h(30,0x2F7),h(31,0x2F7))]),
'rhyhorn':(eq(104)+h(146,33)+F(0x262)+salto(M['D01R0101'],36,5,0),ar+A(54)),
'beldum':(eq(147)+S(0x177)+F(0x2FA)+salto(M['T11R0701'],14,9,0),ar+A(54),[(837,h(30,0x2FA),h(31,0x2FA))]),
'spearow':(ini+salto(M['R35R0101'],2,8,2),iz+A(22)),
'carta':(h(362)+bytes([7,20])+h(101)+ini+V(VL,1)+salto(M['R31'],540,272,0),ar+A(34)) if (VL:=int(os.environ.get('VL','0'),0)) else None,
}
c=C[q]; cod,pasos=c[0],c[1]
CAP=os.environ.get('CAP')
if CAP: cod=h(125,1,5,RES)+cod; pasos=pasos[:1]+A(int(CAP))
f=con(rom,cod+FIN,f'/tmp/hg3/t_{sal}.nds')
if len(c)>2:
    r=ndspy.rom.NintendoDSRom.fromFile(f); n=ndspy.narc.NARC(r.getFileByName('a/0/1/2'))
    for i,a,b in c[2]:
        d=bytes(n.files[i]); assert d.count(a)>=1,('parche',i,d.count(a)); n.files[i]=d.replace(a,b)
    r.setFileByName('a/0/1/2',n.save()); open(f,'wb').write(r.save())
s=frio(f); s.S.clear(); s.t(420); s.foto()
for t,n,e in pasos: s.k(t,n,e); s.foto()
if CAP:
    libre=lambda:(lambda p:p[1]>180 and p[0]<60)(s.e.screenshot().convert('RGB').getpixel((60,300)))
    for z in range(60):
        if not libre(): break
        for d in ('up','right','down','left'):
            s.t(3,K[d]); s.t(14); s.k('a',1,40)
            if not libre(): break
    for z in range(6):
        if not libre(): break
    for z in range(4): s.t(60); s.k('b',1,60)
    s.t(900); s.foto()
    for x,y,w in eval(os.environ['TOQ']): s.toca(x,y,w); s.foto()
    for i in range(26): s.k('b' if i%2 else 'a',1,130); s.foto()
    s.t(900); s.foto()
L=[s.S[0]]
for x in s.S[1:]:
    if ImageChops.difference(x,L[-1]).getbbox(): L.append(x)
s.S=[x.resize((192,288)) for x in L]; W=Image.new('RGB',(192*10,288*((len(L)+9)//10)))
for i,x in enumerate(s.S): W.paste(x,(192*(i%10),288*(i//10)))
W.save(f'/tmp/hg3/r_{sal}.png'); os.remove(f); print(q,sal,len(L))
