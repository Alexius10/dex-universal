import sys,os; from PIL import Image
# j.py nombre[:últimas filas] …: junta las láminas x_nombre.png en u.png, a tamaño legible
T=os.environ.get('T','/tmp/nb2'); I=[]
for a in sys.argv[1:]:
    n,_,f=a.partition(':'); i=Image.open(f'{T}/x_{n}.png').convert('RGB'); f=int(f or 99); I.append(i.crop((0,max(0,i.height-288*f),i.width,i.height)))
W=Image.new('RGB',(1536,sum(i.height+8 for i in I)),(255,0,255)); y=0
for i in I: W.paste(i,(0,y)); y+=i.height+8
W.resize((1152,W.height*3//4)).save(f'{T}/u.png')
