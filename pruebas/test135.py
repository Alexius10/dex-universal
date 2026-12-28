# v1.74: HeartGold en la app: secciones, zonas especiales, jefes, aleatorio, dificultad, generar y reabrir
import os
from playwright.sync_api import sync_playwright
mal=0; URL=os.environ.get('URL','http://localhost:4173')
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    def nueva(rom,w=390):
        pg=b.new_context(viewport={'width':w,'height':1400},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(URL+'/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); pg.wait_for_selector('.b-op, .gen-inicio',timeout=90000); pg.wait_for_timeout(800); d=pg.locator('.b-op:has-text("Crear con detalle")'); d.count() and d.first.click(); pg.wait_for_selector('.gen-inicio'); pg.wait_for_timeout(500); return pg
    def ir(pg,sec): pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent===t).click()",sec); pg.wait_for_timeout(900)
    volver=lambda pg:(pg.click('button.volver:has-text("Secciones")'),pg.wait_for_timeout(700))
    HG='/home/claude/roms/ds/hgss.nds'
    pg=nueva(HG,360); t=pg.locator('.tesela b').all_inner_texts(); print(t); ok({'Aleatorio','Dificultad','Resumen de jefes'}<=set(t),'secciones'); pg.screenshot(path='/tmp/t135a.png')
    ir(pg,'Resumen de jefes'); t=pg.locator('section.hack').inner_text(); ok('Pozo Slowpoke' in t and 'Protón' in t and 'Cataratas Tohjo' in t,'jefes'); pg.screenshot(path='/tmp/t135b.png'); volver(pg)
    ir(pg,'Pokémon salvajes'); print(pg.locator('section.hack').inner_text()[:500]); pg.screenshot(path='/tmp/t135c.png')
    for n in ['Zona Safari: Prado','Parque Nacional: Concurso','Golpe Cabeza: Ruta 29','Ruta 34']:
        pg.locator('.hack input[type=search], .hack input.buscar, .hack input[type=text]').first.fill(n); pg.wait_for_timeout(700); pg.locator('.hack li button').first.click(); pg.wait_for_timeout(900); s=pg.locator('section.hack').inner_text(); print('##',n,s[:60].replace('\n',' '),len(s)); pg.screenshot(path='/tmp/t135_'+n[:6].replace(' ','')+n[-3:].strip()+'.png',full_page=True)
        ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),n+' cabe'); f=pg.locator('.form select, li select').first; print('  ',f.locator('option').all_inner_texts()[:40])
        pg.click('button:has-text("Cerrar")'); pg.wait_for_timeout(400)
    volver(pg); ir(pg,'Entrenadores'); s=pg.locator('section.hack').inner_text(); ok('712 individuales' in s and 'Rival Plata' in s and 'Cazabichos Tomy' in s,'entrenadores'); pg.screenshot(path='/tmp/t135d.png'); volver(pg)
    ir(pg,'Aleatorio'); s=pg.locator('section.hack').inner_text(); print(s[:1500]); pg.evaluate("()=>document.querySelectorAll('.opc input[type=checkbox]').forEach(x=>{if(x.checked)x.click()})"); pg.locator('.opc label:has-text("Pokémon salvajes")').first.click(); pg.locator('.opc label:has-text("Entrenadores")').first.click(); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/t135e.png',full_page=True)
    pg.locator('.azar button.prim').click(); pg.wait_for_selector('text=Hecho con la semilla',timeout=60000); volver(pg)
    ir(pg,'Dificultad'); pg.screenshot(path='/tmp/t135f.png',full_page=True); s=pg.locator('section.hack').inner_text(); ok('Kanto y Rojo' in s and 'Eusine' in s,'dificultad con sus tramos'); volver(pg)
    pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=120000); t=pg.locator('.verif').first.inner_text(); ok('cambios están' in t,t)
    with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
    d.value.save_as('/tmp/t135.nds'); pg=nueva('/tmp/t135.nds'); ir(pg,'Pokémon salvajes'); s=pg.locator('section.hack').inner_text(); ok('208 zonas' in s and 'Pidgey · Sentret · Rattata' not in s,'al reabrir, con los cambios'); pg.screenshot(path='/tmp/t135g.png')
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
