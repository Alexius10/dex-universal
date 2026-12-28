# v1.76: SoulSilver en la app: combates fijos, errantes, préstamos e intercambios; Sustituir; exclusivos de HeartGold; generar y reabrir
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
    pg=nueva('/home/claude/roms/ds/ss.nds'); t=pg.locator('.tesela b').all_inner_texts(); ok('Combates fijos e intercambios' in t and 'Sustituir' in t,'secciones '+str(t))
    ir(pg,'Combates fijos'); s=txt(pg); print(s[:300]); ok(all(x in s for x in('Combates fijos','Eventos','Errantes','Pokémon prestados','Intercambios con personajes','También cambian el dibujo del mapa')),'grupos'); cabe(pg,'combates'); ok(pg.locator('input[aria-label^="Pokémon que piden en"]').count()==9,'nueve piden algo; Yasmina, no')
    def pon(et,v): i=pg.locator(f'input[aria-label^="{et}"]').first; i.fill(v); i.press('Tab'); pg.wait_for_timeout(1500)
    pon('Pokémon de Ruta 10','Bulbasaur'); pon('Pokémon de Recorre Johto tras verlo en la Torre Quemada (1)','Entei'); ok('ya hay otro errante' in txt(pg),'errante repetido, avisa'); pon('Pokémon de Recorre Johto tras verlo en la Torre Quemada (1)','Cleffa'); ok('ya hay otro errante' not in txt(pg),'errante distinto, bien')
    pon('Pokémon que dan en Yasmina','Gible'); pon('Pokémon que dan en Lt. Surge','Jirachi'); pon('Pokémon de Casa de Ciudad Orquídea','Garchomp'); s=txt(pg); ok('antes Steelix' in s and 'antes Pikachu por Pikachu' in s and 'antes Shuckle nv. 20' in s,'lo de antes'); pg.screenshot(path='/tmp/t140a.png',full_page=True); volver(pg)
    ir(pg,'Sustituir'); cabe(pg,'sustituir'); ok('nombre' in txt(pg).lower(),'sustituir'); volver(pg)
    ir(pg,'Pokémon salvajes'); pg.locator('summary:has-text("Pokémon de HeartGold")').click(); pg.wait_for_timeout(300); pg.click('button:has-text("Poner los de HeartGold")'); pg.wait_for_timeout(4000); s=txt(pg); ok('zonas cambiadas' in s and 'Sableye' in s,'exclusivos'); cabe(pg,'salvajes'); volver(pg)
    pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=120000); s=pg.locator('.verif').first.inner_text(); ok('cambios están' in s,s)
    with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
    d.value.save_as('/tmp/t140.nds'); pg=nueva('/tmp/t140.nds'); ir(pg,'Combates fijos'); v=lambda e:pg.locator(f'input[aria-label^="{e}"]').first.input_value(); ok(v('Pokémon de Ruta 10')=='Bulbasaur' and v('Pokémon que dan en Lt. Surge')=='Jirachi' and v('Pokémon de Casa de Ciudad Orquídea')=='Garchomp','al reabrir, igual')
    ok(not errs,str(errs)); b.close(); os.remove('/tmp/t140.nds')
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
