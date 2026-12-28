import sys,re
d=open(sys.argv[1],'rb').read()
def find(h):
    rx=re.compile(b''.join(b'.' if t=='??' else re.escape(bytes([int(t,16)])) for t in h.split()), re.S)
    return [m.start() for m in rx.finditer(d)]
for h in sys.argv[2:]:
    r=find(h); print(h, '->', [hex(x) for x in r][:12], len(r))
