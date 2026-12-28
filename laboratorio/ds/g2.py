# elección del inicial y, después, el primer combate contra el rival (según lo elegido)
from guion import *
import sys, struct, ndspy.rom, ndspy.narc
c=C; rom=open(sys.argv[1],'rb').read(); f=bytes(ndspy.narc.NARC(ndspy.rom.NintendoDSRom(rom).getFileByName('fielddata/script/scr_seq.narc')).files[427])
o=f.find(h(c['STARTCHOOSESTARTERSCENE'],c['SAVECHOSENSTARTER'],c['RETURNTOFIELD'])); b=f.find(h(c['GIVEPOKEMON']),o)+10
q=f.rfind(h(c['LOCKALL']),0,o); q2=f.find(h(c['WAITFADESCREEN']),q)+2
i=f.find(h(c['GETPLAYERSTARTERSPECIES'],0x800c),b); p=i; k=0
while k<3: k+=u16(f,p)==c['STARTFIRSTBATTLE']; p+=1
p+=9; blk=bytearray(f[i:p]); print(bytes(blk).hex(' ',2))
for j in range(len(blk)-5):
    if u16(blk,j)==c['GOTO'] and j+6+struct.unpack('<i',blk[j+2:j+6])[0]>len(blk)-1: blk[j+2:j+6]=struct.pack('<i',len(blk)-j-6); print('goto en',j)
sec=f[q:q2]+f[o:b]+bytes(blk)+h(c['CHECKWONBATTLE'],0x800c,c['RETURNTOFIELD'])+f[q2-10:q2]+h(c['RELEASEALL'],c['END']); open(sys.argv[2],'wb').write(con_guion(rom,sec))
