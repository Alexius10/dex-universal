# v1.75: HeartGold en la app: iniciales y regalos (rival, repetidos), MT y tutores (PB, el fijo), objetos y tiendas; generar y reabrir
import os
from playwright.sync_api import sync_playwright
mal=0; URL=os.environ.get('URL','http://localhost:4173')
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    def nueva(rom,w=360):
        pg=b.new_context(viewport={'width':w,'height':1400},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(URL+'/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); pg.wait_for_selector('.b-op, .gen-inicio',timeout=90000); pg.wait_for_timeout(800); d=pg.locator('.b-op:has-text("Crear con detalle")'); d.count() and d.first.click(); pg.wait_for_selector('.gen-inicio'); pg.wait_for_timeout(500); return pg
    def ir(pg,sec): pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent.startsWith(t)).click()",sec); pg.wait_for_timeout(900)
    volver=lambda pg:(pg.click('button.volver:has-text("Secciones")'),pg.wait_for_timeout(700)); txt=lambda pg:pg.locator('section.hack').inner_text(); cabe=lambda pg,n:ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),n+' cabe a 360 px')
    pg=nueva('/home/claude/roms/ds/hgss.nds'); t=pg.locator('.tesela b').all_inner_texts(); print(t); ok('Iniciales y regalos' in t and 'MT y tutores' in t,'secciones')
    ir(pg,'Iniciales y regalos'); s=txt(pg); ok('Casino de Ciudad Azulona' in s and 'Paranormal' in pg.content(),'regalos'); cabe(pg,'regalos')
    def pon(et,v): i=pg.locator(f'input[aria-label^="{et}"]').first; i.fill(v); i.press('Tab'); pg.wait_for_timeout(1500)
    pon('Pokémon de Inicial: Chikorita','Riolu'); s=txt(pg); ok('También se han cambiado' in s and 'rival' in s,'el rival cambia con el inicial')
    pon('Pokémon de Abra del Casino','Dratini'); ok('no puede haber dos iguales' in txt(pg),'premio repetido, avisa'); pon('Pokémon de Abra del Casino','Beldum'); ok('no puede haber dos iguales' not in txt(pg),'premio distinto, bien')
    pg.screenshot(path='/tmp/t137a.png',full_page=True); volver(pg)
    ir(pg,'MT y tutores'); s=txt(pg); ok('Tutor del Acceso al Frente (arriba a la izquierda)' in s and 'PB' in s,'tutores'); cabe(pg,'tutores'); ok(pg.locator('input[aria-label="Movimiento de Tutor 52"]').get_attribute('readonly') is not None,'el de Golpe Cabeza no se cambia')
    pon('Movimiento de MT01','Envite Ígneo'); pon('Movimiento de Tutor 1"' if False else 'Movimiento de Tutor 1','Fuegosagrado'); i=pg.locator('[aria-label^="Precio de Tutor 1 "] input').first; i.fill('5'); i.press('Tab'); pg.wait_for_timeout(1500); s=txt(pg); ok('antes Buceo' in s and 'precio cambiado' in s and 'Pokémon pueden aprenderlo' in s,'MT, tutor y precio'); pg.screenshot(path='/tmp/t137b.png',full_page=True); volver(pg)
    n=[x for x in t if 'bjetos' in x and 'tiendas' in x.lower()]; ir(pg,n[0]); s=txt(pg); print(s[:200]); ok('485 objetos' in s and '36 tiendas' in s,'objetos y tiendas'); cabe(pg,'objetos'); pg.screenshot(path='/tmp/t137c.png'); volver(pg)
    pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=120000); s=pg.locator('.verif').first.inner_text(); ok('cambios están' in s,s)
    with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
    d.value.save_as('/tmp/t137.nds'); pg=nueva('/tmp/t137.nds'); ir(pg,'Iniciales y regalos'); ok(pg.locator('input[aria-label="Pokémon de Inicial: Chikorita"]').input_value()=='Riolu','al reabrir, Riolu'); volver(pg); ir(pg,'MT y tutores'); ok(pg.locator('[aria-label^="Precio de Tutor 1 "] input').first.input_value()=='5','y el tutor cuesta 5')
    ok(not errs,str(errs)); b.close(); os.remove('/tmp/t137.nds')
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
