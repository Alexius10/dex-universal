# v0.41: Volver al original en entrenadores y zonas; flechas y Enter en el selector de Pokémon
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept()); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM)
    pg.wait_for_selector('.teselas', timeout=120000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Entrenadores"))'); pg.fill('input[aria-label="Buscar entrenador"]','Pegaso'); pg.wait_for_timeout(300)
    li=pg.locator('ul.ents li').first
    li.locator('button:has-text("Equipo")').click()
    pg.locator('input[aria-label="Pokémon 1"]').fill('cyn'); pg.keyboard.press('ArrowDown'); pg.keyboard.press('ArrowUp'); pg.keyboard.press('Enter')
    print('elegido', pg.locator('input[aria-label="Pokémon 1"]').input_value())
    pg.click('button[aria-label="Subir Nivel del Pokémon 1"]'); pg.click('text=Guardar equipo'); pg.wait_for_timeout(600)
    print('tras guardar:', li.inner_text().replace('\n',' | '), '| cab:', pg.locator('.hack-cab, .ini-cab').first.inner_text().replace('\n',' '))
    li.locator('button:has-text("Equipo")').click(); pg.click('button:has-text("Volver al original")'); pg.wait_for_timeout(600)
    print('tras original:', li.inner_text().replace('\n',' | '), '| cab:', pg.locator('.hack-cab, .ini-cab').first.inner_text().replace('\n',' '))
    pg.click('button.volver'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Pokémon salvajes"))')
    z=pg.locator('ul.ents li').first; z.locator('button:has-text("Editar")').click()
    pg.locator('input[aria-label="Pokémon de la ranura 1"]').fill('Totodile'); pg.click('text=Guardar zona'); pg.wait_for_timeout(600)
    print('zona:', z.inner_text().replace('\n',' | ')[:90])
    z.locator('button:has-text("Editar")').click(); pg.click('button:has-text("Volver al original")'); pg.wait_for_timeout(600)
    print('zona orig:', z.inner_text().replace('\n',' | ')[:90], '| cab:', pg.locator('.hack-cab, .ini-cab').first.inner_text().replace('\n',' '))
    print('ERR', errs); b.close()
