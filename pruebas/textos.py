# Ningún texto se sale de su botón o recuadro: todas las pestañas, Ajustes y las secciones de un hack, a 320, 360 y 412 px. textos.py [rom]
import sys; from playwright.sync_api import sync_playwright
rom=sys.argv[1] if len(sys.argv)>1 else '/home/claude/roms/em/ind-pes.gba'; mal=0
M="""()=>{const r=new Set();const w=document.createTreeWalker(document.body,4);let t;while(t=w.nextNode()){if(!t.textContent.trim())continue;const p=t.parentElement,s=getComputedStyle(p);if(s.visibility==='hidden'||s.display==='none'||p.closest('svg,option,script,style'))continue;const g=document.createRange();g.selectNodeContents(t);const a=g.getBoundingClientRect();if(a.width<2||a.height<2)continue;let q=p;while(q&&q!==document.body){const c=getComputedStyle(q);if(c.overflowX!=='visible'&&c.display!=='inline')break;const borde=parseFloat(c.borderLeftWidth)>0||parseFloat(c.borderTopWidth)>1||(c.backgroundColor!=='rgba(0, 0, 0, 0)');if(borde&&c.display!=='inline'){const b=q.getBoundingClientRect();if(b.width&&(a.right>b.right+1||a.left<b.left-1))r.add(t.textContent.trim().slice(0,40)+' | '+q.tagName+'.'+String(q.className).slice(0,30)+' +'+Math.round(Math.max(a.right-b.right,b.left-a.left)));break}q=q.parentElement}}return[...r]}"""
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for W in (320,360,412):
        pg=b.new_context(viewport={'width':W,'height':760}).new_page(); pg.add_init_script(INIT); vis=set()
        def mira(n):
            global mal
            for x in pg.evaluate(M):
                if x not in vis: vis.add(x); mal+=1; print('FALLO',W,n,x)
        for h in ('hack','partida','pokedex','datos','juegos','ajustes'):
            pg.goto('http://localhost:4173/#'+h); pg.reload(); pg.wait_for_timeout(1500); mira(h); pg.screenshot(path=f'/tmp/tx_{h}_{W}.png')
        pg.goto('http://localhost:4173/#hack'); pg.reload(); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); pg.wait_for_selector('.teselas',timeout=90000); pg.wait_for_timeout(500); mira('secciones')
        n=pg.locator('.teselas:not(.seguir) .tesela b').all_inner_texts()
        for t in n:
            pg.click(f'.teselas:not(.seguir) .tesela:has(b:text-is("{t}"))'); pg.wait_for_timeout(900)
            for d in pg.locator('.hack details:not([open]) > summary').all()[:6]:
                try: d.click(timeout=800)
                except Exception: pass
            mira(t)
            if pg.locator('.teselas').count(): continue
            for _ in range(4):
                if pg.locator('.teselas').count(): break
                v=pg.locator('button.volver:visible, button:has-text("Listo"):visible')
                if v.count(): v.first.click(timeout=4000)
                else: print('sin volver',t); pg.goto('http://localhost:4173/#hack')
                pg.wait_for_timeout(500)
        print('ancho',W,len(n),'secciones')
    b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
