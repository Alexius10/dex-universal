// v1.58: diez hacks uno encima de otro sin llenar la ROM; ningún archivo pisa a otro y el parche reproduce la ROM
import fs from 'node:fs'; import {leer,escribir,L} from './base.mjs'; const N=await import(L+'rom/nds-escritura.js');
const u=(d,o)=>(d[o]|d[o+1]<<8|d[o+2]<<16|d[o+3]<<24)>>>0; let f=0;
let r=new Uint8Array(fs.readFileSync(process.argv[2]??'/home/claude/roms/pt/platino_nointro.nds')),p=await leer(r);
for(let v=1;v<=10;v++){const e=structuredClone(p);e.especies.forEach((x,i)=>{if(!x.forma_de)x.nombre='Vez'+v+' '+(i%700);});e.zonas[0].metodos[0].ranuras[0].especie=v%2?'pidgey':'rattata';e.encuentros[0].nivel=10+v;const w=escribir(r,p,e);
 if(w.noAplicados.length){f++;console.log('FALLO vuelta',v,w.noAplicados.slice(0,2));break;}
 const fo=u(w.rom,0x48),n=u(w.rom,0x4c)/8,l=[];for(let i=0;i<n;i++){const a=u(w.rom,fo+i*8),b=u(w.rom,fo+i*8+4);if(b>a)l.push([a,b,i]);}l.sort((x,y)=>x[0]-y[0]);for(let i=1;i<l.length;i++)if(l[i][0]<l[i-1][1]){f++;console.log('FALLO se pisan',l[i-1],l[i]);}
 const b=N.crearBPSPaginas(w.rom,w.paginas,undefined,w.movidos);const pa=b.parche??b;
 // aplicar el parche
 let q=4;const num=()=>{let d=0,s=1;for(;;){const x=pa[q++];d+=(x&127)*s;if(x&128)return d;s*=128;d+=s;}};num();const T=num();const md=num();q+=md;const o=new Uint8Array(T);let i=0,sr=0,tr=0;while(q<pa.length-12){const d=num(),k=d&3,len=Math.floor(d/4)+1;if(k===0){o.set(r.subarray(i,i+len),i);}else if(k===1){o.set(pa.subarray(q,q+len),i);q+=len;}else{const z=num(),m=(z&1?-1:1)*Math.floor(z/2);if(k===2){sr+=m;o.set(r.subarray(sr,sr+len),i);sr+=len;}else{tr+=m;for(let g=0;g<len;g++)o[i+g]=o[tr++];}}i+=len;}
 const igual=Buffer.compare(Buffer.from(o),Buffer.from(w.rom))===0;if(!igual){f++;console.log('FALLO parche',v);}
 const z=await leer(w.rom);if(JSON.stringify(z.especies)!==JSON.stringify(e.especies)){f++;console.log('FALLO lectura',v);}
 console.log('vuelta',v,'usado',(u(w.rom,0x80)/1048576).toFixed(2),'MB; parche',pa.length);r=w.rom;p=z;}
console.log('FALLOS',f);process.exit(f?1:0);
