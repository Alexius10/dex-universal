# junta.py estados(a,b,..) teclas: la misma secuencia en varios estados, una fila por estado, en T/x2.png
import os,sys,subprocess; from PIL import Image
T=os.environ.setdefault('T','/tmp/nb'); I=[]
for n in sys.argv[1].split(','): subprocess.run([sys.executable,'paso.py',n,'-',sys.argv[2],'-'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,check=True); I.append(Image.open(f'{T}/x.png').copy())
W=Image.new('RGB',(I[0].width,sum(i.height for i in I))); y=0
for i in I: W.paste(i,(0,y)); y+=i.height
W.save(f'{T}/x2.png')
