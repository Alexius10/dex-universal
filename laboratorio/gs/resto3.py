import sys; v=sys.argv[1]
exec(open('resto2.py').read().split('# Caramelo\n')[0])
def mt(M): M[0xd57e+5]=1; M[0xda2d]=0; M[0xda2e]=0
for suf in ('gratis',''):
    s=carga(suf,mt); M=s.M; s.k('start',1,60); s.k('down',1); s.k('a',1,60); s.k('right',3,60); s.k('a',14,110)
    print('MT06',suf or 'original','movs',[M[0xda2c+k] for k in range(4)],'cantidad',M[0xd57e+5])
for suf in ('gratis',''):
    r=[]
    for b in (0,1):
        s=carga(suf); s.ir(24,4,1); y0=s.mapa()[2]; n=0
        if b: s.pb.button_press('b')
        s.pb.button_press('down')
        while s.mapa()[2]<y0+3 and n<200: s.pb.tick(); n+=1
        r.append(n)
    print('correr',suf or 'original','fotogramas para 3 casillas: sin B',r[0],', con B',r[1])
# Repelente andando en la hierba de la Ruta 29 (salvajes nv 2-4; Cyndaquil nv 5) y con el primero a nv 2
o=open(f'/home/claude/roms/gs/{v}.gbc','rb').read(); i=o.find(bytes([1,27,3,24])); W=list(o[i:i+5])
def hierba(rep,nv,pasos=160):
    s=carga('gratis',None,[(W,[4,34]+W[2:])]); M=s.M; M[0xda2a+31]=nv; M[0xd9eb]=rep; s.ir(24,3,1)
    for k in range(pasos):
        s.k(('left','right')[k%2],1,26)
        if M[0xd116]: s.t(300); return f'combate en el paso {k}: especie {M[0xd0ef]} nv {M[0xd0fc]}',M[0xd9eb]
    return f'{pasos} pasos sin combate',M[0xd9eb]
print('sin Repelente, nv 5:',hierba(0,5)); print('con Repelente, nv 5:',hierba(255,5)); print('con Repelente, nv 2:',hierba(255,2)); print('Superrepelente normal (200):',hierba(200,5,60))
# experiencia en el tope: GiveExperiencePoints real, combate ganado
def combate(suf,nv):
    s=carga(suf,None,[(W,[4,34]+W[2:])] ); M=s.M
    e={5:135-0,9:0}
    s.ir(24,3,1)
    for k in range(200):
        s.k(('left','right')[k%2],1,26)
        if M[0xd116]: break
    s.t(400)
    # nivel y experiencia del activo a mano (parasitario: 9 -> 9^3*6/5-15*81+100*9-140)
    M[0xda2a+31]=nv; M[0xcb19]=nv
    ex=int(6*nv**3/5-15*nv**2+100*nv-140); 
    for k,x in enumerate((ex>>16&255,ex>>8&255,ex&255)): M[0xda32+k]=x
    M[0xd0ff]=0; M[0xd100]=1  # PS del rival
    for k in range(40):
        s.k('a',1,60)
        if not M[0xd116]: break
    e2=(M[0xda32]<<16)+(M[0xda33]<<8)+M[0xda34]; return ex,'->',e2,'nv',M[0xda2a+31]
print('exp en el tope (nv 9)',combate('gratis',9),'| original',combate('',9)); print('exp por debajo (nv 6)',combate('gratis',6))
