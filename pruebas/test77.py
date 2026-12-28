# v1.14: Mejoras del juego de Rojo Fuego / Verde Hoja: tickets de evento; generar, releer (casilla bloqueada en la base)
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
    for t in ['Tickets de evento','Repelente infinito','Botiquín','Caramelo Raro infinito','Recordador de movimientos','Combates dobles solo con 2 Pokémon','MO sin enseñarlas','Correr en interiores','Texto rápido','MT reutilizables','Obediencia total']:
        pg.check(f'label.op:has-text("{t}") input'); pg.wait_for_timeout(400)
        if t == 'Repelente infinito': print('msg rep:', pg.locator('p.ok').all_inner_texts())
    print('msg:', pg.locator('p.ok').all_inner_texts(), pg.locator('.error').all_inner_texts())
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_selector('.teselas')
    print('tesela:', pg.locator('.tesela:has(b:text-is("Mejoras del juego")) small').first.inner_text())
    pg.click('.teselas .tesela:has(b:text-is("Cambios"))'); pg.wait_for_timeout(500)
    print('cambios:', all(x in pg.inner_text('body') for x in ['Tickets de evento en la mochila','Repelente infinito','Botiquín','Caramelo Raro infinito','Recordador de movimientos','Combates dobles solo con 2 Pokémon','MO sin enseñarlas','Correr en interiores','Texto rápido','MT reutilizables','Obediencia total']))
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_selector('.teselas')
    pg.click('.gen-btn, .gen-inicio'); pg.wait_for_timeout(400); print('lleva:', 'Tickets de evento' in pg.inner_text('body'))
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=300000)
    print('no aplicado:', pg.locator('.aviso-bloque').all_inner_texts())
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v114.gba')
    ctx2=b.new_context(viewport={'width':390,'height':844}); pg2=ctx2.new_page(); pg2.on('pageerror', lambda e: errs.append(str(e))); pg2.add_init_script(INIT)
    cargar(pg2, '/tmp/v114.gba')
    pg2.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))'); pg2.wait_for_timeout(400)
    for t in ['Tickets de evento','Repelente infinito','Botiquín','Caramelo Raro infinito','Recordador de movimientos','Combates dobles solo con 2 Pokémon','MO sin enseñarlas','Correr en interiores','Texto rápido','MT reutilizables','Obediencia total']:
        i=pg2.locator(f'label.op:has-text("{t}") input'); print('releída', t, i.is_checked(), i.is_disabled())
    print('ERR', errs); b.close()
