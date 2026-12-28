import sys
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
pref=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for esquema,nombre,vp in (('dark','movil',{'width':390,'height':844}),('light','pc',{'width':1280,'height':800})):
        ctx=b.new_context(viewport=vp,color_scheme=esquema)
        pg=ctx.new_page(); pg.on('dialog', lambda d: d.accept()); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
        pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM)
        pg.wait_for_selector('.teselas', timeout=120000); pg.wait_for_timeout(500)
        pg.screenshot(path=f'/tmp/{pref}_{nombre}_inicio.png', full_page=True)
        for k in ('Entrenadores','Pokémon salvajes','Objetos y tiendas','Iniciales y regalos','Aleatorio','Dificultad','Nuzlocke','Evoluciones'):
            pg.click(f'.tesela:has(b:text-is("{k}"))'); pg.wait_for_timeout(300)
            pg.screenshot(path=f'/tmp/{pref}_{nombre}_{k[:5]}.png')
            pg.click('button.volver:has-text("Secciones")')
        pg.click('.gen-btn'); pg.wait_for_timeout(300); pg.screenshot(path=f'/tmp/{pref}_{nombre}_gen.png')
        print(nombre, errs)
        ctx.close()
    b.close()
