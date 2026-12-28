# v0.51: límite de nivel y Caramelo Raro infinito: activar, fijar un tope, generar y releer
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
def cargar(pg, rom):
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', rom); pg.wait_for_selector('.teselas', timeout=120000)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    cargar(pg, ROM)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))')
    pg.check('label.op:has-text("Límite de nivel") input'); pg.wait_for_timeout(500)
    pg.check('label.op:has-text("Caramelo Raro infinito") input'); pg.wait_for_timeout(500)
    print('hitos:', pg.locator('.hitos li').count(), '| 1º auto:', pg.locator('.hitos li').first.inner_text().replace('\n',' '), '| inputs en auto:', pg.locator('.hitos input').count())
    pg.screenshot(path='/tmp/v56_auto.png', full_page=True)
    pg.click('.modos button:has-text("Personalizado")'); pg.wait_for_timeout(500)
    print('personal: inputs', pg.locator('.hitos input').count(), '| 1º', pg.locator('.hitos li').first.inner_text().replace('\n',' '), pg.locator('.hitos li').first.locator('input').input_value())
    i=pg.locator('input[aria-label="Tope: 2.ª medalla de Johto"]'); i.fill('14'); i.press('Tab'); pg.wait_for_timeout(500)
    print('tras fijar:', pg.locator('.hitos li').nth(1).locator('input').input_value(), '| 3º:', pg.locator('.hitos li').nth(2).locator('input').input_value(), '| modo', pg.locator('.modos button.on').inner_text().split(chr(10))[0])
    pg.screenshot(path='/tmp/v56_personal.png', full_page=True)
    pg.click('.n-movil'); pg.wait_for_timeout(300); print('cambios reglas:', pg.locator('section.grupo:has(h3:text-is("Reglas"))').inner_text().replace('\n',' | '))
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    print('res:', pg.locator('.resultado h3').inner_text(), '| no aplicado:', pg.locator('.aviso-bloque').count())
    pg.click('summary:has-text("Qué se ha escrito")'); print([t for t in pg.locator('.resultado details li').all_inner_texts() if 'nivel' in t.lower() or 'Caramelo' in t])
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v51.gbc'); ctx.close()
    ctx=b.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    cargar(pg, '/tmp/v51.gbc')
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))'); pg.wait_for_timeout(400)
    print('releída: límite', pg.locator('label.op:has-text("Límite de nivel") input').is_checked(), pg.locator('label.op:has-text("Límite de nivel") input').is_disabled(), '| caramelo', pg.locator('label.op:has-text("Caramelo Raro infinito") input').is_checked(), '| tope 2:', pg.locator('.hitos li').nth(1).locator('input').input_value(), '| modo', pg.locator('.modos button.on').inner_text().split(chr(10))[0])
    print('ERR', errs); b.close()
