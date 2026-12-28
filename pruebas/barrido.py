from playwright.sync_api import sync_playwright
import sys
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
W=int(sys.argv[1]); tema=sys.argv[2]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':W,'height':900}, color_scheme=tema); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=120000)
    def ir(t, f):
        pg.locator('.tesela:has(b:text-is("%s"))' % t).click(); pg.wait_for_timeout(500)
        if f: f()
        pg.screenshot(path=f'/tmp/b_{W}_{tema}_{t[:6].replace(" ","")}.png', full_page=True)
        pg.locator('button.volver:has-text("Secciones")').click(); pg.wait_for_timeout(300)
    ir('Mejoras del juego', lambda: (pg.check('label.op:has-text("Límite de nivel") input'), pg.wait_for_timeout(400), pg.click('.modos button:has-text("Personalizado")'), pg.wait_for_timeout(400)))
    ir('Regulación actual', lambda: (pg.click('text=Comparar con la regulación actual'), pg.wait_for_selector('.campos', timeout=60000), pg.locator('text=Ver qué cambia').first.click()))
    ir('Dificultad', lambda: pg.click('.perfiles button:has-text("Difícil")'))
    ir('Aleatorio', lambda: pg.check('.opc label:has-text("Movimientos que aprenden") input'))
    ir('Hack rápido', None)
    print('ERR', errs); b.close()
