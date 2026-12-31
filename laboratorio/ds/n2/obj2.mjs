import fs from 'node:fs';import {G,cab,lug} from './z.mjs';const L='/home/claude/dex-universal/app/src/lib/rom/';const {ordenes5,entradas5}=await import(L+'guiones5.js');const {narc,u16}=await import(L+'nds.js');
import {ord} from './g2.mjs';
for(const k of [1240,1241]){const d=G[k];const E=entradas5(d);console.log(k,E.length,'ordenes5',!!ordenes5(d));}
