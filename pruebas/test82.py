# v1.29: coste del Recordador en FR/VH: dinero 800, generar, releer; luego objeto (Perla)
import sys
from playwright.sync_api import sync_playwright
ROM=sys.argv[1] if len(sys.argv)>1 else "/home/claude/roms/fr/pkrofu.gba"
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
def cargar(pg, rom):
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', rom); pg.wait_for_selector('.teselas', timeout=180000)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    cargar(pg, ROM)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))'); pg.wait_for_timeout(400)
    pg.check('label.op:has(b:text-is("Recordador de movimientos")) input'); pg.wait_for_timeout(400)
    pg.get_by_role('radio', name='Dinero').check(); pg.wait_for_timeout(300)
    n=pg.locator('.rec-coste input[type=number]'); n.fill('800'); n.dispatch_event('change'); pg.wait_for_timeout(400)
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_selector('.teselas')
    pg.click('.teselas .tesela:has(b:text-is("Cambios"))'); pg.wait_for_timeout(500)
    print('cambios:', 'Recordador' in pg.inner_text('body'))
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_selector('.teselas')
    pg.click('.gen-btn, .gen-inicio'); pg.wait_for_timeout(400)
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=300000)
    print('no aplicado:', pg.locator('.aviso-bloque').all_inner_texts()[:2])
    pg.click('summary:has-text("Qué se ha escrito")'); print([t for t in pg.locator('.resultado details li').all_inner_texts() if 'Recordador' in t])
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v129.gba')
    ctx2=b.new_context(viewport={'width':390,'height':844}); pg2=ctx2.new_page(); pg2.on('pageerror', lambda e: errs.append(str(e))); pg2.add_init_script(INIT)
    cargar(pg2, '/tmp/v129.gba')
    pg2.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))'); pg2.wait_for_timeout(400)
    print('releído:', pg2.locator('label.op:has(b:text-is("Recordador de movimientos")) input').is_checked(), pg2.get_by_role('radio', name='Dinero').is_checked(), pg2.locator('.rec-coste input[type=number]').input_value())
    pg2.check('.rec-coste label:has-text("Un objeto") input'); pg2.wait_for_timeout(400)
    print('objeto:', pg2.locator('.rec-coste select').input_value())
    print('ERR', errs); b.close()
