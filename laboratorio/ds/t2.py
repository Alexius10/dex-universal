import sys; sys.path.insert(0,'/home/claude/tools/ds'); from dpg import *
q,que=sys.argv[1],sys.argv[2]; src=f'/tmp/h2_{q}.nds'; rom=open(src,'rb').read()
ELE=h(96,188,6,1,0,0,189,180,181,161,188,6,1,1,0,189,222,32768,150,32768,5,0,32780); OBJ=h(123,428,1,32780,123,328,1,32780,123,362,1,32780) # ficha: objetos
DAR=h(96,150,387,20,0,0x800c)
FOS=DAR[:-0] if 0 else h(96,150,447,20,0,0x800c,500,0x8000,104,150,0x8000,41,0,0x800c,150,1,5,0,0x800c); cod={'mt':FOS+OBJ+h(97,2),'propia':DAR+h(328,0,97,2),'rival':ELE+salto(344,199,758)+h(97,2),'tienda':DAR+OBJ+salto(4,3,7)+h(97,2),'suelo':DAR+OBJ+salto(343,162,807)+h(97,2),'oculto':DAR+OBJ+salto(411,107,894)+h(97,2)}[que]
con(rom,cod,f'/tmp/t2_{que}.nds'); s=E(f'/tmp/t2_{que}.nds'); inicio(s); ordenes(s,"b*28 w400 up*2 w20 a w300 left w20 up w20 a w500"); 
f=lambda n=1,w=60: [ (s.t(w), s.foto()) for _ in range(n)]
f(); 
exec(open(f'/tmp/t2_{que}.txt').read()); s.hoja(f'/tmp/t2_{q}_{que}.png',8)
