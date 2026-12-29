// datobj.mjs rom n..: datos de objetos (a/0/2/4) en hexadecimal
import fs from 'node:fs'; import {L} from '../base.mjs'; const {abrirNDS,narc}=await import(L+'rom/nds.js');
const b=fs.readFileSync(process.argv[2]), R=await abrirNDS(async(o,n)=>new Uint8Array(b.subarray(o,o+n))), l=narc(await R.archivo('a/0/2/4'));
for(const i of process.argv.slice(3))console.log(i,Buffer.from(l[i]).toString('hex'));
