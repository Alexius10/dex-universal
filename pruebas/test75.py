# v1.10: combates fijos de Rojo Fuego / Verde Hoja: editar Snorlax, aleatorio, generar y releer en la app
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
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Combates fijos y premios"))'); pg.wait_for_timeout(500)
    print('lista:', [x.split('\n')[0][:50] for x in pg.locator('ul.reg li').all_inner_texts()])
    li=pg.locator('ul.reg li:has-text("Snorlax dormido")').first; li.locator('input').first.fill('Gyarados'); li.locator('input').nth(1).fill('40'); li.locator('button.guardar').click(); pg.wait_for_timeout(600)
    print('error:', pg.locator('.error').all_inner_texts())
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_selector('.teselas')
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=300000)
    print('no aplicado:', pg.locator('.aviso-bloque').all_inner_texts())
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v110.gba')
    ctx2=b.new_context(viewport={'width':390,'height':844}); pg2=ctx2.new_page(); pg2.on('pageerror', lambda e: errs.append(str(e))); pg2.add_init_script(INIT)
    cargar(pg2, '/tmp/v110.gba')
    pg2.click('.teselas:not(.seguir) .tesela:has(b:text-is("Combates fijos y premios"))'); pg2.wait_for_timeout(500)
    l2=pg2.locator('ul.reg li').filter(has=pg2.locator('input')).all()
    print('releída:', [(x.locator('input').first.input_value(), x.locator('input').nth(1).input_value()) for x in l2])
    print('ERR', errs); b.close()
