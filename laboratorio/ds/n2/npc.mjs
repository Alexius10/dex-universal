import {sucesos} from './evs.mjs';import {zonas,lug} from './z.mjs';
const S=new Set([113,114,115,116,117,120,121,122,123,124,162,211,213,323,324,325,344,347,348,349,350,351,352,356,195,196]);
for(const z of zonas){const s=sucesos(z.z);if(!s)continue;for(const n of s.n)if(S.has(n.spr)||n.spr>=4096&&n.spr<8000)console.log(z.z,lug[z.w[13]&0x3ff],'f'+z.w[3],JSON.stringify(n))}
