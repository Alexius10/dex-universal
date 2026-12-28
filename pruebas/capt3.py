import sys
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
pref=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for esquema,nombre,vp in (('dark','movil',{'width':390,'height':844}),('light','pc',{'width':1280,'height':900})):
        ctx=b.new_context(viewport=vp,color_scheme=esquema)
        pg=ctx.new_page(); pg.on('dialog', lambda d: d.accept()); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
        pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM)
        pg.wait_for_selector('.teselas', timeout=120000)
        pg.click('.tesela:has(b:text-is("Entrenadores"))'); pg.fill('input[aria-label="Buscar entrenador"]','Pegaso'); pg.wait_for_timeout(300)
        pg.locator('ul.ents li').first.locator('button:has-text("Equipo")').click(); pg.wait_for_timeout(300)
        pg.locator('input[aria-label="Pokémon 1"]').fill('Char'); pg.wait_for_timeout(400)
        pg.screenshot(path=f'/tmp/{pref}_{nombre}_lista.png')
        pg.keyboard.press('Enter'); pg.click('button[aria-label="Subir Nivel del Pokémon 1"]'); pg.wait_for_timeout(300)
        pg.locator('.eq').screenshot(path=f'/tmp/{pref}_{nombre}_eq.png')
        pg.click('button:has-text("Deshacer")'); pg.wait_for_timeout(200)
        print(nombre,'tras deshacer', pg.locator('input[aria-label="Pokémon 1"]').input_value(), pg.locator('input[aria-label="Nivel del Pokémon 1"]').input_value())
        pg.click('button:has-text("Cancelar")')
        pg.click('button.volver:has-text("Secciones")'); pg.click('.tesela:has(b:text-is("Pokémon salvajes"))')
        pg.locator('ul.ents li').first.locator('button:has-text("Editar")').click(); pg.wait_for_timeout(400)
        pg.locator('input[aria-label="Pokémon de la ranura 1"]').fill('Totodile'); pg.wait_for_timeout(200)
        pg.locator('.zona').screenshot(path=f'/tmp/{pref}_{nombre}_zona.png')
        print(nombre, errs)
        ctx.close()
    b.close()
