# combates fijos con su personaje real, Columna Lanza (entrada 14) e intercambio
import sys; sys.path.insert(0,'/home/claude/tools/ds'); from dpg import *; import ndspy.rom,ndspy.narc
q,que=sys.argv[1:3]; rom=open(f'/tmp/h3_{q}.nds','rb').read(); D=h(96,150,392,100,0,0x800c)
if que=='columna':
    r=ndspy.rom.NintendoDSRom(rom); n=ndspy.narc.NARC(r.getFileByName(RS)); d=bytearray(n.files[230]); d[44:48]=struct.pack('<I',4595-48); n.files[230]=bytes(d); r.setFileByName(RS,n.save()); rom=r.save()
cod={'uxie':D+h(31,511)+salto(319,14,13)+h(97,2),'heatran':D+h(31,507)+salto(265,7,8)+h(97,2),'columna':D+h(31,487)+salto(220,33,34)+h(97,2),'mesprit':D+h(31,509)+salto(313,12,16)+h(97,2),'trato':h(96,150,396,20,0,0x800c)+salto(54,15,9)+h(97,2),'trato2':h(96,150,396,20,0,0x800c)+salto(54,11,8)+h(97,2),'dex':h(96,150,1,20,0,0x800c,150,66,20,0,0x800c,344,97,2)}[que]
con(rom,cod,f'/tmp/t5_{que}.nds'); s=E(f'/tmp/t5_{que}.nds'); inicio(s); ordenes(s,"b*28 w400 up*2 w20 a w300 left w20 up w20 a w600"); s.foto(); ordenes(s,'up*3 w20'); s.foto()
if que=='trato2':
    s.S.clear(); 
    from PIL import ImageStat,ImageChops
    for i in range(60):  # la chica se mueve: hablar en las cuatro direcciones hasta que salga un cuadro de texto
        for d in ('up','left','down','right'):
            s.t(3,K[d]); s.t(10); s.k('a',1,40)
            z=s.e.screenshot().convert('RGB').crop((20,150,230,188)); 
            if ImageStat.Stat(z).mean[0]>200 and ImageStat.Stat(z).mean[2]>200: break
        else: s.t(20); continue
        break
    s.foto()
    for i in range(12): s.k('a',1,130); s.foto()
    s.t(2500); s.foto(); s.k('a',4,150); s.t(600); s.foto()
elif que=='dex':
    s.S.clear(); s.k('x',1,60); s.foto(); s.k('a',1,200); s.foto(); s.k('a',1,200); s.foto(); s.k('down',1,60); s.foto(); s.k('a',1,200); s.foto(); s.k('b',1,200); s.k('b',1,200); s.foto(); s.k('b',1,200); s.k('down',1,40); s.k('a',1,200); s.foto()
else:
  for i in range(14): s.k('a',1,150); s.foto()
s.t(500); s.foto(); print(sorted({(x[1],x[6]) for x in poke(s) if x[1]<494})); s.hoja(f'/tmp/t5_{que}.png',7)
