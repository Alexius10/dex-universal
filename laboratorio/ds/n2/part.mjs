import fs from 'node:fs'; const {narc}=await import('/home/claude/dex-universal/app/src/lib/rom/nds.js');
for(let f=180;f<307;f++){let x;try{x=narc(new Uint8Array(fs.readFileSync(`/tmp/n2/negro2/a/${f}.narc`)))}catch{continue}
 if(x.length>=14&&x.length<=18&&x.every(q=>q.length%4===0||q.length%16===0))console.log(f,x.map(q=>q.length).join())}
