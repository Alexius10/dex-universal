# v0.57: Regulación actual (movimientos): comparar, aplicar, deshacer, generar y releer
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=120000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Regulación actual"))')
    pg.click('text=Comparar con la regulación actual'); pg.wait_for_selector('.campos', timeout=60000)
    print('campos:', [x.replace('\n',' ') for x in pg.locator('.campos').first.locator('label').all_inner_texts()])
    print(pg.locator('.resumen').first.inner_text())
    pg.locator('text=Ver qué cambia').first.click(); print([x.replace('\n',' ') for x in pg.locator('.lista li').all_inner_texts() if 'Excavar' in x or 'Recuperación' in x])
    pg.screenshot(path='/tmp/v57.png', full_page=True)
    pg.locator('.campos').first.locator('label:has-text("PP") input').uncheck(); pg.wait_for_timeout(200); print('sin PP:', pg.locator('.resumen').first.inner_text())
    pg.click('.acciones .prim:has-text("movimientos")'); pg.wait_for_timeout(800); print(pg.locator('p.ok').inner_text())
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    print('res:', pg.locator('.resultado h3').inner_text(), '| no aplicado:', pg.locator('.aviso-bloque').all_inner_texts())
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v57.gbc')
    print('ERR', errs); b.close()
