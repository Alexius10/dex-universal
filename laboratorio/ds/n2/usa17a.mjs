import {G,INI,guion} from './z.mjs'; const n={};for(let i=0;i<G.length;i++){if(G[i].length<8||INI.has(i))continue;for(const x of guion(i).l)(n[x.c]??=new Set()).add(i)}
console.log('17a',n[0x17a]&&[...n[0x17a]]);console.log('sin usar',[...Array(755).keys()].filter(k=>!n[k]).length)
