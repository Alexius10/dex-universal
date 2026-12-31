import fs from 'node:fs';const A=JSON.parse(fs.readFileSync('zA.json')),B=JSON.parse(fs.readFileSync('zB.json'));
const M=['hierba','hierba_oscura','hierba_movida','surf','surf_ondas','pesca','pesca_ondas','masiva','claro_1','claro_2','claro_3'];
const par=new Map();A.forEach((z,k)=>z.metodos.forEach((m,j)=>{const n=B[k].metodos.find(q=>q.clave===m.clave&&q.temporada===m.temporada);const t=new Map();m.ranuras.forEach((r,i)=>{const s=n.ranuras[i].especie;if(r.especie!==s){const p=r.especie+' '+s;t.set(p,[...(t.get(p)??[]),i])}});for(const[p,l]of t)par.set(p,[...(par.get(p)??[]),z.id.slice(5)+String.fromCharCode(97+M.indexOf(m.clave))+(m.temporada!=null?'-'+m.temporada:'')+':'+l.join('.')])}));
const t=[...par].map(([p,l])=>p+' '+l.join(' ')).join('\n');
fs.writeFileSync('/home/claude/dex-universal/app/src/lib/exclusivosB2.js',`// v1.98: huecos de los salvajes que cambian entre Negro 2 y Blanco 2, como en exclusivosBW.js («Negro 2, Blanco 2» y dónde). Incluye los Claros
// Ocultos (letras i, j y k: poco común, raro y muy raro). Sacados comparando las dos ROM españolas.
const METODOS = [${M.map(x=>`'${x}'`).join(', ')}];
export const HUECOS_B2 = \`
${t}
\`.trim().split('\\n').flatMap(l => { const [n, b, ...d] = l.split(' '); return d.map(x => { const [, z, m, t, r] = /^(\\d+)([a-k])(?:-(\\d))?:(.+)$/.exec(x); return { zona: \`zona-\${z}\`, metodo: METODOS[m.charCodeAt(0) - 97], ...(t ? { temporada: +t } : {}), ranuras: r.split('.').map(Number), par: [n, b] }; }); });
`);
console.log(A.filter(z=>+z.id.slice(5)>=1000).slice(0,3).map(z=>[z.id,z.nombre,z.metodos.map(m=>m.nombre)]))
