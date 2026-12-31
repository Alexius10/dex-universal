import json,sys
from PIL import Image,ImageDraw
D=json.load(open('/tmp/n2/ren.json'));K=int(sys.argv[2]) if len(sys.argv)>2 else 3;cols=int(sys.argv[3]) if len(sys.argv)>3 else 5;cw=70*K
H=80;im=Image.new('RGB',(cols*cw,((len(D)+cols-1)//cols)*H),(90,140,90));dr=ImageDraw.Draw(im)
for q,s in enumerate(D):
    x0=(q%cols)*cw;y0=(q//cols)*H;w,h=s['w'],s['h'];x=x0
    for f in sorted(set([0,min(2,s['n']-1),min(4,s['n']-1),s['n']-1]))[:K]:
        t=Image.new('RGB',(w,h),(90,140,90));sz=w*h if s['fmt']==4 else w*h//2
        for i in range(w*h):
            b=s['tex'][f*sz+(i if s['fmt']==4 else i//2)] if f*sz+(i if s['fmt']==4 else i//2)<len(s['tex']) else 0
            v=b if s['fmt']==4 else (b>>4 if i&1 else b&15)
            if v: c=s['pal'][v];t.putpixel((i%w,i//w),((c&31)*8,(c>>5&31)*8,(c>>10&31)*8))
        im.paste(t.crop((0,0,64,64)),(x,y0+12));x+=66
    dr.text((x0,y0),f"{s['id']} n{s['n']} {w}x{h}",fill=(255,255,0))
im.save(sys.argv[1])
