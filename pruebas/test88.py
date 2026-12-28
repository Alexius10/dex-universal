# v1.34: la etiqueta «cambios» de un hack compara con la ROM original (antes: con los datos de referencia)
import sys
from playwright.sync_api import sync_playwright
ROM=sys.argv[1] if len(sys.argv)>1 else '/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1300,'height':900}); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=180000)
    pg.goto('http://localhost:4173/#movimientos'); pg.wait_for_timeout(1500)
    print('cambios antes:', pg.locator('.tag-cambio').count())
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.teselas', timeout=60000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Regulación actual"))')
    pg.click('text=Comparar con la regulación actual'); pg.wait_for_selector('.campos', timeout=60000)
    pg.click('.acciones .prim:has-text("movimientos")'); pg.wait_for_timeout(1500)
    pg.goto('http://localhost:4173/#movimientos'); pg.wait_for_timeout(1500)
    print('cambios después:', pg.locator('.tag-cambio').count())
    s=pg.locator('input[type=search], input[placeholder*="Buscar"]').first; s.fill('Danza Lluvia'); pg.wait_for_timeout(400)
    pg.locator('tr:has-text("Danza Lluvia") button.enlace').first.click(); pg.wait_for_timeout(600)
    print('ficha:', [t.replace('\n',' ') for t in pg.locator('.cambiado').all_inner_texts()], pg.locator('.leyenda-cambio').all_inner_texts())
    pg.screenshot(path='/tmp/t88.png')
    print('ERR', errs); b.close()
