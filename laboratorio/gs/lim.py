from pyboy import PyBoy
def prueba(rom,st,cr,t):
    pb=PyBoy(rom,window='null',sound_emulated=False,log_level='ERROR'); pb.load_state(open(st,'rb')); pb.tick(); M=pb.memory; R=pb.register_file; SP=R.SP
    EV=0xda72 if cr else 0xd7b7; BD=0xd857 if cr else 0xd57c
    AZ,BT,UN,VI=(0xd990,0xd9a7,0xd9b5,0xd9b7) if cr else (0xd6d4,0xd6df,0xd6e9,0xd6eb)
    def cap():
        c=[0xf3,0x21,0x04,0x7c,0x3e,0x7c,0xcf,0x18,0xfe]
        for i,x in enumerate(c): M[0xc3a0+i]=x
        R.SP=SP; R.PC=0xc3a0
        for _ in range(60):
            pb.tick()
            if 0xc3a7<=R.PC<=0xc3a8: return R.E
        return 'cuelga'
    def ev(n,v=1): a=EV+n//8; M[a]=(M[a]&~(1<<n%8))|(v<<n%8)
    def esc(a,v): M[a]=v
    out=[('partida nueva',cap())]
    def paso(n,f): f(); out.append((n,cap()))
    paso('1.ª medalla',lambda:esc(BD,1))
    paso('Pozo Slowpoke',lambda:(ev(43),esc(AZ,1)))
    paso('2.ª medalla',lambda:esc(BD,3))
    paso('aparece el rival',lambda:ev(1727,0)); paso('rival Azalea',lambda:(ev(1727),esc(AZ,0)))
    paso('3.ª medalla',lambda:esc(BD,7))
    paso('rival Torre',lambda:(ev(1733) if cr else None, esc(BT,2 if cr else 1)))
    paso('4.ª medalla',lambda:esc(BD,15)); paso('5.ª',lambda:esc(BD,31)); paso('6.ª',lambda:esc(BD,63)); paso('escondite',lambda:ev(1396)); paso('7.ª',lambda:esc(BD,127))
    paso('rival subterráneo',lambda:esc(UN,1)); paso('Torre Radio',lambda:ev(1393)); paso('8.ª',lambda:esc(BD,255)); paso('rival Victoria',lambda:esc(VI,1))
    for i,n in enumerate(['Mento','Koga','Bruno','Karen']): paso(n,lambda:ev(1464+i))
    paso('Lance (Hall de la Fama)',lambda:(ev(1468),ev(68)))
    paso('volver a la Meseta',lambda:[ev(1464+i,0) for i in range(5)])
    for k in range(1,9): paso(f'Kanto {k}',lambda:esc(BD+1,(1<<k)-1))
    print(t); print('  ',' · '.join(f'{a}: {b}' for a,b in out))
prueba('/tmp/gs/cristal_viejo.gbc','/home/claude/p251/e13',1,'CRISTAL v1.49'); prueba('/tmp/gs/cristal_nuevo.gbc','/home/claude/p251/e13',1,'CRISTAL corregido'); prueba('/tmp/gs/cristal_reparado.gbc','/home/claude/p251/e13',1,'CRISTAL reparado')
for v in ('oro','plata'): prueba(f'/tmp/gs/mej_{v}_gratis.gbc',f'/tmp/gs/{v}2.st',0,v)
