from guion import *
c=C; F=lambda t:h(c['FADESCREEN'],6,1,t,0)
S=narc('fielddata/script/scr_seq.narc'); k=h(c['STARTCHOOSESTARTERSCENE'],c['SAVECHOSENSTARTER'],c['RETURNTOFIELD']); r=[(i,todos(bytes(f),k)) for i,f in enumerate(S) if k in bytes(f)]; print(r)
i,(o,)=r[0]; f=bytes(S[i]); a=f.rfind(h(c['LOCKALL']),0,o); b=f.find(h(c['GIVEPOKEMON']),o)+10; 
sec=f[a:b]; print(sec.hex())
# sin SetFlag/RemoveObject
q=f.find(h(c['WAITFADESCREEN']),a)+2; sec=f[a:q]+f[o:b]+h(c['RELEASEALL'],c['END'])
open('/tmp/pt_ini.nds','wb').write(con_guion(open('/tmp/pt_prueba.nds','rb').read(),sec))
