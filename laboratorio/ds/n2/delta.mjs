import {zonas,lug} from './z.mjs'; const r={};for(const z of zonas){const v=z.w[17]>>13;(r[v]??=new Set()).add((lug[z.b[26]]??'')+':'+z.z)}
for(const k in r)console.log(k,r[k].size,[...r[k]].slice(0,400).join(', ').slice(0,3500))
