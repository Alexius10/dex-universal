# v1.96: Negro 2 y Blanco 2 en la app: secciones, entrenadores (jefes, Reto, tipos), salvajes con Claros y masivas, al azar, dificultad, generar y reabrir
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
    for v in ('negro2','blanco2'):
        pg=nueva(f'/home/claude/roms/ds/nb/{v}.nds'); t=pg.locator('.tesela b').all_inner_texts(); ok(all(x in t for x in ('Dificultad','Aleatorio','Entrenadores','Pokémon salvajes','Resumen de jefes')),v+': '+', '.join(t)); cabe(pg,'secciones')
        ir(pg,'Resumen de jefes'); s=txt(pg); ok('Cheren' in s and 'modo Reto' in s and 'Iris' in s and 'Matís' in s,'jefes'); L=[l for l in s.split('\n') if l.strip()]; print(' | '.join(L[4:40])); cabe(pg,'jefes'); pg.screenshot(path=f'/tmp/b2ui_{v}_3.png',full_page=True); volver(pg)
        ir(pg,'Entrenadores'); ok('754 individuales · 31 dobles · 15 triples · 13 rotatorios' in txt(pg),'cuenta'); print('botones:',[x for x in pg.locator('section.hack button').all_inner_texts() if 'ndividual' in x][:6]); volver(pg)
        ir(pg,'Pokémon salvajes'); ok('155 zonas' in txt(pg),'zonas'); pg.locator('input[type=search], input[aria-label*="Buscar"]').first.fill('Claro Oculto: Ruta 3'); pg.wait_for_timeout(900); pg.locator('button:has-text("Editar")').first.click(); pg.wait_for_timeout(900); s=txt(pg); ok('Muy raro (1 %)' in s and 'habilidad oculta' in s,'Claro con sus tres grupos y la nota'); cabe(pg,'claro'); pg.screenshot(path=f'/tmp/b2ui_{v}_4.png',full_page=True)
        i=pg.locator('input[list], input[role=combobox], .ranura input[type=text]').first; i.fill('Gengar'); i.press('Tab'); pg.wait_for_timeout(900); volver(pg)
        ir(pg,'Cambios'); s=txt(pg); ok('Gengar' in s and 'Claro Oculto' in s,'en Cambios'); volver(pg)
        ir(pg,'Dificultad'); print(txt(pg)[:500]); cabe(pg,'dificultad'); pg.screenshot(path=f'/tmp/b2ui_{v}_5.png',full_page=True); volver(pg)
        ir(pg,'Aleatorio'); print(txt(pg)[:900]); cabe(pg,'aleatorio'); pg.screenshot(path=f'/tmp/b2ui_{v}_6.png',full_page=True); volver(pg)
        pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=180000); s=pg.locator('.verif').first.inner_text(); ok(('cambios están' in s or 'el cambio está' in s),s[:200])
        with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
        d.value.save_as('/tmp/b2ui.nds'); pg.context.close(); pg=nueva('/tmp/b2ui.nds'); ir(pg,'Pokémon salvajes'); pg.locator('input[type=search], input[aria-label*="Buscar"]').first.fill('Claro Oculto: Ruta 3'); pg.wait_for_timeout(900); ok('Gengar' in txt(pg),'al reabrir sigue'); pg.context.close()
    ok(not errs,str(errs)); b.close(); os.remove('/tmp/b2ui.nds')
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
