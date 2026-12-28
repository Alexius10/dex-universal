# v1.69: Torre Batalla de Diamante/Perla en la app, Hack rápido con su código y anchura
from playwright.sync_api import sync_playwright
mal=0
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    def nueva(rom,w=320):
        pg=b.new_context(viewport={'width':w,'height':1400},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); pg.wait_for_selector('.b-op',timeout=90000); return pg
    def ir(pg,sec): pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent===t).click()",sec); pg.wait_for_timeout(900)
    volver=lambda pg:(pg.click('button.volver:has-text("Secciones")'),pg.wait_for_timeout(700))
    pg=nueva('/home/claude/roms/dp/perla.nds'); pg.locator('.b-op').last.click(); pg.wait_for_timeout(900)
    if pg.locator('.tesela').count()==0: volver(pg)
    ir(pg,'Torre Batalla'); t=pg.inner_text('section.hack'); ok('950 Pokémon' in t and 'Fábrica' not in t and 'Sala' not in t,t[:200].replace('\n',' ')); ok(pg.locator('.filtros option').all_inner_texts()==['Rivales y acompañantes','Jericor, As de la Torre Batalla'],'grupos')
    pg.locator('.fila-btn').first.click(); i=pg.locator('.esp input').first; i.fill('Mew'); i.press('Tab'); pg.wait_for_timeout(1500); ok(pg.locator('.cambiado').count()==1,'se guarda el cambio'); ok(pg.evaluate('document.documentElement.scrollWidth')<=320,'cabe a 320')
    pg.locator('.filtros select').select_option('0'); pg.wait_for_timeout(600); ok(pg.locator('.fila-btn').count()==6,'los 6 de Jericor'); pg.screenshot(path='/tmp/t130a.png'); volver(pg)
    ir(pg,'Aleatorio'); t=pg.inner_text('section.hack'); ok('Jericor' in t and 'Fábrica' not in t,'texto del Aleatorio'); volver(pg)
    ir(pg,'Hack rápido'); t=pg.inner_text('section.hack'); ok('Flauta Azur' in t and 'Rotom' not in t,'objetos de evento sin la Ll. Secreta'); pg.screenshot(path='/tmp/t130b.png',full_page=True); pg.locator('button:has-text("Aplicar todo")').click(); pg.wait_for_selector('.hecho',timeout=60000); t=pg.inner_text('section.hack'); ok('FR1-L-' in t or any('FR1-L-' in (x.input_value() if x.evaluate('e=>e.tagName')=='INPUT' else '') for x in pg.locator('section.hack input').all()),'código de Perla'); print(pg.locator('.hecho').inner_text()[:500].replace('\n',' '))
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(mal)
