# v0.47: Sustituir (nombre de Pokémon y de movimiento a la ROM), sin «Nuevo» en hacks de ROM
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
    pg.click('.tabs >> text=Pokédex'); print('nuevo visible:', pg.locator('text=Nuevo Pokémon').count())
    pg.click('.tabs >> text=Hack'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Sustituir"))')
    print('candidatos:', pg.locator('details.caja summary').inner_text())
    pg.click('details.caja summary'); pg.locator('.cand').first.click(); pg.wait_for_timeout(300)
    print('elegido:', pg.locator('.elegido').inner_text().replace('\n',' | ')[:160])
    pg.locator('input[aria-label="Pokémon que se sustituye"]').fill('Pidgey'); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    print('pidgey:', pg.locator('.elegido small').inner_text()[:140])
    pg.screenshot(path='/tmp/v47_sustituir.png', full_page=True)
    pg.click('text=Editar su ficha'); pg.wait_for_timeout(500)
    print('ficha:', pg.locator('.ficha header').inner_text().replace('\n',' ')[:50])
    pg.click('button:has-text("Editar")'); pg.fill('.editor label:has-text("Nombre") input','Ñandúper'); pg.click('.editor button.prim'); pg.wait_for_timeout(500)
    # movimiento
    pg.click('.tabs >> text=Hack'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Sustituir"))'); pg.click('button[role=tab]:has-text("Movimiento")')
    pg.fill('input[aria-label="Movimiento que se sustituye"]','Destructor'); pg.wait_for_timeout(300)
    print('mov:', pg.locator('.elegido small').last.inner_text()[:140])
    pg.click('text=Editar su ficha'); pg.wait_for_timeout(500); pg.click('button:has-text("Editar")')
    pg.fill('.editor label:has-text("Nombre") input','Golpe Fake'); pg.click('.editor button.prim'); pg.wait_for_timeout(500)
    # un nombre imposible
    pg.click('.tabs >> text=Datos'); pg.click('.seg-datos >> text=Movimientos'); pg.fill('input[placeholder="Buscar movimiento"]','Arañazo'); pg.wait_for_timeout(300); pg.click('main >> text=Arañazo'); pg.wait_for_timeout(400)
    pg.click('button:has-text("Editar")'); pg.fill('.editor label:has-text("Nombre") input','Garra superlarguísima'); pg.click('.editor button.prim'); pg.wait_for_timeout(500)
    pg.click('.tabs >> text=Hack'); pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=120000)
    print('no aplicado:', pg.locator('.aviso-bloque').inner_text().replace('\n',' | ') if pg.locator('.aviso-bloque').count() else '-')
    pg.click('summary:has-text("Qué se ha escrito")'); print([t for t in pg.locator('.resultado details li').all_inner_texts() if 'nombre' in t.lower()])
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v47.gbc')
    print('ERR', errs); ctx.close()
    # releer
    ctx=b.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    cargar(pg, '/tmp/v47.gbc')
    pg.click('.tabs >> text=Pokédex'); pg.fill('input[type=search]','Ñand'); pg.wait_for_timeout(400); print('releída esp:', pg.locator('.lista button').first.inner_text().replace('\n',' '))
    pg.click('.tabs >> text=Datos'); pg.click('.seg-datos >> text=Movimientos'); pg.fill('input[placeholder="Buscar movimiento"]','Golpe Fake'); pg.wait_for_timeout(400); print('releído mov:', pg.locator('main tbody tr').first.inner_text().replace('\n',' ')[:60])
    print('ERR2', errs); b.close()
