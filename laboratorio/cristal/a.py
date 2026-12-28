from j import J
s=J('t.gbc','/home/claude/p251/e13'); M=s.M
s.k('a',1); s.t(60); s.foto('a0')
for x in ['a']*4: s.k(x)
s.foto('a1'); s.t(30); s.k('a',6); s.k('b',10); s.k('a',10); s.t(60); s.foto('a2')
print('equipo',M[0xdcd7],'especie',M[0xdcd8],'nivel',M[0xdcfe],'objeto',M[0xdce0]); s.pb.save_state(open('ini.st','wb'))
