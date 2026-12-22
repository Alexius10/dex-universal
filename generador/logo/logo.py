# Logo «llama con lente» en píxeles, 24x24. Dibujo propio.
from PIL import Image
G=[
"........................",
"...........r............",
"...........rr...........",
"..........rrr...........",
"..........rorr..........",
".........rroor..........",
".........roorr..r.......",
"......r..rooorr.rr......",
"......rr.rooooorrr......",
".....rrorroooooorrr.....",
".....roorooooooooorr....",
"....rroooooooooooorr....",
"....roooowwwwwwoooorr...",
"....rooowwBBBBwwooorr...",
"...rrooowBbbbbBwooorr...",
"...rrooowBblbbBwooorr...",
"...rrooowBlbbbBwooorr...",
"...rrooowBbbbbBwooorr...",
"....rooowwBBBBwwooorr...",
"....rroooowwwwooooorr...",
".....rrooyyyyyyooorr....",
"......rrroyyyyoorrr.....",
"........rrrrrrrrr.......",
"........................"]
L=["..wwwwww..",".wwBBBBww.","wwBbbbbBww","wBblbbbbBw","wBlbbbbbBw","wBbbbbbbBw","wBbbbbbbBw","wwBbbbbBww",".wwBBBBww.","..wwwwww.."]
G=[l.translate(str.maketrans('wBbl','oooo')) for l in G]
for i,l in enumerate(L):
    f=list(G[10+i])
    for j,c in enumerate(l):
        if c!='.': f[7+j]=c
    G[10+i]=''.join(f)
assert len(G)==24 and all(len(l)==24 for l in G),[len(l) for l in G]
C={'r':'#c8432f','o':'#ff8a2b','y':'#ffd28a','w':'#f3efe4','B':'#1b6e88','b':'#3fb0d3','l':'#ffffff'}
def rects(dx=0,dy=0):
    s=''
    for y,l in enumerate(G):
        x=0
        while x<24:
            c=l[x]; n=x
            while n<24 and l[n]==c: n+=1
            if c in C: s+=f'<path fill="{C[c]}" d="M{x+dx} {y+dy}h{n-x}v1h-{n-x}z"/>'
            x=n
    return s
FONDO='#24193a'
def svg(fondo):
    # con fondo: lienzo de 28 con esquinas en escalón
    if not fondo: return f'<svg viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">{rects()}</svg>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" shape-rendering="crispEdges"><path fill="{FONDO}" d="M2 0h24v1h1v1h1v24h-1v1h-1v1H2v-1H1v-1H0V2h1V1h1z"/>{rects(2,2)}</svg>'
def png(n,ruta,lienzo,pleno):
    im=Image.new('RGBA',(lienzo,lienzo),(0,0,0,0)); h=lambda c:tuple(int(c[i:i+2],16) for i in (1,3,5))+(255,)
    for y in range(lienzo):
        for x in range(lienzo):
            a,b=min(x,lienzo-1-x),min(y,lienzo-1-y)
            if pleno or a+b>=2: im.putpixel((x,y),h(FONDO))
    o=(lienzo-24)//2
    for y,l in enumerate(G):
        for x,c in enumerate(l):
            if c in C: im.putpixel((x+o,y+o),h(C[c]))
    k=max(1,round(n/lienzo)); g=im.resize((lienzo*k,lienzo*k),0)
    f=Image.new('RGBA',(n,n),h(FONDO) if pleno else (0,0,0,0)); d=(n-lienzo*k)//2
    if d>=0: f.paste(g,(d,d))
    else: f=g.crop((-d,-d,-d+n,-d+n))
    f.save(ruta)
P='/home/claude/dex-universal/app/public/'
open(P+'icon.svg','w').write(svg(True)); open('/tmp/logo/cab.svg','w').write(svg(False))
png(192,P+'icon-192.png',28,False); png(512,P+'icon-512.png',28,False); png(512,P+'icon-maskable-512.png',36,True); png(180,P+'apple-touch-icon.png',30,True)
o=Image.new('RGB',(1300,540),'#888'); x=10
for f in ('icon-512','icon-maskable-512'): o.paste(Image.open(P+f+'.png'),(x,14),Image.open(P+f+'.png')); x+=522
i=Image.open(P+'icon-192.png'); o.paste(i,(1060,14),i); i=i.resize((34,34)); o.paste(i,(1060,230),i); i=Image.open(P+'apple-touch-icon.png'); o.paste(i,(1060,290)); o.save('/tmp/logo/v.png')
