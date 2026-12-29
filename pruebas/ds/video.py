# video.py salida.mp4 "título izq|rom|estado" "título der|rom|estado" teclas: dos partidas a la vez, original y hack, con las mismas teclas (como paso.py)
from emu import *; import sys,subprocess; from PIL import ImageDraw,ImageFont
out,A,B,tec=sys.argv[1:5]; f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',18); N={'x':'x','a':'a','b':'b','y':'y','u':'up','d':'down','l':'left','r':'right','s':'start','S':'select','L':'l','R':'r'}
def graba(q,k):
    t,rom,est=q.split('|'); s=E(rom,est); n=0; d=f'/tmp/_v{k}'; subprocess.run(['rm','-rf',d]); os.makedirs(d)
    def t_(m,key=0):
        nonlocal n
        for i in range(m):
            s.e.input.keypad_update(key); s.e.cycle(False)
            if n%3==0: s.e.screenshot().convert('RGB').save(f'{d}/{n//3:05d}.bmp')
            n+=1
    for q in tec.split(','):
        if q[0]=='w': t_(int(q[1:]))
        elif q[0]=='t': s.e.input.touch_set_pos(*map(int,q[1:].split(':'))); t_(6); s.e.input.touch_release(); t_(60)
        else:
            for _ in range(int(q[1:] or 1)): t_(6,K[N[q[0]]]); t_(50)
    return t,n//3
if len(sys.argv)>5: graba([A,B][int(sys.argv[5])],sys.argv[5]); raise SystemExit
P=[subprocess.Popen([sys.executable,__file__,out,A,B,tec,str(i)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL) for i in (0,1)]; [p.wait() for p in P]
F=[sorted(os.listdir(f'/tmp/_v{i}')) for i in (0,1)]; os.makedirs('/tmp/_vv',exist_ok=True); [os.remove('/tmp/_vv/'+x) for x in os.listdir('/tmp/_vv')]
for i in range(min(map(len,F))):
    W=Image.new('RGB',(1064,808),(24,26,32)); D=ImageDraw.Draw(W)
    for k,q in enumerate((A,B)): D.text((8+k*536,8),q.split('|')[0],font=f,fill='white'); W.paste(Image.open(f'/tmp/_v{k}/{F[k][i]}').resize((512,768)),(8+k*536,36))
    W.save(f'/tmp/_vv/{i:05d}.bmp')
subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','20','-i','/tmp/_vv/%05d.bmp','-c:v','libx264','-pix_fmt','yuv420p','-crf','23','-movflags','+faststart',out],check=True)
