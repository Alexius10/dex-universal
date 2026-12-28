import sys, struct, json; sys.path.insert(0,'/home/claude/tools')
import spr5, ndspy.rom, ndspy.narc
from PIL import Image, ImageDraw
r=ndspy.rom.NintendoDSRom.fromFile('/home/claude/descargas/bb2out/bb2.nds')
n=ndspy.narc.NARC(r.getFileByName('a/0/0/4'))
per=ndspy.narc.NARC(r.getFileByName('a/0/1/6')).files
pk=json.load(open('/tmp/paquete_b2w2.json'))
nom={e['indice_juego']:e['id'] for e in pk['especies'] if not e.get('forma_de')}
m={}
for s in range(1,1086):
    if s==709: continue
    pb=per[s]
    if len(pb)<0x22: continue
    fo=struct.unpack_from('<H',pb,0x1c)[0]; nf=pb[0x20]
    if fo and nf>1:
        for f in range(1,nf): m[fo+f-1]=f"{nom.get(s,s)}{f}"
a,b_=int(sys.argv[1]),int(sys.argv[2]); off=int(sys.argv[3])
class S: pass
ps=list(range(a,b_)); cols=16
out=Image.new('RGBA',(96*cols,118*((len(ps)+cols-1)//cols)),(215,215,215,255)); d=ImageDraw.Draw(out)
for j,p in enumerate(ps):
    k=15065+(p-off)*20; x,y=96*(j%cols),118*(j//cols)
    if k<len(n.files):
        s=S(); s.files=n.files[k:]; im=spr5.sprite(s,0)
        if im: out.paste(im,(x,y),im)
    d.text((x+2,y+96),f"{p} {m.get(p,'')}"[:16],fill=(0,0,0,255))
out.save(sys.argv[4])
