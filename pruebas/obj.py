d=open('roms/cr/Pokemon - Edicion Cristal (Spain).gbc','rb').read()
u16=lambda o:d[o]|(d[o+1]<<8)
# item attributes
for s in (6,7,8):
  for p in range(len(d)-s*6):
    if u16(p)==0 and u16(p+s)==1200 and u16(p+3*s)==600 and u16(p+4*s)==200: print('attrs stride',s,hex(p)); break
# map headers
T=0x94000; w=[u16(T+2*i) for i in range(26)]
def hdr(g,m):
  h=T+w[g-1]-0x4000+(m-1)*9; return d[h:h+9]
def off(bank,p): return bank*0x4000+p-0x4000
def eventos(g,m):
  h=hdr(g,m); a=off(h[0],h[3]|h[4]<<8)
  sb=d[a+6]; sp=u16(a+7); ep=u16(a+9)
  e=off(sb,ep)+2
  nw=d[e]; e+=1+5*nw
  nc=d[e]; e+=1+8*nc
  nb=d[e]; bgs=[d[e+1+5*i:e+6+5*i] for i in range(nb)]; e+=1+5*nb
  no=d[e]; objs=[d[e+1+13*i:e+14+13*i] for i in range(no)]
  return sb,bgs,objs
# Ruta 29 = 24-3; Ruta 30?
for g,m in [(24,3),(26,1),(10,2),(3,52)]:
  sb,bgs,objs=eventos(g,m)
  print(g,m,'bank',hex(sb),'bg',[(b[2],hex(off(sb,b[3]|b[4]<<8))) for b in bgs],'obj types',[(o[7]&15, hex(off(sb,o[9]|o[10]<<8))) for o in objs])
  for o in objs:
    if o[7]&15==1: q=off(sb,o[9]|o[10]<<8); print('  itemball', d[q],d[q+1])
  for b in bgs:
    if b[2]==7: q=off(sb,b[3]|b[4]<<8); print('  hidden', list(d[q:q+3]))
pat=bytes([4,18,9,13,12,0xff])
hits=[i for i in range(len(d)) if d[i:i+6]==pat]; print('mart0', [hex(h) for h in hits])
for h in hits:
  B=h//0x4000*0x4000; ptr=h-B+0x4000
  refs=[t for t in range(B,B+0x4000-1) if u16(t)==ptr]; print(' refs',[hex(r) for r in refs])
  for r in refs:
    ws=[u16(r+2*i) for i in range(40)]; print([hex(x) for x in ws])
import json
b=json.load(open('/tmp/crbase.json'))
gen2=json.load(open('dex-universal/app/public/mapas/gen2.json'))
nom={o['id']:o['nombre'] for o in b['objetos']}
iname=lambda k: nom.get(gen2['objetos'].get(str(k)),'?%d'%k)
T2=0x160c3
for i in range(34):
  p=0x14000+u16(T2+2*i)-0x4000; n=d[p]; print(i, n, [iname(x) for x in d[p+1:p+1+n]], d[p+1+n]==0xff)
p=0x14000+u16(T2+66)-0x4000; end=p+d[p]+2
e=0x18000
while d[e-1]==0: e-=1
print('fin listas',hex(end),'fin datos banco5',hex(e),'libre',0x18000-e, 'bytes tras listas', list(d[end:end+12]))
