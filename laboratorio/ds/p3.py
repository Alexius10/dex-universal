# combate de verdad sobre la ROM hecha con la app: el PC de la habitación da un Pokémon y lanza un combate salvaje
from guion import *
c=C; F=lambda t:h(c['FADESCREEN'],6,1,t,0)
S=narc('fielddata/script/scr_seq.narc'); f=bytes(S[441]); o=f.find(h(c['STARTWILDBATTLE'])); print(f[o-20:o+30].hex())
cod=h(c['LOCKALL'],c['GIVEPOKEMON'],445,40,0,0x800c,c['RELEASEALL'],c['END'])
open('/tmp/pt_comb.nds','wb').write(con_guion(open('/tmp/pt100b.nds','rb').read(),cod))
