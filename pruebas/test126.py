# v1.68 en el emulador (Platino): sin Pokémon no se cuelga nada; naturaleza, IV y EV en los datos del Pokémon
import subprocess,sys,os,glob; sys.path.insert(0,'/home/claude/tools/ds')
for f in glob.glob('/root/.config/desmume/*.dsv'): os.remove(f)
D='/tmp/t126'; subprocess.run(['node','/home/claude/pruebas/iv126.mjs','/home/claude/roms/pt/platino_nointro.nds',D+'_h.nds'],check=True)
from g3 import *; from arranque import *; import struct
mal=0
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t,flush=True); mal+=not c
ESP={'EEVEE':133,'SNORLAX':143}
G=lambda sp_,n: h(C['GIVEPOKEMON'],ESP[sp_],n,0,0x800c)
open(D+'.nds','wb').write(con_todo(open(D+'_h.nds','rb').read(),h(C['GIVEBAG'])+G('EEVEE',20)+G('SNORLAX',50),342,138,848))
s=E(D+'.nds'); ordenes(s,INTRO+" left*3 up*2 a w900 a w200 a w200 a w900"); s.foto()
f=0x208d4a2; a,b=s.r16(f),s.r16(f+2); v=((a&0x7ff)<<12)|((b&0x7ff)<<1); v-=0x800000 if v&0x400000 else 0; f=f+4+v; ok(0x1ff8000<=f<0x2000000,hex(f))
dat=next(w for w in (s.r32((f+i)&~3) for i in range(0,0x80,2) if (f+i)%4==0) if 0x1ff8000<=w<0x2000000); print('datos',hex(dat))
def ver(): return s.r8(dat),[s.r8(dat+1+i) for i in range(6)],[s.r16(dat+8+2*i) for i in range(6)]
U='a w60 a w250 a w250 a w250 '
ordenes(s,'x w60 down w10 a w200 right w80 '+''.join('down w20 '+U*(k+1) for k in range(3))); s.foto(); ordenes(s,'b w100 b w200 b w200 b w100')
ordenes(s,'x w60 up w10 a w200 a w40 a w250 right w60 right w60'); s.foto(); m,iv,ev=ver(); print(m,iv,ev); ok(m==0 and ev==[0,10,20,30,0,0] and max(iv)<32,'IV y EV del inicial (Proteína 1, Hierro 2, Carburante 3)')
ordenes(s,'a w30'); s.foto(); ok(ver()[0]==1,'A: IV'); ordenes(s,'down w200'); s.foto(); n=ver(); print(n); ok(n[0]==1 and n[1]!=iv and n[2]==[0]*6,'abajo: el siguiente Pokémon, sin salir de los IV')
ordenes(s,'a w30'); s.foto(); ok(ver()[0]==2,'A: EV'); ordenes(s,'down w200 a w30'); s.foto(); ok(ver()[0]==0,'A: vuelve'); ordenes(s,'a w30 right w60'); s.foto(); ok(ver()[0]==0,'al cambiar de página se quita'); ordenes(s,'left w60'); s.foto(); ordenes(s,'left w60'); s.foto()
ordenes(s,'b w250 b w100 b w100 left:20 w20'); s.foto(); s.hoja(D+'.png',5); im=s.S
ok(len({x.tobytes() for x in im[2:10]})==7,'las pantallas son distintas')
print('FALLOS',mal); sys.stdout.flush(); os._exit(mal)
