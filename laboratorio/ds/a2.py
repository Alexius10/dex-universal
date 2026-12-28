from pt import *
for k,o in OV.items():
    if o.ramAddress<0x2000000: print('ITCM overlay',k,hex(o.ramAddress),hex(o.ramSize),hex(o.bssSize))
d=open('/home/claude/roms/pt/PKPLT(ES).nds','rb').read()
f=lambda o:u32(d,o); print('arm9 off',hex(f(0x20)),'fin',hex(f(0x20)+f(0x2c)),'ovt',hex(f(0x50)),hex(f(0x54)),'arm7',hex(f(0x30)),'fnt',hex(f(0x40)),'fat',hex(f(0x48)),'banner',hex(f(0x68))); print('usado',hex(f(0x80)),'de',hex(len(d)))
fat=[(u32(d,f(0x48)+8*i),u32(d,f(0x48)+8*i+4),i) for i in range(f(0x4c)//8)]; fat.sort(); print('primeros',[(hex(a),hex(b),i) for a,b,i in fat[:4]]); print('espacio libre final MB',(len(d)-f(0x80))/1e6)
