from pyboy import PyBoy
class J:
    def __init__(s,rom,est=None,edits=[]):
        d=bytearray(open(rom,'rb').read())
        for a,b in edits:
            i=d.find(bytes(a)); assert i>=0 and d.find(bytes(a),i+1)<0,(a,i); d[i:i+len(b)]=bytes(b)
        open('/tmp/gs/_.gbc','wb').write(d); s.pb=PyBoy('/tmp/gs/_.gbc',window='null',sound_emulated=False,log_level='ERROR'); s.M=s.pb.memory
        if est: s.pb.load_state(open(est,'rb'))
    def t(s,n):
        for _ in range(n): s.pb.tick()
    def k(s,x,n=1,w=40):
        for _ in range(n): s.pb.button(x,16 if x in('up','down','left','right') else 8); s.t(w)
    def foto(s,n): s.pb.screen.image.resize((320,288)).save(f'/tmp/gs/{n}.png')
    def mapa(s): return s.M[0xda00],s.M[0xda01],s.M[0xda02],s.M[0xda03]
    def ir(s,g,m,w):
        M=s.M
        for _ in range(40):
            M[0xd043]=w; M[0xd044]=g; M[0xd045]=m; M[0xffa1]=0xf5; M[0xd159]=1; s.t(150)
            if (M[0xda00],M[0xda01])==(g,m): break
            s.k('b',2)
        print('mapa',s.mapa())
def hoja(ns,sal,c=4):
    from PIL import Image
    I=[Image.open(f'/tmp/gs/{n}.png') for n in ns]; W=Image.new('RGB',(320*c,288*((len(I)+c-1)//c)))
    for i,x in enumerate(I): W.paste(x,(320*(i%c),288*(i//c)))
    W.save(sal)
