from men import *
v,rom,sal=sys.argv[1:4]; ab=[('x',1,60),('a',1,150)]; med,mt=(48,16,60),(112,16,60); i1=(60,55,60); USAR,DAR=(48,144,150),(48,175,150)
json=__import__('json'); M=json.load(open('/tmp/hg3/mapas.json')); OB=lambda i,n=1:h(125,i,n,RES)
P=mon(152,20)+h(293)
if v=='dar': corre(rom,S(0x11B),ab+[med,i1,DAR,('a',1,90),('a',1,90),mt,i1,USAR,('a',1,90),('a',1,90),i1,DAR,('a',1,90),('a',1,90),('b',1,120),('b',1,90)],sal)
if v=='caramelo': corre(rom,S(0x11B,0x6a)+P,[('x',1,60),(40,115,150),med,i1,USAR,('a',1,120),('a',1,150),('a',1,150),('a',1,150),('a',1,150),('a',1,150),('a',1,150),('b',1,120),('b',1,120)],sal)
if v=='mt': corre(rom,S(0x11B,0x6a)+mon(66,5)+h(293),[('x',1,60),(40,115,150),mt,i1,USAR]+[('a',1,150)]*14+[('b',1,120)],sal)
if v=='corte': corre(rom,S(0x11B,0x6a)+P+INS+OB(420)+OB(421)+OB(422)+OB(423)+OB(425)+salto(M['R31'],552,278,0),[('up',1,30)]+[('a',1,110)]*7+[('up',4,30)],sal)
if v=='roca': corre(rom,S(0x11B,0x6a)+P+INS+OB(425)+salto(M['T03'],1035,76,0),[('up',1,30)]+[('a',1,110)]*7+[('up',4,30)],sal)
if v=='surf': corre(rom,S(0x11B,0x6a)+P+INS+OB(422)+S(0x245)+salto(M['D40R0107'],16,24,0),[('up',4,40)]+[('a',1,130)]*6+[('up',4,40)],sal)
if v=='cuenta': corre(rom,S(0x11B,0x6a)+mon(143,20)+h(293),[('x',1,60),(40,115,150),med,i1,USAR,('a',1,120)]+[('a',1,150)]*8+[('b',1,90)],sal)
if v=='doble': corre(rom,S(0x11B,0x6a)+mon(143,60)+h(293)+h(213,20,0,0),[('a',1,150)]*10,sal,300)
if v=='doble2': corre(rom,S(0x11B,0x6a)+mon(143,60)+h(293)+mon(143,60)+h(213,20,0,0),[('a',1,150)]*10,sal,300)
if v=='vida':
    s=corre(rom,S(0x11B,0x6a)+mon(143,30)+h(293)+h(589,242,40)+b'\0',[('a',1,60)]*3,sal,900)
MO=S(0x11B,0x6a)+P+INS+OB(422)+OB(423)+OB(424)+OB(425)+OB(426)+OB(427)
if v=='fuerza': corre(rom,MO+salto(M['D18R0102'],14,21,0),[('up',1,30)]+[('a',1,110)]*7+[('up',3,30)],sal)
if v=='obed':
    # sin medallas, un Pokémon prestado de nivel 60 contra uno que aguanta
    corre(rom,S(0x11B,0x6a)+h(362)+bytes([7,60])+h(101)+h(589,213,60)+b'\0',[('a',1,60)]*6+[('a',1,140)]*50,sal,1100,14)
if v=='golpe':
    f=con(rom,S(0x11B,0x6a)+mon(143,45)+h(589,242,40)+b'\0'+FIN,f'/tmp/hg4/t_{sal}.nds'); s=frio(f); s.t(1100); s.S.clear()
    s.k('a',1,40); s.k('a',1,40); s.k('down',1,10); s.k('a',1,0)  # Triturar
    n=0; L=[]; ant=None
    for i in range(900):
        s.t(1); q=s.e.screenshot().convert('RGB').crop((40,28,110,40)).tobytes()
        if ant is not None and q!=ant: L.append(i)
        ant=q
        if i%30==0: s.foto()
    print('CAMBIOS',v,rom[-12:],len(L),L[:3],L[-3:],[ (a,b) for a,b in zip(L,L[1:]) if b-a>25]); s.S=s.S; s.hoja(f'/tmp/hg4/{sal}.png',8); os.remove(f)
