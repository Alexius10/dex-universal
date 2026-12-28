# v1.31: Regulación actual: nombre, nota de precisión y Danza Lluvia/Arraigo a «—» tras aplicar (Cristal y Rojo Fuego)
import sys
from playwright.sync_api import sync_playwright
ROM=sys.argv[1]; MOV=sys.argv[2]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=120000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Regulación actual"))')
    pg.click('text=Comparar con la regulación actual'); pg.wait_for_selector('.campos', timeout=60000)
    print('nota:', pg.locator('.nota-prec').all_inner_texts())
    pg.locator('text=Ver qué cambia').first.click(); pg.wait_for_timeout(300)
    print([x.replace('\n',' ') for x in pg.locator('li').all_inner_texts() if MOV in x])
    pg.screenshot(path='/tmp/t85.png', full_page=False)
    pg.click('.acciones .prim:has-text("movimientos")'); pg.wait_for_timeout(800)
    pg.evaluate("document.querySelector('.nav-hack, nav.tabs button')") 
    pg.goto('http://localhost:4173/#movimientos'); pg.wait_for_timeout(1500)
    s=pg.locator('input[type=search], input[placeholder*="Buscar"]').first; s.fill(MOV); pg.wait_for_timeout(500)
    print('tabla:', [x.replace('\n',' ').replace('\t',' ') for x in pg.locator('tr').all_inner_texts() if MOV in x])
    pg.screenshot(path='/tmp/t85b.png', full_page=False)
    print('ERR', errs); b.close()
