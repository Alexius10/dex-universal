# ROM de prueba: escena de elección completa (con dibujo, textos y nivel) desde la habitación
from guion import *
import sys
c=C; src=sys.argv[1]; dst=sys.argv[2]; rom=open(src,'rb').read()
import ndspy.rom, ndspy.narc
S=ndspy.narc.NARC(ndspy.rom.NintendoDSRom(rom).getFileByName('fielddata/script/scr_seq.narc')).files; f=bytes(S[427])
o=f.find(h(c['STARTCHOOSESTARTERSCENE'],c['SAVECHOSENSTARTER'],c['RETURNTOFIELD'])); b=f.find(h(c['GIVEPOKEMON']),o)+10
q=f.rfind(h(c['LOCKALL']),0,o); q2=f.find(h(c['WAITFADESCREEN']),q)+2
sec=f[q:q2]+f[o:b]+h(c['RELEASEALL'],c['END']); print(sec.hex(' ',2)); open(dst,'wb').write(con_guion(rom,sec))
