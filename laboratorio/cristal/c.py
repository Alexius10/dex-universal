from j import J
# tienda: aparecer delante del dependiente (3,3) mirando a la izquierda
s=J('t.gbc','ini.st',[([7,2,1,26,3],[3,3,1,26,3])]); M=s.M; s.k('b',12); s.t(60)
M[0xd84e]=0x0f; M[0xd84f]=0x42; M[0xd850]=0x3f
s.ir(26,4,1); s.foto('c0'); s.k('left',1); s.k('a',3,80); s.k('a',1,120); s.foto('c1')
s.k('down',3,20); s.t(20); s.foto('c2'); s.k('down',2,20); s.t(20); s.foto('c3')
n=M[0xd892]; s.k('a',1,60); s.k('a',1,60); s.k('a',2,80); print('mochila',[(M[0xd893+2*i],M[0xd894+2*i]) for i in range(M[0xd892])],'balls',[(M[0xd8d8+2*i],M[0xd8d9+2*i]) for i in range(M[0xd8d7])],'dinero',M[0xd84e]*65536+M[0xd84f]*256+M[0xd850]); s.foto('c4')
