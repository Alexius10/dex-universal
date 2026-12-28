# v0.97: recordador de movimientos con coste en dinero; generar y releer
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
def cargar(pg, rom):
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', rom); pg.wait_for_selector('.teselas', timeout=120000)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    cargar(pg, ROM)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))')
    pg.check('label.op:has-text("Recordador de movimientos") input'); pg.wait_for_timeout(400)
    pg.check('.rec-coste label:has-text("Dinero") input'); pg.wait_for_timeout(400)
    pg.fill('.rec-coste input[type=number]', '700'); pg.press('.rec-coste input[type=number]', 'Enter'); pg.locator('.rec-coste input[type=number]').blur(); pg.wait_for_timeout(400)
    pg.check('.rec-coste label:has-text("Un objeto") input'); pg.wait_for_timeout(300)
    print('objetos de pago:', pg.locator('.rec-coste select option').all_inner_texts())
    pg.check('.rec-coste label:has-text("Dinero") input'); pg.wait_for_timeout(300)
    pg.fill('.rec-coste input[type=number]', '700'); pg.locator('.rec-coste input[type=number]').blur(); pg.wait_for_timeout(400)
    pg.screenshot(path='/tmp/v97.png', full_page=True)
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_timeout(300)
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    pg.click('summary:has-text("Qué se ha escrito")'); print([t for t in pg.locator('.resultado details li').all_inner_texts() if 'ecordador' in t or 'Partida' in t], pg.locator('.aviso-bloque').all_inner_texts())
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v97.gbc'); ctx.close()
    ctx=b.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    cargar(pg, '/tmp/v97.gbc')
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))'); pg.wait_for_timeout(400)
    i=pg.locator('label.op:has-text("Recordador de movimientos")')
    print('releída:', i.locator('input').is_checked(), i.locator('input').is_disabled(), i.inner_text()[:60].replace('\n',' '))
    print('ERR', errs); b.close()
