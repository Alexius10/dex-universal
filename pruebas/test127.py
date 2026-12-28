# v1.68 (fallo visto por el usuario): sin ningún Pokémon, usar o dar objetos de la mochila de inicio dejaba Platino en negro
import subprocess,sys,os,glob; sys.path.insert(0,'/home/claude/tools/ds')
for f in glob.glob('/root/.config/desmume/*.dsv'): os.remove(f)
D='/tmp/t127'; subprocess.run(['node','/home/claude/pruebas/iv126.mjs','/home/claude/roms/pt/platino_nointro.nds',D+'.nds','fire-stone,potion,leftovers,sitrus-berry'],check=True)
from arranque import *; mal=0
s=E(D+'.nds'); ordenes(s,INTRO+' w100'); s.e.savestate.save_file(D+'.dst')
def arriba(): return s.e.screenshot().convert('RGB').crop((0,0,256,192))
C=[('caramelo usar',1,0,0),('caramelo dar',1,0,1),('poción usar',1,1,0),('piedra usar',0,0,0),('piedra dar',0,0,1),('restos dar',0,1,0),('baya usar',4,0,0),('recordador',7,2,0),('botiquín',7,1,0)]
for n,p,r,o in C:
    s.e.savestate.load_file(D+'.dst'); s.t(5); ordenes(s,'x w60 a w200 '+'right w50 '*p+'down w10 '*r+'a w60 '+'down w10 '*o+'a w400'); s.foto(); ordenes(s,'a w100 b w60 b w100 b w100 b w100 b*3 w100'); a=arriba(); ordenes(s,'left:24 w20 right:24 w20 left:30 w20'); b=arriba(); s.foto()
    neg=lambda i: max(x[1] for x in i.getextrema())<40
    c=not neg(a) and not neg(b) and a.tobytes()!=b.tobytes(); print('OK ' if c else 'FALLO',n,flush=True); mal+=not c
s.hoja(D+'.png',6); print('FALLOS',mal); sys.stdout.flush(); os._exit(mal)
