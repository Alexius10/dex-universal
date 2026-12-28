# v1.69 en el emulador: Perla sin Pokémon (Caramelo Raro) y Diamante con Pokémon (IV y EV, tope de nivel con Caramelo Raro)
import subprocess,sys,os,glob; sys.path.insert(0,'/home/claude/tools/ds')
if len(sys.argv)<2:
    r=0
    for q in 'perla','diamante': r+=subprocess.run([sys.executable,__file__,q]).returncode
    print('FALLOS',r); raise SystemExit(r)
q=sys.argv[1]; D='/tmp/t129_'+q
for f in glob.glob('/root/.config/desmume/*.dsv'): os.remove(f)
subprocess.run(['node','/home/claude/pruebas/iv126.mjs',f'/home/claude/roms/dp/{q}.nds',D+'_h.nds','iron,protein'],check=True)
from dpg import *; from g3 import C; mal=0
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',q,t,flush=True); mal+=not c
con(open(D+'_h.nds','rb').read(),h(96,C['GIVEBAG'])+(h(150,4,8,0,0x800c)+h(40,0x4030,1) if q=='diamante' else b'')+h(97,2),D+'.nds'); s=E(D+'.nds'); inicio(s); ordenes(s,"b*28 w400 up*2 w20 a w300 left w20 up w20 a w600 b*4 w60")
arriba=lambda: s.e.screenshot().convert('RGB').crop((0,0,256,192))
if q=='perla':
    ordenes(s,'x w60 a w200 right w60 a w60 a w400'); s.foto(); ordenes(s,'a w100 b w60 b w100 b w100 b w100 b*3 w100'); a=arriba(); ordenes(s,'down:30 w20'); b=arriba(); s.foto(); ok(max(x[1] for x in b.getextrema())>40 and a.tobytes()!=b.tobytes(),'Caramelo Raro sin Pokémon: se sigue jugando')
else:
    f=0x207ad5e; a,b=s.r16(f),s.r16(f+2); v=((a&0x7ff)<<12)|((b&0x7ff)<<1); v-=0x800000 if v&0x400000 else 0; f=f+4+v; dat=next(w for w in (s.r32((f+i)&~3) for i in range(0,0x80,2) if (f+i)%4==0) if 0x1ff8000<=w<0x2000000)
    ver=lambda:(s.r8(dat),[s.r8(dat+1+i) for i in range(6)],[s.r16(dat+8+2*i) for i in range(6)])
    ordenes(s,'x w60 down w10 a w200 right w60 down w20 a w60 a w250 a w250 a w250'); s.foto(); ordenes(s,'b w100 b w200 b w200 b w100 x w60 up w10 a w200 a w40 a w250 right w60 right w60'); s.foto(); n=ver(); print(n); ok(n[0]==0 and sorted(n[2])==[0]*5+[10] and max(n[1])<32,'IV y EV'); ordenes(s,'a w30'); s.foto(); ok(ver()[0]==1,'A: IV'); ordenes(s,'a w30'); s.foto(); ok(ver()[0]==2,'A: EV'); ordenes(s,'right w60'); ok(ver()[0]==0,'otra página: se quita')
s.hoja(D+'.png',4); sys.stdout.flush(); os._exit(mal)
