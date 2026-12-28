import sys; sys.path.insert(0,'/tmp/hg4'); from men import *
v,g,sal=sys.argv[1:4]
rom=f'/tmp/hg7/{g}_f.nds' if '-o' not in g else f'/home/claude/roms/ds/{g[:-2]}.nds'
if v=='as': # las listas de los primeros rivales pasan a ser la de Jericor, solo en la prueba
    r=ndspy.rom.NintendoDSRom.fromFile(rom); n=ndspy.narc.NARC(r.getFileByName('a/2/0/2')); J=bytes(n.files[305])
    for i in range(300): d=bytearray(J); d[0:2]=n.files[i][0:2]; n.files[i]=bytes(d)
    r.setFileByName('a/2/0/2',n.save()); rom='/tmp/hg7/tmp_as.nds'; open(rom,'wb').write(r.save()); v='torre'
B0=S(0x11B,0x6a)+mon(149,70)+mon(143,70)+mon(121,70)+h(293)
L={'torre':(265,15,6,0),'fab':(275,21,7,0),'sala':(276,7,9,2),'cas':(277,6,9,2),'rul':(278,14,6,0)}
A=lambda n,w=150:[('a',1,w)]*n
def hasta(s):
    for _ in range(25):
        p=s.e.screenshot().convert('RGB').getpixel((60,40))
        if abs(p[0]-136)<25 and abs(p[1]-216)<25 and abs(p[2]-216)<25: return
        s.k('a',1,150)
    print('no llega',p)
def elegir(s):
    s.foto()
    for d in ((),('right',),('left','down')):
        for x in d: s.k(x,1,30)
        s.k('a',1,50); s.k('a',1,70); s.foto()
    s.toca(230,150,60) if 0 else None
    s.k('a',1,150); s.foto()
def combate(s):
    for _ in range(40):
        s.k('a',1,170); p=s.e.screenshot().convert('RGB').getpixel((4,340))
        if p[2]>120 and p[0]<130 and p[1]<100: break
    s.foto(); s.k('b',5,130); s.k('a',1,400); s.foto(); s.k('down',1,30); s.k('down',1,30); s.foto()
def presta(s):
    for _ in range(40):
        s.k('a',1,120); im=s.e.screenshot().convert('RGB')
        if im.getpixel((10,250))[2]>220 and im.getpixel((10,250))[0]<190: break
    s.t(900); s.foto()
    for i in range(4): s.toca(28+40*i,59,200); s.toca(190,104,260); s.foto()
P={'torre':[hasta,elegir]+A(36,200),'cas':[hasta,elegir,combate]+A(26,200),'rul':[hasta,elegir]+A(46,200),'sala':A(60,180),'fab':[presta]+A(40,200)}
if sal[:2]!='v_': corre(rom,B0+salto(*L[v]),P[v],sal,500,12)
else:
    import subprocess,types
    f=con(rom,B0+salto(*L[v])+FIN,f'/tmp/hg7/t_{sal}.nds'); s=frio(f); s.t(500)
    Q=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','256x384','-r','15','-i','-','-c:v','libx264','-crf','14','-pix_fmt','yuv444p',f'/tmp/hg7/{sal}.mkv'],stdin=subprocess.PIPE); t0=s.t; c=[0]
    def t(n,*a):
        for i in range(n):
            t0(1,*a); c[0]+=1
            if c[0]%4==0: Q.stdin.write(s.e.screenshot().convert('RGB').tobytes())
    s.t=t; s.foto=lambda:None
    for p in P[v]:
        p(s) if callable(p) else s.k(*p)
    Q.stdin.close(); Q.wait(); os.remove(f)
