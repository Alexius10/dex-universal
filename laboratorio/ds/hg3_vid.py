import sys,subprocess; q,r=sys.argv[1:3]; import re
src=open('/tmp/hg3/caso3.py').read(); src=src[:src.index("cod,pasos=C[q]")].replace("q=sys.argv[1]","q='"+q+"'").replace("rom=sys.argv[2] if len(sys.argv)>2 else '/tmp/hg3/hgss_t.nds'","rom=''"); exec(src)
if q=='dodrio' and r=='orig': C['dodrio']=(mon(148,20)+h(293)+salto(M['T30R0301'],5,6,0),C['dodrio'][1])
ROM='/tmp/hg3/v.nds' if r=='hack' else '/home/claude/roms/ds/hgss.nds'; N={'electrode':9,'kyogre':10,'zapdos':8,'dodrio':25}
f=con(ROM,C[q][0]+FIN,f'/tmp/hg3/v_{q}_{r}.nds'); s=frio(f); s.t(420)
P=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','256x384','-r','15','-i','-','-c:v','libx264','-crf','14','-pix_fmt','yuv444p',f'/tmp/hg3/v_{q}_{r}.mkv'],stdin=subprocess.PIPE)
def g(n,k=0):
    for i in range(n):
        s.t(1,k)
        if i%4==0: P.stdin.write(s.e.screenshot().convert('RGB').tobytes())
if q=='onix':
    caja=lambda: s.e.screenshot().convert('RGB').getpixel((200,170))==(248,248,248) or min(s.e.screenshot().convert('RGB').getpixel((200,170)))>240
    for i in range(40):
        d=('up','left','down')[i%3]; s.t(3,K[d]); s.t(12); s.t(6,K['a']); s.t(24)
        if caja(): break
    print('hablando',i,caja())
g(60)
for t,n,e in (C[q][1][:N[q]] if q!='onix' else [('a',1,110)]*26): g(6,K[t]); g(e)
print('menu' if s.e.screenshot().convert('RGB').getpixel((40,300))[1]>150 and s.e.screenshot().convert('RGB').getpixel((40,300))[0]<80 else 'cambio'); g(60); P.stdin.close(); P.wait(); os=__import__('os'); os.remove(f)
