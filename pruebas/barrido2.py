# Barrido visual de todas las teselas (Cristal) en un ancho y tema
from playwright.sync_api import sync_playwright
import sys
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
W=int(sys.argv[1]); tema=sys.argv[2]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':W,'height':900}, color_scheme=tema); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=180000)
    pg.screenshot(path=f'/tmp/c_{W}_{tema}_00inicio.png', full_page=True)
    nombres=[x.split('\n')[0] for x in pg.locator('.tesela b').all_inner_texts()]
    print(nombres, flush=True)
    for k,t in enumerate(nombres):
        try:
            pg.locator('.tesela:has(b:text-is("%s"))' % t).first.click(timeout=8000); pg.wait_for_timeout(700)
            pg.screenshot(path=f'/tmp/c_{W}_{tema}_{k+1:02d}.png')
            ov = pg.evaluate("() => [...document.querySelectorAll('.hack *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 2 && getComputedStyle(e).position !== 'fixed'; }).slice(0,3).map(e => e.tagName + '.' + e.className.toString().slice(0,40))")
            if ov: print('DESBORDA', t, ov)
            if pg.locator("button.volver:has-text(\"Secciones\")").count(): pg.locator("button.volver:has-text(\"Secciones\")").click(timeout=8000)
            else:
                pg.evaluate("() => { location.hash = '#hack' }"); pg.wait_for_timeout(500)
                if pg.locator("button.volver:has-text(\"Secciones\")").count(): pg.locator("button.volver:has-text(\"Secciones\")").click(timeout=8000)
            pg.wait_for_selector('.teselas', timeout=8000); pg.wait_for_timeout(200)
        except Exception as e: print('FALLO', t, str(e)[:150])
    print('ERR', errs); b.close()
