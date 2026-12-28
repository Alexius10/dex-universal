// hack.mjs entrada salida "código JS que cambia e (y tiene b)": crea un hack para el laboratorio
import fs from 'node:fs'; import {leer,escribir} from '../base.mjs';
const [,,f,s,c]=process.argv, r=new Uint8Array(fs.readFileSync(f)), b=await leer(r), e=structuredClone(b);
new Function('e','b',c)(e,b); const w=escribir(r,b,e); fs.writeFileSync(s,new Uint8Array(w.rom)); console.log(w.cambios.length,'cambios; no aplicados',w.noAplicados);
