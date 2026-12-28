import sys; from PIL import Image,ImageDraw,ImageChops
T=[]
for q in sys.argv[2:]:
    i=Image.open(f'r_{q}.png'); L=[]
    for y in range(0,i.height,288):
        for x in range(0,1920,192):
            c=i.crop((x,y+108,x+192,y+144)); 
            if c.getpixel((96,30))[0]<200 and c.getpixel((150,8))[0]<200: continue
            L.append(c)
    # solo las completas: la última de cada frase (la siguiente empieza de nuevo)
    n=lambda c: sum(1 for p in c.convert('L').crop((8,4,170,32)).getdata() if p<150)
    F=[c for k,c in enumerate(L) if k+1==len(L) or n(L[k+1])<n(c)*0.8]
    T.append((q,F))
C=6; h=sum(14+38*((len(F)+C-1)//C) for _,F in T); W=Image.new('RGB',(196*C,h),'red'); d=ImageDraw.Draw(W); y=0
for q,F in T:
    d.text((3,y+1),q,'white'); y+=14
    for k,c in enumerate(F): W.paste(c,((k%C)*196,y+38*(k//C)))
    y+=38*((len(F)+C-1)//C)
W.save(sys.argv[1]); print(W.size)
