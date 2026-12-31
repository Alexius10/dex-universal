# solo pantallas de arriba, en filas: arriba.py n1 n2…
import sys; from PIL import Image
R=[]
for n in sys.argv[1:]:
    i=Image.open(f'/tmp/nb2/x_{n}.png'); w,h=i.size; 
    for y in range(0,h,288): R.append(i.crop((0,y,w,y+144)))
o=Image.new('RGB',(max(r.width for r in R),144*len(R)))
for k,r in enumerate(R): o.paste(r,(0,144*k))
o.save('/tmp/nb2/y.png'); print(o.size)
