# v1.51: lo mismo en 2.ª generación: partida nueva, inicial, hierba y combates al azar
import sys,random,glob,os,hashlib; sys.path.insert(0,'/home/claude/tools/gs'); from pyboy import PyBoy
mal=0
for f in sorted(glob.glob(sys.argv[1] if len(sys.argv)>1 else '/tmp/fz/*_4[0-3]_[12].gbc')):
    cr='cristal' in f; pb=PyBoy(f,window='null',sound_emulated=False,log_level='CRITICAL'); M=pb.memory; R=random.Random(f)
    def t(n):
        for _ in range(n): pb.tick(1,False)
        pb.tick()
    def k(x,w=20): pb.button(x,16 if x in('up','down','left','right') else 8); t(w)
    t(1500); mg,mm=(0xdcb5,0xdcb6) if cr else (0xda00,0xda01)
    for i in range(260):
        k('a' if i>20 else 'start',30)
        if M[mg]==24 and M[mm]==7: break
    def ir(g,m,w):
        nw,st,hm=(0xd146,0xd432,0xff9f) if cr else (0xd043,0xd159,0xffa1)
        for _ in range(40):
            M[nw]=w; M[nw+1]=g; M[nw+2]=m; M[hm]=0xf5; M[st]=1; t(150)
            if (M[mg],M[mm])==(g,m): return
            k('b'); k('b')
    n=lambda x,c=1,w=40:[k(x,w) for _ in range(c)]
    pc=0xdcd7 if cr else 0xda22; bt=0xd22d if cr else 0xd116
    n('b',20); ir(24,5,1); t(300); n('a',60); n('b',20); n('down',2); n('right',2); n('up'); n('a',1,200); n('a',8); n('b',45); t(100); eq=M[pc]
    H=[]; mapas=set(); lucha=0; en=0; ir(24,3,1); t(100)
    for i in range(1100):
        x=R.random(); k(R.choice(['a','a','a','b']) if M[bt] or x<.2 else R.choice(['up','down','left','left','right']) if x<.97 else 'start',R.choice([10,30])); mapas.add((M[mg],M[mm]))
        if M[bt] and not en: lucha+=1
        en=M[bt]
        if i%60==0: H.append(hashlib.md5(pb.screen.image.tobytes()).hexdigest())
        if i%300==299 and M[bt]==0: ir(24,3,1)
    ok=len(set(H[-5:]))>1; mal+=not ok
    if not ok: pb.screen.image.save('/tmp/fz/congelada_'+os.path.basename(f)+'.png')
    print(os.path.basename(f),'pantallas',len(set(H)),'equipo',eq,'combates',lucha,'mapas',len(mapas),'ok' if ok else 'CONGELADA?'); pb.stop(save=False)
print('fallos',mal)
