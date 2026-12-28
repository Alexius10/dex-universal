# Pantallas pequeñas: ninguna sección de Platino se sale de ancho ni tiene botones o casillas por debajo de 32 px. ancho.py [rom] [ancho]
import sys; from playwright.sync_api import sync_playwright
rom=sys.argv[1] if len(sys.argv)>1 else '/home/claude/roms/pt/platino_nointro.nds'; W=int(sys.argv[2]) if len(sys.argv)>2 else 320; mal=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    pg=b.new_context(viewport={'width':W,'height':640}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); pg.wait_for_selector('.teselas',timeout=90000); pg.wait_for_timeout(500)
    n=[x for x in pg.locator('.teselas:not(.seguir) .tesela b').all_inner_texts()]
    M="""()=>{const W=innerWidth,r=[];const v=e=>{const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'};for(const e of document.querySelectorAll('.hack *')){const b=e.getBoundingClientRect();if(!b.width||!v(e))continue;let q=e,rec=false;while(q=q.parentElement){const o=getComputedStyle(q).overflowX;if(o!=='visible'){rec=true;break;}}if(!rec&&b.right>W+1)r.push('sale '+e.tagName+'.'+e.className+' '+Math.round(b.right)+' '+(e.textContent||'').trim().slice(0,40));if(/^(BUTTON|SELECT)$/.test(e.tagName)&&b.height<32&&!e.classList.contains('enlace'))r.push('bajo '+e.tagName+'.'+e.className+' '+Math.round(b.height)+' '+(e.textContent||'').trim().slice(0,30));}for(const e of document.querySelectorAll('button b, li b')){if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow==='visible'&&getComputedStyle(e).display!=='inline')r.push('monta '+e.className+' '+e.textContent.slice(0,30));}return [document.documentElement.scrollWidth>W,...new Set(r)].slice(0,6)}"""
    for t in n:
        pg.click(f'.teselas:not(.seguir) .tesela:has(b:text-is("{t}"))'); pg.wait_for_timeout(900)
        for d in pg.locator('.hack details:not([open]) > summary').all()[:6]:
            try: d.click(timeout=800)
            except Exception: pass
        e=pg.locator('ul.ents button.mini').first
        if e.count(): e.click(); pg.wait_for_timeout(600)
        r=pg.evaluate(M)
        if r[0] or len(r)>1: mal+=1; print('FALLO',t,r)
        else: print('ok ',t)
        v=pg.locator('button.volver:has-text("Secciones")')
        if not v.count() and pg.locator('.teselas').count()==0 and pg.locator('.hack').count()==0: pg.goto('http://localhost:4173/#hack'); pg.wait_for_timeout(600)
        if not v.count() and pg.locator('.teselas').count(): continue
        if not v.count(): (pg.locator('button.volver') if pg.locator('button.volver').count() else pg.locator('button:has-text("Listo")')).first.click(timeout=4000); pg.wait_for_timeout(400)
        if not v.count(): pg.screenshot(path="/tmp/an.png"); print("atascado en",t,pg.locator("button").all_inner_texts()[:20])
        v.first.click(timeout=5000); pg.wait_for_selector('.teselas')
    print('errores',errs); mal+=len(errs); b.close()
print('FALLOS',mal); raise SystemExit(mal)
