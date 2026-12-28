# v1.51: anda, pelea y abre menús al azar en ROM generadas al azar; avisa si la pantalla se queda congelada
import subprocess,random,sys,glob,os,hashlib
G='/home/claude/tools/gba/'; ST={'frlg':'frlab2.st','e':'emruta101.st','rubi':'rsruta101.st'}
if len(sys.argv)>1: ST={k:v for k,v in ST.items() if k in sys.argv[1]}
mal=0
for f in sorted(sum([glob.glob(f'/tmp/fz/{g}_4[0-3]_[12].gba') for g in ST],[])):
    g=os.path.basename(f).split('_')[0]
    for modo in ('estado','nuevo'):
        R=random.Random(f+modo); c=[G+'gbarun',f]+(['load',G+ST[g]] if modo=='estado' else ['w900']); n=0
        for k in range(14):
            for _ in range(45 if modo=='estado' else 60):
                x=R.random(); c.append(R.choice(['a:4','a:4','b:4']) if x<.5 else R.choice(['up','down','left','right'])+':%d'%R.choice([16,32,64]) if x<.93 else 'start:4'); c.append('w%d'%R.choice([6,20]))
            c+=['shot',f'/tmp/fz/s{n}.ppm']; n+=1
        r=subprocess.run(c,capture_output=True,text=True,timeout=300); H=[hashlib.md5(open(f'/tmp/fz/s{i}.ppm','rb').read()).hexdigest() for i in range(n)]
        u=len(set(H)); fin=len(set(H[-4:])); 
        if fin==1 or r.returncode: mal+=1; os.system(f'cp /tmp/fz/s{n-1}.ppm /tmp/fz/congelada_{os.path.basename(f)}_{modo}.ppm')
        print(os.path.basename(f),modo,'pantallas distintas',u,'CONGELADA?' if fin==1 else 'ok',r.stderr[:80])
print('fallos',mal)
