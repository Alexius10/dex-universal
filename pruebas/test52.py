# v0.61: aleatorio de movimientos que aprenden (solo eso), generar y comprobar
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=120000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Aleatorio"))')
    for n in ('Pokémon salvajes','Entrenadores','Iniciales y regalos'): pg.uncheck(f'.opc label:has-text("{n}") input')
    pg.check('.opc label:has-text("Movimientos que aprenden") input'); pg.wait_for_timeout(200)
    pg.check('.mov label:has-text("Qué MT puede aprender") input')
    print('aviso tipo:', 'Ojo' in pg.locator('.mov').inner_text())
    pg.fill('input[aria-label="Semilla del aleatorio"]', '42')
    pg.screenshot(path='/tmp/v61.png', full_page=True)
    pg.click('.azar .acciones .prim'); pg.wait_for_selector('.azar .ok', timeout=60000); print(pg.locator('.azar .ok').inner_text())
    pg.click('.n-movil'); pg.wait_for_timeout(300); print('cambios:', pg.locator('.n-movil').inner_text())
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=180000)
    print('res:', pg.locator('.resultado h3').inner_text(), '| no aplicado:', pg.locator('.aviso-bloque').all_inner_texts()[:3])
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v61.gbc')
    print('ERR', errs); b.close()
