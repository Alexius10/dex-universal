import sys,subprocess,os; sys.path.insert(0,'/tmp/hg4'); from men import *
q,r=sys.argv[1:3]; ROM='/tmp/hg6/hgss_t.nds' if r=='hack' else '/home/claude/roms/ds/hgss.nds'
B0=S(0x11B,0x6a); A=lambda n,w:[('a',1,w)]*n; OB=lambda i,n=1:h(125,i,n,RES)
def izq(n): return [('left',n,40,16)]
C={'museo':(B0+mon(152,60)+h(293)+salto(471,23,6,3),[('right',3,30,16)]+A(22,125),500),
'latios':(B0+mon(152,60)+h(293)+OB(536)+V(0x4083,2)+salto(51,1048,78,1),A(8,130)+[('down',1,40,16)]+izq(8)+A(6,160),600),
'celebi':(B0+S(0xC6)+mon(251,50)+h(293)+salto(117,16,56,0),A(20,120),500),
'oak':(B0+S(0x185)+V(0x40F9,4)+mon(382,50)+h(293)+salto(505,8,7,0),A(20,125),500)}
cod,pasos,esp=C[q]; f=con(ROM,cod+FIN,f'/tmp/hg6/v_{q}_{r}.nds'); s=frio(f); s.t(esp)
P=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','256x384','-r','15','-i','-','-c:v','libx264','-crf','14','-pix_fmt','yuv444p',f'/tmp/hg6/v_{q}_{r}.mkv'],stdin=subprocess.PIPE)
def g(n,k=0):
    for i in range(n):
        s.t(1,k)
        if i%4==0: P.stdin.write(s.e.screenshot().convert('RGB').tobytes())
g(60)
for p in pasos:
    for _ in range(p[1]): g(p[3] if len(p)>3 else 6,K[p[0]]); g(p[2])
g(60); P.stdin.close(); P.wait(); os.remove(f)
