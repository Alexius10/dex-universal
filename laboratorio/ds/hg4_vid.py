import sys,subprocess,os; q,r=sys.argv[1:3]; from men import *
import json; M=json.load(open('/tmp/hg3/mapas.json')); OB=lambda i,n=1:h(125,i,n,RES); B0=S(0x11B,0x6a)
ROM='/tmp/hg4/hgss_m.nds' if r=='hack' else '/home/claude/roms/ds/hgss.nds'; med=(48,16,60); i1=(60,55,60); USAR=(48,144,150); A=lambda n,w:[('a',1,w)]*n
b=[('x',1,60),(40,115,150),med]; uso=[i1,USAR,('a',1,120)]
cand=OB(50,1 if r=='orig' else 0) if r=='orig' else b''
C={'caramelo':(B0+mon(143,12)+h(293)+(OB(50,3) if r=='orig' else b''),b+uso+A(3,130)+uso+A(3,130)+[i1],420),
'corte':(B0+mon(152,20)+h(293)+INS+OB(420)+salto(M['R31'],552,278,0),[('up',1,30)]+A(3,140)+[('b',1,60),('up',2,40)],420),
'obed':(B0+h(362)+bytes([7,60])+h(101)+h(589,213,60)+b'\0',A(24,120),1150),
'golpe':(B0+mon(150,100)+h(293)+h(139,0,0,396)+h(137,129,12,216,0,0,RES)+h(589,242,60)+b'\0',A(15,130),1150)}
cod,pasos,esp=C[q]; f=con(ROM,cod+FIN,f'/tmp/hg4/v_{q}_{r}.nds'); s=frio(f); s.t(esp)
P=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','256x384','-r','15','-i','-','-c:v','libx264','-crf','14','-pix_fmt','yuv444p',f'/tmp/hg4/v_{q}_{r}.mkv'],stdin=subprocess.PIPE)
def g(n,k=0):
    for i in range(n):
        s.t(1,k)
        if i%4==0: P.stdin.write(s.e.screenshot().convert('RGB').tobytes())
g(60)
for p in pasos:
    if isinstance(p[0],int): s.e.input.touch_set_pos(p[0],p[1]); g(6); s.e.input.touch_release(); g(p[2])
    else:
        for _ in range(p[1]): g(6,K[p[0]]); g(p[2])
g(60); P.stdin.close(); P.wait(); os.remove(f)
