# v1.12: MT y tutores (Rojo Fuego): cambiar MT01 y Tutor 1, avisos de repetido, aleatorio, generar y releer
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
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("MT y tutores"))'); pg.wait_for_timeout(500)
    print('filas:', pg.locator('ul.mtl li').count(), '| MO:', pg.locator('p.sub').last.inner_text()[:80])
    li=pg.locator('ul.mtl li:has(b:text-is("MT01"))'); print('MT01 antes:', li.locator('input').input_value())
    li.locator('input').fill('Terremoto'); li.locator('button.guardar').click(); pg.wait_for_timeout(600)
    print('error:', pg.locator('.error').all_inner_texts())
    li.locator('input').fill('Terremoto'); li.locator('input').fill('Puño Fuego'); li.locator('button.guardar').click(); pg.wait_for_timeout(600)
    print('ok:', pg.locator('p.ok').all_inner_texts())
    li=pg.locator('ul.mtl li:has(b:text-is("Tutor 1"))'); print('Tutor 1 antes:', li.locator('input').input_value())
    li.locator('input').fill('Avalancha'); li.locator('button.guardar').click(); pg.wait_for_timeout(600)
    print('error repetido:', pg.locator('.error').all_inner_texts())
    li.locator('input').fill('Psicorrayo'); li.locator('button.guardar').click(); pg.wait_for_timeout(600)
    print('ok:', pg.locator('p.ok').all_inner_texts())
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_selector('.teselas')
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Aleatorio"))'); pg.wait_for_timeout(400)
    print('aleatorio MT/tutor:', pg.locator('.azar label:has-text("Qué enseña cada MT")').count(), pg.locator('.azar label:has-text("Qué enseña cada tutor")').count())
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_selector('.teselas')
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=300000)
    print('no aplicado:', pg.locator('.aviso-bloque').all_inner_texts())
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v112.gba')
    ctx2=b.new_context(viewport={'width':390,'height':844}); pg2=ctx2.new_page(); pg2.on('pageerror', lambda e: errs.append(str(e))); pg2.add_init_script(INIT)
    cargar(pg2, '/tmp/v112.gba')
    pg2.click('.teselas:not(.seguir) .tesela:has(b:text-is("MT y tutores"))'); pg2.wait_for_timeout(500)
    print('releída:', pg2.locator('ul.mtl li:has(b:text-is("MT01")) input').input_value(), pg2.locator('ul.mtl li:has(b:text-is("Tutor 1")) input').input_value())
    print('ERR', errs); b.close()
