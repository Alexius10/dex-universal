# v1.45: auditoría visual: desbordes, contraste, texto cortado, botones pequeños y botones sin nombre, en cada sección
import sys, json, os
from playwright.sync_api import sync_playwright
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true});"
ROMS={'pt':'/home/claude/roms/pt/platino_nointro.nds','ru':'/home/claude/roms/rs/rubi.gba','em':'/home/claude/roms/em/ind-pes.gba','fr':'/home/claude/roms/fr/pkrofu.gba','or':'/home/claude/roms/gs/oro.gbc','pl':'/home/claude/roms/gs/plata.gbc','cr':'/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'}
JS=r"""()=>{
const out={desborde:[],contraste:[],cortado:[],pequeno:[],sinNombre:[]};
const W=document.documentElement.clientWidth;
const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}); 
const col=c=>{cv.clearRect(0,0,1,1);cv.fillStyle='#000';cv.fillStyle=c;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]/255]};
const lum=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};
const mez=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3])).concat(1);
const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>.05};
const nom=e=>(e.tagName.toLowerCase()+(e.className&&e.className.baseVal===undefined?'.'+String(e.className).replace(/svelte-\S+/g,'').trim().split(/\s+/).join('.'):''));
const fondo=e=>{let pila=[],img=false;for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x);if(s.backgroundImage.includes('gradient'))img=true;const c=col(s.backgroundColor);if(c[3]>0){pila.push(c);if(c[3]>=.99)break}}let b=[255,255,255,1];for(const c of pila.reverse())b=mez(c,b);return [b,img]};
const vistos=new Set();
for(const e of document.querySelectorAll('body *')){
 if(!vis(e)||e.closest('svg')||e.closest('.escena'))continue;
 const r=e.getBoundingClientRect(),s=getComputedStyle(e);
 let scroll=false;for(let x=e.parentElement;x;x=x.parentElement){const o=getComputedStyle(x).overflowX;if(o==='auto'||o==='scroll'||o==='hidden'){scroll=true;break}}
 if(r.right>W+1&&!scroll&&s.position!=='fixed')out.desborde.push(nom(e)+' '+Math.round(r.right-W)+'px '+(e.innerText||'').slice(0,40));
 const propio=[...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).map(n=>n.textContent.trim()).join(' ');
 if(propio){
  const [b,img]=fondo(e);let c=mez(col(s.color),b);let op=1;for(let x=e;x;x=x.parentElement)op*=+getComputedStyle(x).opacity;c=mez([c[0],c[1],c[2],op],b);
  const L1=lum(c),L2=lum(b),k=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05),px=parseFloat(s.fontSize),g=px>=24||(px>=18.66&&+s.fontWeight>=700);
  const dis=e.closest('button:disabled,[aria-disabled=true]');
  if(k<(g?3:4.5)&&!img&&!dis){const key=nom(e)+s.color+b;if(!vistos.has(key)){vistos.add(key);out.contraste.push(k.toFixed(2)+' '+nom(e)+' «'+propio.slice(0,40)+'» '+s.color+' / rgb('+b.slice(0,3).map(Math.round)+')')}}
  if(px<12)out.pequeno.push('texto '+px+'px '+nom(e)+' «'+propio.slice(0,30)+'»');
  if(e.scrollWidth>e.clientWidth+1&&s.overflowX==='hidden'&&s.display!=='inline')out.cortado.push(nom(e)+' «'+propio.slice(0,60)+'»');
 }
 if(e.matches('button,a[href],select,input:not([type=hidden]):not([type=file])')){
  const lab=e.closest('label');const rr=lab?lab.getBoundingClientRect():r;
  if((rr.height<36||rr.width<24)&&!e.closest('p'))out.pequeno.push('toque '+Math.round(rr.width)+'x'+Math.round(rr.height)+' '+nom(e)+' «'+(e.innerText||e.getAttribute('aria-label')||'').slice(0,30)+'»');
  const n=(e.innerText||'').trim()||e.getAttribute('aria-label')||e.getAttribute('title')||e.getAttribute('placeholder')||(e.id&&document.querySelector('label[for="'+e.id+'"]'))||(lab&&lab.innerText.trim());
  if(!n)out.sinNombre.push(nom(e));
 }
}
for(const k in out)out[k]=[...new Set(out[k])].slice(0,14);
return out}"""
j=sys.argv[1]; tema=sys.argv[2]; ancho=int(sys.argv[3]); D=f'/tmp/rev/{j}_{tema}_{ancho}'; os.makedirs(D,exist_ok=True)
res={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':ancho,'height':844 if ancho<800 else 800},color_scheme=tema,reduced_motion='reduce'); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append('consola: '+m.text) if m.type=='error' and 'ERR_' not in m.text and 'Failed to load' not in m.text else None); pg.add_init_script(INIT)
    def mira(n):
        res[n]=pg.evaluate(JS); pg.screenshot(path=f'{D}/{n.replace("/","-").replace(" ","_")}.png',full_page=True)
    if j=='app':
        for h in ['hack','partida','pokedex','movimientos','tipos','juegos','ajustes']:
            pg.goto(f'http://localhost:4173/#{h}'); pg.wait_for_timeout(1500); mira(h)
        pg.goto('http://localhost:4173/#pokedex'); pg.wait_for_timeout(1000); pg.locator('.lista button').nth(5).click(); pg.wait_for_timeout(900); mira('ficha_pokemon')
        pg.goto('http://localhost:4173/#movimientos'); pg.reload(); pg.wait_for_timeout(1200); pg.locator('.movs button, .movs tr.click').nth(3).click(); pg.wait_for_timeout(900); mira('ficha_movimiento')
    else:
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROMS[j]); pg.wait_for_selector('.teselas', timeout=180000); pg.wait_for_timeout(500); mira('inicio')
        ts=pg.locator('.teselas:not(.seguir) .tesela b').all_text_contents()
        for t in ts+['Receta']:
            if t=='Receta': pg.click('.receta-ini')
            else: pg.click(f'.teselas:not(.seguir) .tesela:has(b:text-is("{t}"))')
            pg.wait_for_timeout(700); mira(t)
            vb=pg.locator('button.volver:has-text("Secciones")')
            if vb.count(): vb.first.click()
            else: pg.locator('nav.tabs button').first.click()
            try: pg.wait_for_selector('.teselas',timeout=6000)
            except Exception:
                pg.locator('nav.tabs button').first.click(); pg.wait_for_timeout(800)
                if pg.locator('button.volver:has-text("Secciones")').count(): pg.click('button.volver:has-text("Secciones")')
                pg.wait_for_selector('.teselas',timeout=20000)
        pg.click('.gen-inicio'); pg.wait_for_timeout(600); mira('Generar')
    b.close()
json.dump(dict(res=res,errs=errs),open(f'{D}/res.json','w'),ensure_ascii=False,indent=1)
from collections import defaultdict
ag=defaultdict(list)
for n,r in res.items():
    for k,l in r.items():
        for x in l: ag[(k,x)].append(n)
for (k,x),ns in sorted(ag.items(),key=lambda a:(a[0][0],-len(a[1]))): print(f'{k} [{len(ns)}: {", ".join(ns[:3])}] {x}')
print('ERRORES',errs)
