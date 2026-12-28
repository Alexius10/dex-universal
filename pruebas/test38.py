# v0.44: cabeceras de pantalla, «Nuevo Pokémon/movimiento» plegable, filtros en píldora
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844}); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=120000)
    pg.click('.tabs >> text=Pokédex'); print('cab:', pg.locator('.pag-cab h1').inner_text(), '| form visible:', pg.locator('form.nuevo').count())
    print('Nuevo Pokémon (oculto en hacks de ROM desde v0.47):', pg.locator('text=Nuevo Pokémon').count())
    pg.click('.tabs >> text=Pokédex'); pg.click('label.chk:has-text("Solo modificados")'); pg.wait_for_timeout(300)
    print('solo modificados:', pg.locator('.cuenta').inner_text(), '| marcado:', pg.locator('label.chk:has-text("Solo modificados") input').is_checked())
    pg.click('.tabs >> text=Datos'); pg.click('.seg-datos >> text=Movimientos'); print('Nuevo movimiento:', pg.locator('text=Nuevo movimiento').count())
    pg.click('.tabs >> text=Datos'); pg.click('.seg-datos >> text=Movimientos'); print('cats:', pg.locator('table .cat').nth(0).inner_text(), pg.locator('table .cat').count())
    print('ERR', errs); b.close()
