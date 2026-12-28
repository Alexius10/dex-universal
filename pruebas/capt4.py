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
        pg.click('.tesela:has(b:text-is("Pokémon"))'); pg.fill('input[type=search]','Pikachu'); pg.wait_for_timeout(300)
        pg.click('.lista button:has-text("Pikachu")'); pg.click('button:has-text("Editar")')
        pg.fill('.editor label:has-text("Velocidad") input','130'); pg.select_option('.editor label:has-text("Tipo 2") select', index=3); pg.wait_for_timeout(200)
        pg.locator('.editor').screenshot(path=f'/tmp/{pref}_{nombre}_esp.png')
        pg.click('.editor button.prim'); pg.wait_for_timeout(400)
        pg.click('button:has-text("Editar")'); pg.wait_for_timeout(200)
        pg.locator('.editor').screenshot(path=f'/tmp/{pref}_{nombre}_esp2.png')
        pg.click('.editor >> text=Cancelar')
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.teselas')
        pg.click('.tesela:has(b:text-is("Objetos y tiendas"))'); pg.click('button[role=tab]:has-text("Tiendas")'); pg.wait_for_timeout(200)
        pg.screenshot(path=f'/tmp/{pref}_{nombre}_tiendas.png')
        print(nombre, errs)
        ctx.close()
    b.close()
