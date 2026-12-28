from pt import *
import subprocess,json
open('/tmp/tx.mjs','w').write("""import fs from 'node:fs';const L='/home/claude/dex-universal/app/src/lib/rom/';const {abrirNDS,narc,textosGen4}=await import(L+'nds.js');const r=new Uint8Array(fs.readFileSync('/home/claude/roms/pt/PKPLT(ES).nds'));const R=await abrirNDS(async(o,l)=>r.subarray(o,o+l));const n=narc(await R.archivo('msgdata/pl_msg.narc'));const o={};n.forEach((d,i)=>{const t=textosGen4(d);if(t.some(x=>/^L[íi]der$/i.test(x))||t.some(x=>x==='Roco')||t.some(x=>/Hojita/.test(x)&&/quieres|Quieres/.test(x)))o[i]=[t.length,t.filter(x=>/L[íi]der|Alto Mando|Campe|Roco|Hojita/i.test(x)).slice(0,6)]});console.log(JSON.stringify(o));""")
print(subprocess.run(['node','/tmp/tx.mjs'],capture_output=True,text=True).stdout)
T=narc('poketool/trainer/trdata.narc'); import collections
P='/home/claude/ref/pokeplatinum/'; cl=open(P+'generated/trainer_classes.txt').read().split(); c=collections.defaultdict(list)
for i,t in enumerate(T): c[cl[t[1]]].append(i)
print({k:v[:14] for k,v in c.items() if any(z in k for z in('LEADER','ELITE','CHAMP','RIVAL','COMMANDER','GALACTIC_BOSS','CYRUS'))})
# tutores: tabla {movimiento,u8 rojo,azul,amarillo,verde,lugar...}
j=json.load(open(P+'res/pokemon/move_tutors.json')); print(str(j)[:300])
