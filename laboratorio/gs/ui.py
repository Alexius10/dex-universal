from j import *
for v in ('oro','plata'):
    s=J(f'/tmp/gs/ui_{v}.gbc'); s.t(1500); M=s.M; ns=[]
    for i in range(200):
        s.k('a' if i>20 else 'start',1,30)
        if M[0xda00]==24 and M[0xda01]==7: break
    s.k('b',20); s.ir(24,5,1); s.t(300); s.k('a',60); s.k('b',20)
    s.k('down',2); s.k('right',2); s.k('up',1); s.k('a',1,200); s.foto('u0'); s.k('a',8); s.k('b',45); s.t(100)
    print(v,'inicial',M[0xda22],M[0xda2a],M[0xda2a+31]); s.ir(24,3,1); s.foto('u1')
    # combate con un entrenador real: Pegaso (clase 1, n.º 1) con loadtrainer+startbattle desde un guion propio en RAM
    i=0
    d=open(f'/tmp/gs/ui_{v}.gbc','rb').read(); p=d.find(bytes([0x5d,1,1,0x5e])); print(' guion Pegaso',hex(p))
    B=p//0x4000;a=0x4000+p%0x4000; M[0xd160]=B;M[0xd161]=a&255;M[0xd162]=a>>8;M[0xd15e]=1;M[0xd15f]=0xff
    s.t(700); s.k('a',2,120); s.foto('u2'); s.k('a',4,120); s.foto('u3'); s.k('a',6,150); s.foto('u4')
    print(' combate',M[0xd116],'rival',[(M[0xdd5d+48*k],M[0xdd5d+48*k+31]) for k in range(M[0xdd55])]); hoja(['u0','u1','u2','u3','u4'],f'/tmp/gs/ui_{v}.png',5)
from PIL import Image
a,b=[Image.open(f'/tmp/gs/ui_{v}.png') for v in('oro','plata')]; W=Image.new('RGB',(a.width,a.height*2)); W.paste(a,(0,0)); W.paste(b,(0,a.height)); W.save('/tmp/gs/ui.png')
