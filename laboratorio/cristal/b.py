from j import J
W29=[1,27,3,24,13]
def lab(e):
    s=J('t.gbc','ini.st',e); s.k('b',12); s.t(60); return s
# objeto del suelo: aparecer junto a la Poké Ball (48,2)
for y,x,d in ((3,48,'up'),(2,47,'right'),(2,49,'left')):
    s=lab([(W29,[y,x,3,24,13])]); M=s.M; antes=M[0xd892]; s.ir(24,3,1); s.pb.button(d,3); s.t(20); s.foto('b0'); s.k('a',1,120); s.foto('b1'); s.k('a',4); 
    print('mochila',[(M[0xd893+2*i],M[0xd894+2*i]) for i in range(M[0xd892])],'antes',antes)
    if M[0xd892]>antes or any(M[0xd893+2*i]==36 for i in range(M[0xd892])): break
# salvajes: buscar hierba y andar
hecho=0
for y,x in ((10,40),(12,42),(14,20),(6,6),(8,8),(14,10),(4,34),(14,45),(6,44),(12,36),(4,20),(8,50),(14,52)):
    s=lab([(W29,[y,x,3,24,13])]); M=s.M; s.ir(24,3,1)
    for i in range(24):
        s.k(('left','right')[i%2],1,30)
        if M[0xd22d]: break
    if M[0xd22d]:
        s.t(300); print('COMBATE en',y,x,'especie',M[0xd206],'nivel',M[0xd213]); s.foto('b2'); hecho+=1
        if hecho>=2: break
