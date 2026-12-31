# v1.97: Negro 2 y Blanco 2 en la app: iniciales y regalos, MT y tutores, objetos, azar y Nuzlocke
import os,re
from playwright.sync_api import sync_playwright
mal=0; URL=os.environ.get('URL','http://localhost:4173')
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    def nueva(rom,w=360):
        pg=b.new_context(viewport={'width':w,'height':1400},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(URL+'/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); pg.wait_for_selector('.b-op, .gen-inicio',timeout=120000); pg.wait_for_timeout(800); d=pg.locator('.b-op:has-text("Crear con detalle")'); d.count() and d.first.click(); pg.wait_for_selector('.gen-inicio'); pg.wait_for_timeout(500); return pg
    def ir(pg,sec): pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent.startsWith(t)).click()",sec); pg.wait_for_timeout(1000)
    volver=lambda pg:(pg.click('button.volver:has-text("Secciones")'),pg.wait_for_timeout(700)); txt=lambda pg:pg.locator('section.hack').inner_text(); cabe=lambda pg,n:ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),n+' cabe a 360 px')
    for v,var,otro in (('negro2','Gible','Dratini'),('blanco2','Dratini','Gible')):
        pg=nueva(f'/home/claude/roms/ds/nb/{v}.nds'); t=pg.locator('.tesela b').all_inner_texts(); ok(all(x in t for x in ('Iniciales y regalos','Objetos y tiendas','MT y tutores','Nuzlocke')),v+': '+', '.join(t))
        ir(pg,'Iniciales y regalos'); s=txt(pg); ok(var+' variocolor' in s and otro+' variocolor' not in s and pg.locator('ul.reg li').count()==18 and 'nieto de Mirto' in s,'18 regalos, con '+var); cabe(pg,'regalos'); pg.screenshot(path=f'/tmp/b2u2_{v}_1.png',full_page=True)
        i=pg.locator('ul.reg li').first.locator('input').first; i.fill('Bulbasaur'); i.press('Tab'); pg.wait_for_timeout(1500); s=txt(pg); print([l for l in s.split('\n') if 'equipos' in l]); ok(re.search(r'cambiado \d+ equipos del rival',s),'el rival cambia con él'); volver(pg)
        ir(pg,'MT y tutores'); s=txt(pg); ok(all(x in s for x in ('Tutor de Ciudad Fayenza','Tutor de Pueblo Chamota','Tutor de Ciudad Marga','Tutor de Ciudad Esmalte')),'cuatro tutores'); ok(pg.locator('.partes').count()==60 and pg.locator('.partes input').count()==60,'un precio por movimiento'); cabe(pg,'tutores'); pg.screenshot(path=f'/tmp/b2u2_{v}_2.png',full_page=True)
        p0=pg.locator('.partes input').first; p0.fill('5'); p0.press('Tab'); m=pg.locator('input[aria-label="Movimiento de MT26"]'); m.fill('Surf'); m.press('Tab'); pg.wait_for_timeout(1200); ok('ya lo enseña' in txt(pg),'Surf ya es una MO'); m.fill('Placaje'); m.press('Tab'); pg.wait_for_timeout(1200); volver(pg)
        ir(pg,'Objetos y tiendas'); s=txt(pg); ok('596' in s or 'Objetos del suelo' in s,'objetos'); cabe(pg,'objetos'); pg.screenshot(path=f'/tmp/b2u2_{v}_3.png'); volver(pg)
        ir(pg,'Aleatorio'); s=txt(pg); ok('Qué enseña cada MT' in s and 'Qué enseña cada tutor' in s and 'niciales' in s,'más opciones al azar'); volver(pg); ir(pg,'Nuzlocke'); cabe(pg,'nuzlocke'); volver(pg)
        ir(pg,'Cambios'); s=txt(pg); ok('Bulbasaur' in s and 'Placaje' in s and '5 rojas' in s,'en Cambios'); volver(pg)
        pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=180000); s=pg.locator('.verif').first.inner_text(); ok(('cambios están' in s or 'el cambio está' in s),s[:200]); pg.context.close()
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
