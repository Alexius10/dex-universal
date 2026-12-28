# v0.48: volver al original por sección, deshacer/rehacer, copias, exportar, duplicar y empezar de nuevo
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1280,'height':900}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=120000)
    cab=lambda: pg.locator('.cambios-n, .cifras button:first-child').inner_text()
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Entrenadores"))'); pg.fill('input[aria-label="Buscar entrenador"]','Pegaso'); pg.wait_for_timeout(300)
    for esp in ('Totodile','Togepi'):
        pg.locator('ul.ents li').first.locator('button:has-text("Equipo")').click(); pg.locator('input[aria-label="Pokémon 1"]').fill(esp); pg.click('text=Guardar equipo'); pg.wait_for_timeout(500)
    print('tras 2 cambios:', cab(), '| deshacer activo:', pg.locator('button[aria-label="Deshacer el último cambio"]').is_enabled())
    pg.click('button[aria-label="Deshacer el último cambio"]'); pg.wait_for_timeout(500)
    print('tras deshacer:', pg.locator('ul.ents li').first.inner_text().replace('\n',' ')[:70])
    pg.click('button[aria-label="Rehacer"]'); pg.wait_for_timeout(500)
    print('tras rehacer:', pg.locator('ul.ents li').first.inner_text().replace('\n',' ')[:70])
    pg.click('button.reset-sec'); print('confirma:', pg.locator('button.reset-sec').inner_text()); pg.wait_for_timeout(900)
    print('tras volver sección:', cab(), '|', pg.locator('ul.ents li').first.inner_text().replace('\n',' ')[:60])
    pg.click('button[aria-label="Deshacer el último cambio"]'); pg.wait_for_timeout(500); print('deshacer el reset:', cab())
    pg.click('.cambios-n, .cifras button:first-child'); pg.wait_for_timeout(600)
    print('copias:', pg.locator('section.copias li').all_inner_texts()[:3])
    with pg.expect_download() as dl: pg.click('text=Exportar el hack (.json)')
    print('exportado:', dl.value.suggested_filename)
    pg.click('text=Empezar de nuevo'); pg.wait_for_timeout(900); pg.wait_for_timeout(700)
    print('tras empezar de nuevo:', cab(), '|', pg.locator('.ok-msg').inner_text())
    pg.wait_for_timeout(500); c0=pg.locator('section.copias li').first
    print('copia más reciente:', c0.inner_text().replace('\n',' '))
    c0.locator('button').click(); c0.locator('button').click(); pg.wait_for_timeout(800)
    print('tras restaurar copia:', cab())
    pg.fill('input[aria-label="Nombre del nuevo hack"]','Cristal Nuzlocke'); pg.click('form.dup button'); pg.wait_for_timeout(1500)
    print('duplicado:', pg.locator('.hack-cab, .ini-cab').first.inner_text().replace('\n',' '))
    print('ERR', errs); b.close()
