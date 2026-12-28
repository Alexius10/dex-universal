from lab2 import *
FL=int(sys.argv[1],16)
lab=h(41,0x4108,9)+salto(61,int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]))+FIN
da=h(784)+b'\x01\x00'+h(776)+mon(447,20)+h(293)+FIN
cod=h(32,FL,28)+bytes([1])+struct.pack('<i',len(da))+da+lab
s=frio(con('/tmp/hg2/hack2.nds',cod,'/tmp/hg2/c_huevo.nds')); s.S.clear(); s.t(100); s.foto()
s.k('down',2,20,16)
for i in range(150):
    s.t(64,K['right']); s.t(64,K['left'])
    if i%25==0: s.foto()
for i in range(16): s.k('a',1,110); s.foto()
s.k('b',4,60); s.foto(); s.e.savestate.save_file('/tmp/hg2/c_huevo.st'); s.hoja('/tmp/hg2/c_huevo.png',8)
