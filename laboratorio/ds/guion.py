# monta una ROM de prueba en la que el PC, la tele y la Wii de la habitación ejecutan un guion dado (sin mover archivos: valen los estados guardados)
from parche import *; import re
P='/home/claude/ref/pokeplatinum/'
N=[m[1] for m in re.finditer(r'ScriptCommand\(SCRCMD_(\w+)',open(P+'include/data/scripts/scrcmd.h').read())]; C={n:i for i,n in enumerate(N)}
orden=[l.strip() for l in open(P+'res/field/scripts.order') if l.strip()]
IDX=next(i for i,l in enumerate(orden) if 'twinleaf_town_player_house_2f' in l and 'init' not in l)
# OJO: el código tapa la escena del rival (entradas 7-10): al dar un paso hacia abajo en la habitación el juego se cuelga. No es fallo de la app (24-12-2026)
def con_guion(rom,cod):
    d=bytearray(rom); nid=R.filenames.idOf('fielddata/script/scr_seq.narc'); fat=u32(d,0x48); a=u32(d,fat+8*nid)
    N=d[a:u32(d,fat+8*nid+4)]; p=16; n=u16(N,p+8); ini=u32(N,p+12+8*IDX); fin=u32(N,p+16+8*IDX); q=p+u32(N,p+4); q+=u32(N,q+4)+8
    f=a+q+ini; tam=fin-ini; ent=[]; o=0
    while u16(d,f+o)!=0xfd13: ent.append(o+4+u32(d,f+o)); o+=4
    pc=(max(ent)+3)&~3; print('guion',IDX,'entradas',[hex(x) for x in ent],'tam',hex(tam)); lim=tam; assert pc+len(cod)<=lim,(len(cod),lim-pc)
    d[f+pc:f+pc+len(cod)]=cod
    for k in (0,1,5): d[f+4*k:f+4*k+4]=w(pc-4*k-4)
    return bytes(d)
