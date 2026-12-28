import sys,subprocess,os; q,r=sys.argv[1:3]; from men import *
import json; M=json.load(open('/tmp/hg3/mapas.json')); OB=lambda i,n=1:h(125,i,n,RES); B0=S(0x11B,0x6a)
ROM='/tmp/hg4/hgss_g.nds' if r=='hack' else '/home/claude/roms/ds/hgss.nds'; clave=(240,16,90); i1,i2=(60,55,90),(180,55,90); USAR=(48,144,170); A=lambda n,w:[('a',1,w)]*n
ab=[('x',1,60),(40,115,170),clave]; B1=B0+mon(152,30)+h(293); o=r=='orig'
C={'iv':(B0+mon(4,30)+h(293)+mon(25,50),[('x',1,60),(40,75,200),(60,30,60),('a',1,60),('a',1,200),('right',1,120)]+[('x',1,140)]*3+[('x',1,90),('down',1,170)],420),
'bot':(B0+mon(129,60)+h(293)+h(589,74,20)+b'\0',[('a',1,60),('a',1,60),('a',1,200),('b',1,150),('b',1,150),('b',1,150)]*3+[(128,180,200)]+[('b',1,150)]*3+[('x',1,60),(40,75,220),('b',1,200),(40,115,170),clave]+([] if o else [i1,USAR,('a',1,170),('b',1,100),('x',1,60),(40,75,250)]),1100),
'rec':(B1,ab+([] if o else [i2,USAR,('a',1,200)]+A(9,170)+[('b',1,200)]*2),420)}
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
