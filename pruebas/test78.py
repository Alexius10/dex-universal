# v1.23: límite de nivel en FR/VH: activar, 27 topes, personalizado (1.ª medalla = 12), generar y releer
from playwright.sync_api import sync_playwright
import sys
ROM=sys.argv[1] if len(sys.argv)>1 else '/home/claude/roms/fr/pkrofu.gba'
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
def cargar(pg, rom):
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', rom); pg.wait_for_selector('.teselas', timeout=180000)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    cargar(pg, ROM)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))'); pg.wait_for_timeout(400)
    pg.check('label.op:has(b:text-is("Límite de nivel")) input'); pg.wait_for_timeout(500)
    print('hitos:', pg.locator('.hitos li').count(), pg.locator('.hitos .fijo').all_inner_texts()[:5])
    pg.click('.modos button:has-text("Personalizado")'); pg.wait_for_timeout(500)
    inp=pg.locator('input[aria-label="Tope: 1.ª medalla"]'); inp.fill('12'); inp.dispatch_event('change'); pg.wait_for_timeout(500)
    print('msg:', pg.locator('p.ok').all_inner_texts(), pg.locator('.error').all_inner_texts())
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_selector('.teselas')
    pg.click('.teselas .tesela:has(b:text-is("Cambios"))'); pg.wait_for_timeout(500)
    print('cambios:', 'Límite de nivel (topes personalizados)' in pg.inner_text('body'))
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_selector('.teselas')
    pg.click('.gen-btn, .gen-inicio'); pg.wait_for_timeout(400)
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=300000)
    print('no aplicado:', pg.locator('.aviso-bloque').all_inner_texts(), 'límite' in pg.inner_text('body').lower())
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v123.gba')
    ctx2=b.new_context(viewport={'width':390,'height':844}); pg2=ctx2.new_page(); pg2.on('pageerror', lambda e: errs.append(str(e))); pg2.add_init_script(INIT)
    cargar(pg2, '/tmp/v123.gba')
    pg2.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))'); pg2.wait_for_timeout(400)
    i=pg2.locator('label.op:has(b:text-is("Límite de nivel")) input'); print('releída', i.is_checked(), i.is_disabled())
    print('personalizado:', pg2.locator('.modos button.on').inner_text().split('\n')[0], pg2.locator('input[aria-label="Tope: 1.ª medalla"]').input_value())
    print('ERR', errs); b.close()
