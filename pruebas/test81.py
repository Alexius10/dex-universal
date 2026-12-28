# v1.28: ciclos de huevo en 3.ª gen: En bloque muestra Huevos en Rojo Fuego, aplicar la mitad, generar y releer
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
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("En bloque"))'); pg.wait_for_timeout(400)
    print('tarjetas:', pg.locator('h3').all_inner_texts())
    card=pg.locator('section:has(h3:text-is("Huevos")), div:has(> h3:text-is("Huevos"))').last
    sel=card.locator('select'); print('opciones:', sel.locator('option').all_inner_texts()); sel.select_option('2'); card.locator('button:has-text("Aplicar")').click(); pg.wait_for_timeout(1000)
    print('msg:', pg.locator('.ok').all_inner_texts())
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_selector('.teselas')
    pg.click('.gen-btn, .gen-inicio'); pg.wait_for_timeout(400)
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=300000)
    print('no aplicado:', pg.locator('.aviso-bloque').all_inner_texts()[:2])
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v128.gba')
    print('ERR', errs); b.close()
