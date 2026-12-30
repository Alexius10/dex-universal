# v1.95: Bosque Blanco (zona y objetos) y lo que se vende en Ciudad Negra, en la app
import os
from playwright.sync_api import sync_playwright
mal=0; URL=os.environ.get('URL','http://localhost:4173')
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    for rom in ('blanco','negro'):
        pg=b.new_context(viewport={'width':360,'height':1500},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(URL+'/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',f'/home/claude/roms/ds/nb/{rom}.nds'); pg.wait_for_selector('.b-op',timeout=90000)
        txt=lambda:pg.locator('section.hack').inner_text(); ir=lambda t:(pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent.startsWith(t)).click()",t),pg.wait_for_timeout(700)); volver=lambda:(pg.click('button.volver:has-text("Secciones")'),pg.wait_for_timeout(700))
        pg.locator('.b-op').last.click(); pg.wait_for_timeout(500)
        if rom=='blanco':
            ir('Pokémon salvajes'); q=pg.locator('input[type=search]').first; q.fill('Bosque Blanco'); pg.wait_for_timeout(500); pg.locator('li:has(b:text-is("Bosque Blanco")) button.mini').first.click(); pg.wait_for_timeout(500)
            E=pg.locator('form.zona'); s=E.inner_text(); ok('Con Pietro' in s and 'como mucho diez' in s and E.locator('.ranura').count()==30,'editor con las 30 personas'); ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),'cabe a 360 px'); pg.screenshot(path='/tmp/vec_blanco.png')
            i=E.locator('.ranura input').first; i.fill('Mew'); i.press('Enter'); pg.wait_for_timeout(300); E.locator('button:has-text("Listo")').click(); pg.wait_for_timeout(400); volver()
        ir('Objetos y tiendas'); q=pg.locator('input[type=search]').first; q.fill('Pietro'); pg.wait_for_timeout(400); s=txt(); ok(('Bosque Blanco, si vive Pietro' if rom=='blanco' else 'Ciudad Negra: a la venta si vive Pietro') in s,'objeto de Pietro'); ok(pg.locator('.precio').count()==(rom=='negro'),'precio solo en Negro')
        if rom=='negro':
            P=pg.locator('.precio input'); P.fill('0'); P.press('Tab'); pg.wait_for_timeout(300); ok('el precio va de 1 a 65 535' in txt() and P.input_value()=='10000','precio no válido'); P.fill('500'); P.press('Tab'); pg.wait_for_timeout(400); ok('antes 10000' in txt(),'precio cambiado'); pg.screenshot(path='/tmp/vec_negro.png')
        volver(); ir('Cambios'); pg.wait_for_timeout(400); [d.click() for d in pg.locator('section.hack summary').all()]; s=txt(); print(s[:500].replace('\n',' / ')); volver()
        pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=240000); s=pg.locator('.verif').first.inner_text(); ok('cambio' in s and 'está' in s,s)
        pg.context.close()
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
