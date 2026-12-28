import fs from 'node:fs'; const A=process.argv[2]??'/home/claude/dex-universal/app/'; const {resolver}=await import('/home/claude/dex-universal/app/src/lib/datos.js'); const {FORMAS_WEB}=await import('/home/claude/dex-universal/app/src/lib/formas-web.js');
const lee=id=>JSON.parse(fs.readFileSync(A+`public/paquetes/${id}.json`)), res=id=>{const p=lee(id);const b=p.manifiesto.extiende;return b?resolver(res(typeof b==='string'?b:b.id),p):p};
let mal=0; const formas=new Set(), sin=new Set();
for(const f of fs.readdirSync(A+'public/paquetes')){ if(f==='indice.json'||!f.endsWith('.json'))continue; const j=JSON.parse(fs.readFileSync(A+'public/paquetes/'+f)); if(!j.manifiesto)continue; const p=res(f.slice(0,-5)),E=p.especies,M=new Map(E.map(e=>[e.id,e])),g={};
 for(const e of E)(g[e.nombre]??=[]).push(e.id); const rep=Object.entries(g).filter(x=>x[1].length>1);
 const ig=E.filter(e=>{const b=M.get(e.forma_de);if(e.forma_de){formas.add(e.id);if(!FORMAS_WEB[e.id])sin.add(e.id)} return b&&['stats','tipos','habilidades','aprendizaje'].every(k=>JSON.stringify(e[k])===JSON.stringify(b[k]))}).map(e=>`${e.id} «${e.nombre}» ${e.tipo_forma}`);
 mal+=rep.length; console.log(f,E.length,'| repetidos',JSON.stringify(rep),'| iguales a su base',ig.join('; ')); }
console.log('formas sin número',[...sin]); process.exitCode=mal||sin.size?1:0; 0&&fs.writeFileSync('/tmp/formas.txt',[...formas].filter(i=>FORMAS_WEB[i]).map(i=>FORMAS_WEB[i]+' '+i).join('\n')+'\n');
