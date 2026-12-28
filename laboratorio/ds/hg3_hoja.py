import sys; from PIL import Image,ImageDraw
# hoja con las filas de varios casos, HG y SS, a escala 0,6
im=[]
for q in sys.argv[2:]:
    i=Image.open(f'r_{q}.png'); im.append((q,i.resize((i.width*2//3,i.height*2//3))))
W=Image.new('RGB',(1280,sum(i.height+16 for _,i in im)),'red'); d=ImageDraw.Draw(W); y=0
for q,i in im: d.text((4,y+2),q,'white'); W.paste(i,(0,y+16)); y+=i.height+16
W.save(sys.argv[1]); print(W.size)
