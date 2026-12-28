from pt import *
Z=[bytes(x) for x in narc('fielddata/eventdata/zone_event.narc')]
L=[l.strip() for l in open('/home/claude/ref/pokeplatinum/generated/map_headers.txt') if l.strip()]
def cab():
    import struct
    # la cabecera del mapa 0: busca tabla de 24 bytes: usa mapa conocido
    for ini in range(0,len(A9)-24*593,4):
        if all(u16(A9,ini+24*k+16)<len(Z) and A9[ini+24*k+18]<127 for k in range(0,593,37)) and all(u16(A9,ini+24*k+16)<len(Z) and A9[ini+24*k+18]<127 for k in range(300)): return ini
T=cab()
def ev(n):
    k=L.index('MAP_HEADER_'+n); d=Z[u16(A9,T+24*k+16)]; o=0; r={'id':k}
    for nom,t in (('bg',20),('obj',32),('warp',12),('coord',16)):
        c=u32(d,o); o+=4; r[nom]=[d[o+i*t:o+i*t+t] for i in range(c)]; o+=c*t
    r['obj']=[(u16(x,0),'gfx',u16(x,2),'flag',u16(x,8),'scr',u16(x,10),'xz',u16(x,24),u16(x,26)) for x in r['obj']]; r['warp']=[(u16(x,0),u16(x,2)) for x in r['warp']]; r['bg']=[(u16(x,0),u32(x,4),u32(x,8)) for x in r['bg']]; del r['coord']
    return r
if __name__=='__main__':
    import sys
    for n in sys.argv[1:]: print(n,ev(n))
