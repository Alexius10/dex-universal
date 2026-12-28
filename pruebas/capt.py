# Capturas de pantallas en móvil y PC, tema claro y oscuro
import sys
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
pref=sys.argv[1] if len(sys.argv)>1 else 'v'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for esquema in ('dark','light'):
        for nombre,vp in (('movil',{'width':390,'height':844}),('pc',{'width':1280,'height':800})):
            ctx=b.new_context(viewport=vp,color_scheme=esquema,device_scale_factor=1)
            pg=ctx.new_page(); pg.on('dialog', lambda d: d.accept())
            pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
            pg.screenshot(path=f'/tmp/{pref}_{esquema}_{nombre}_inicio.png')
            pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM)
            pg.wait_for_selector('.teselas', timeout=120000); pg.wait_for_timeout(600)
            pg.screenshot(path=f'/tmp/{pref}_{esquema}_{nombre}_hack.png')
            ctx.close()
    b.close()
