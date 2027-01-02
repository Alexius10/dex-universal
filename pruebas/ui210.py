# v2.10: partidas de Rubí, Zafiro y Esmeralda en la app. uso: ui210.py partida.sav salida.sav [rom.gba]
import sys,os,re
from playwright.sync_api import sync_playwright
SAV,SAL=sys.argv[1:3]; ROM=sys.argv[3] if len(sys.argv)>3 else None; mal=0; T=os.environ.get('FOTOS','/tmp')
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]; pg=b.new_context(viewport={'width':360,'height':1300},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
    C='label:has-text("Cargar partida") input'; cabe=lambda t:ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),t+' cabe')
    def abre(f): pg.goto('about:blank'); pg.goto('http://localhost:4173/#partida'); pg.wait_for_selector(C,state='attached'); pg.set_input_files(C,f); pg.wait_for_selector('.tarjeta-ent'); pg.wait_for_timeout(600)
    pg.goto('http://localhost:4173/#partida'); pg.wait_for_selector(C,state='attached')
    if ROM:
        pg.set_input_files('.archivo >> nth=0 >> input[type=file]',ROM); pg.wait_for_timeout(800); pg.click('button:has-text("Leer datos")'); pg.wait_for_selector('.msg',timeout=120000); pg.wait_for_timeout(500)
    pg.set_input_files(C,SAV); pg.wait_for_selector('.tarjeta-ent'); pg.wait_for_timeout(700); t=pg.locator('.tarjeta-ent').inner_text(); ok(re.search('Rubí y Zafiro|Esmeralda',t),t.replace('\n',' | '))
    if ROM: ok(not pg.locator('.archivos .aviso:has-text("se ha cambiado")').count(),'con la ROM, no cambia de juego')
    eq=pg.locator('h2:has-text("Equipo") ~ * button'); tx=pg.locator('body').inner_text(); ok(all(x in tx for x in('TORCHIC','PIKACHU','Wurmple','MASQUERAIN','Huevo')),'equipo'); cabe('partida'); pg.screenshot(path=T+'/r1.png',full_page=True)
    eq.nth(1).click(); pg.wait_for_selector('article.ficha'); f=pg.locator('article.ficha').inner_text(); ok('Electricidad Estática' in f or 'Elec. Estática' in f or 'Elec. Está' in f,'habilidad de Pikachu'); ok('coinciden con las de la partida' in f,'estadísticas como las del juego'); ok('Baya Zreza' in f,'objeto')
    pg.click('button:has-text("Editar")'); pg.wait_for_selector('.editor'); pg.click('summary:has-text("Más datos")'); hs=pg.locator('label:has-text("Habilidad") optgroup').count(); ok(hs==1,'solo las suyas'); ok(pg.locator('label:has-text("Poké Ball") select option').count()==12,'12 Balls')
    pg.fill('label:has-text("Especie") input','Masquerain'); pg.fill('label:has-text("Nivel") input','44'); pg.locator('label:has-text("Mote") input').fill('Ñoño'); pg.select_option('label:has-text("Naturaleza") select',label=re.sub('','',[o for o in pg.locator('label:has-text("Naturaleza") option').all_inner_texts() if o.startswith('Miedosa')][0])); pg.locator('label:has-text("Variocolor") input').check(); pg.locator('text=Solo aprendibles').click(); cabe('editor'); pg.click('.editor button.prim'); pg.wait_for_timeout(500)
    f=pg.locator('article.ficha').inner_text(); ok('ÑOÑO' in f.upper() and 'Masquerain' in f and 'Miedosa' in f and '★' in f and '44' in f and 'coinciden con las de la partida' in f,'editado'); pg.screenshot(path=T+'/r2.png',full_page=True); pg.click('button:has-text("Volver")'); pg.wait_for_timeout(300)
    pg.click('button:has-text("Crear Pokémon")'); pg.fill('.editor label:has-text("Especie") input','Rayquaza'); pg.fill('.editor label:has-text("Nivel") input','70'); pg.select_option('.editor label:has-text("Destino") select','13'); pg.click('.editor button.prim'); pg.wait_for_timeout(600); f=pg.locator('body').inner_text(); ok('RAYQUAZA' in f and 'Bucle Aire' in f,'crear'); 
    if pg.locator('button:has-text("Volver")').count(): pg.click('button:has-text("Volver")')
    pg.wait_for_timeout(300); pg.click('button:has-text("Llenar cajas de huevos")'); pg.wait_for_selector('.huevos'); h=pg.locator('.huevos').inner_text(); ok('no puede llevar otra' in h and not pg.locator('.huevos input[value=azar]').count(),'huevos: habilidad'); pg.select_option('.huevos select','3'); cabe('huevos'); pg.click('.huevos button.prim'); pg.wait_for_timeout(700); ok(not pg.locator('.huevos .error').count(),'huevos puestos')
    if pg.locator('.huevos button:has-text("Cancelar")').count(): pg.click('.huevos button:has-text("Cancelar")')
    pg.click('button:has-text("Organizar")'); pg.wait_for_selector('.organizar'); ok(pg.locator('.cab-org option').count()==14,'14 cajas'); pg.select_option('.cab-org select','13'); pg.click('[aria-label="Caja siguiente"]'); ok(pg.locator('.cab-org select').input_value()=='0','de la última a la primera'); pg.click('[aria-label="Caja anterior"]'); ok(pg.locator('.cab-org select').input_value()=='13' and 'RAYQUAZA' in (pg.locator('.huecos.caja .hueco').nth(0).get_attribute('aria-label') or ''),'y vuelta')
    pg.locator('.huecos.caja .hueco').nth(0).click()
    with pg.expect_download() as d: pg.click('button:has-text("Guardar en archivo")')
    k=T+'/'+d.value.suggested_filename; d.value.save_as(k); ok(k.endswith('.pk3') and os.path.getsize(k)==80,d.value.suggested_filename); pg.set_input_files('label:has-text("Meter Pokémon") input',k); pg.wait_for_timeout(400); ok(pg.locator('.cab-org option').nth(13).inner_text().endswith('(2)'),'meter .pk3'); cabe('organizar'); pg.screenshot(path=T+'/r3.png',full_page=True)
    pg.click('button:has-text("Mochila")'); pg.wait_for_timeout(500); ok([x.split(' ')[0] for x in pg.locator('[role=tab]').all_inner_texts()]==['Objetos','Poké','MT','Bayas','Objetos'],'bolsillos'); tx=pg.locator('article.ficha').inner_text(); ok('Poción' in tx and 'Piedra Solar' in tx or 'Poción' in tx,'pociones en Objetos'); cabe('mochila'); pg.screenshot(path=T+'/r4.png',full_page=True); pg.click('button:has-text("Volver")'); pg.wait_for_timeout(300)
    with pg.expect_download() as d: pg.click('button:has-text("Descargar .sav")')
    d.value.save_as(SAL); ok(os.path.getsize(SAL)==131072,'descarga'); abre(SAL); tx=pg.locator('body').inner_text(); ok('Ñoño' in tx and not pg.locator('p.aviso:has-text("dañado")').count(),'se vuelve a abrir'); ok(not errs,str(errs))
print('FALLOS',mal); sys.exit(1 if mal else 0)
