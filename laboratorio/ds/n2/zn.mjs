import {zonas,lug} from './z.mjs'; for(const z of zonas){const n=lug[z.b[26]]||lug[z.b[27]];}
const re=new RegExp(process.argv[2]); // el índice del nombre: probar qué byte/campo da nombres
const c=[];for(let k=0;k<24;k++){c[k]=zonas.filter(z=>re.test(lug[z.w[k]&0xff]??'')).map(z=>z.z)}
c.forEach((l,k)=>l.length&&l.length<40&&console.log(k,l.join()));
