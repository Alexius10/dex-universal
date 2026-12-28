# Revisión: Regulación actual en otros juegos (Esmeralda, Rojo Fuego, Amarillo): aplicar y generar
import sys
from playwright.sync_api import sync_playwright
ROM=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1280,'height':900}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=300000)
    print('teselas:', [x.split('\n')[0] for x in pg.locator('.tesela').all_inner_texts()])
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Regulación actual"))')
    pg.click('text=Comparar con la regulación actual'); pg.wait_for_selector('.campos', timeout=60000)
    print([x.replace('\n',' ') for x in pg.locator('.resumen').all_inner_texts()], [x.replace('\n',' ') for x in pg.locator('section.bloque').nth(1).locator('.campos label').all_inner_texts()])
    pg.locator('.acciones .prim:has-text("movimientos")').click(); pg.wait_for_timeout(1000)
    pg.locator('section.bloque').nth(1).locator('.acciones .prim').click(); pg.wait_for_timeout(2500)
    print(pg.locator('p.ok').inner_text() if pg.locator('p.ok').count() else pg.locator('p.error').all_inner_texts())
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=300000)
    print('res:', pg.locator('.resultado h3').inner_text(), '| no aplicado:', [x[:300] for x in pg.locator('.aviso-bloque').all_inner_texts()[:2]])
    print('ERR', errs); b.close()
