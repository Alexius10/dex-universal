import json,sys,os
sys.argv=[sys.argv[0],'x','y']
D='/home/claude/paquetes'
def cargar(i):
    p=json.load(open(os.path.join(D,i+'.json')))
    b=p['manifiesto']['extiende']
    if not b: return p
    import importlib.util
    return RES(cargar(b),p)
