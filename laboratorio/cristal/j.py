import sys
from pyboy import PyBoy
class J:
    def __init__(s,rom,est,edits=[]):
        d=bytearray(open(rom,'rb').read())
        for a,b in edits:
            i=d.find(bytes(a)); assert i>=0 and d.find(bytes(a),i+1)<0,(a,i); d[i:i+len(b)]=bytes(b)
        open('/tmp/crt/_.gbc','wb').write(d); s.pb=PyBoy('/tmp/crt/_.gbc',window='null',sound_emulated=False,ram_file=open('/home/claude/p251/s.sav','rb'),log_level='ERROR'); s.pb.load_state(open(est,'rb')); s.M=s.pb.memory
    def t(s,n):
        for _ in range(n): s.pb.tick()
    def k(s,x,n=1,w=40):
        for _ in range(n): s.pb.button(x,16 if x in('up','down','left','right') else 8); s.t(w)
    def foto(s,n): s.pb.screen.image.resize((320,288)).save(f'/tmp/crt/{n}.png')
    def ir(s,g,m,w):
        M=s.M
        for _ in range(40):
            M[0xd146]=w; M[0xd147]=g; M[0xd148]=m; M[0xff9f]=0xf5; M[0xd432]=1; s.t(150)
            if (M[0xdcb5],M[0xdcb6])==(g,m): break
            s.k('b',2)
        print('mapa',M[0xdcb5],M[0xdcb6],'yx',M[0xdcb7],M[0xdcb8])
