from b2 import *
A=A9;B=0x2000000
print('rival/contraparte'); dis(A,B,0x206b0e0,0x206b160)
# GetPlayerStarter: justo antes
import re
def fn(a):
    # retrocede hasta push
    while not (0xb400<=u16(A,a-B)<=0xb5ff): a-=2
    return a
for n,a in (('rival',fn(0x206b12c-6)),('contra',fn(0x206b154-6))): print(n,hex(a),[hex(x) for x in bls(A,B,a)],[(k,[hex(x) for x in bls(bytes(o.data),o.ramAddress,a)]) for k,o in OV.items() if bls(bytes(o.data),o.ramAddress,a)])
