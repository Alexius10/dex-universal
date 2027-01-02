# v2.05: «Llenar cajas de huevos» en la app. uso: ui205.py partida.sav salida.sav [rom]
import sys,os,re
from playwright.sync_api import sync_playwright
SAV,SAL=sys.argv[1:3]; ROM=sys.argv[3] if len(sys.argv)>3 else None; mal=0; URL=os.environ.get('URL','http://localhost:4173')
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]; pg=b.new_context(viewport={'width':360,'height':1500},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL+'/#partida'); pg.wait_for_selector('.archivo'); pg.wait_for_timeout(1500)
    pg.wait_for_selector('label:has-text("Cargar partida")')
    if ROM: pg.set_input_files('.archivo input[type=file] >> nth=0',ROM); pg.wait_for_selector('button:has-text("Leer datos")'); pg.click('button:has-text("Leer datos")'); pg.wait_for_selector('.archivo.hecho',timeout=180000); pg.wait_for_timeout(1500)
    pg.screenshot(path='/tmp/hu/u0.png')
    pg.set_input_files('label:has-text("Cargar partida") input',SAV); pg.wait_for_selector('.tarjeta-ent'); antes=pg.locator('.cab-cajas option').all_inner_texts()
    pg.click('button:has-text("Llenar cajas de huevos")'); pg.wait_for_selector('.huevos'); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/hu/u1.png',full_page=True)
    ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),'cabe en 360 px'); vac=sum('(0)' in x for x in antes); ok(pg.locator('.huevos select option').count()==vac,f'{vac} cajas vacías')
    pg.select_option('.huevos select','3'); pg.locator('.huevos input[value=may]').check(); R=pg.locator('.huevos input[value=ausente]')
    if R.count(): R.check(); ok(pg.locator('.huevos .sub-op input').is_checked(),'Ausente: los que no evolucionan, aparte'); ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),'Ausente cabe'); pg.screenshot(path='/tmp/au.png',full_page=True)
    pg.click('.huevos button.prim'); pg.wait_for_selector('.barra-cambios',timeout=20000); pg.wait_for_timeout(500)
    desp=pg.locator('.cab-cajas option').all_inner_texts(); ok(sum('(30)' in x for x in desp)==sum('(30)' in x for x in antes)+3,'tres cajas llenas: '+str(desp[:6])); ok('90 Huevos en 3 cajas' in pg.locator('.msg').last.inner_text(),'mensaje')
    c=pg.locator('.rejilla').last; t=c.inner_text(); ok(t.count('Sin eclosionar')==30 and '★' not in t and 'Nv.' not in t,'no se ve lo que llevan'); pg.screenshot(path='/tmp/hu/u2.png',full_page=True)
    with pg.expect_download() as d: pg.click('button:has-text("Descargar .sav")')
    d.value.save_as(SAL); ok(os.path.getsize(SAL)==os.path.getsize(SAV),'tamaño de la partida'); ok(d.value.suggested_filename.endswith('-editado.sav'),d.value.suggested_filename)
    c.locator('.pkcard').first.click(); pg.wait_for_selector('button:has-text("Ver lo que lleva")'); f=pg.locator('article.ficha').inner_text(); ok(re.search('25[56] pasos',f) and 'Habilidad' not in f.title().replace('Habilidad ',''),'ficha tapada: '+f.replace('\n',' | ')); pg.click('button:has-text("Ver lo que lleva")'); pg.wait_for_timeout(500); f=pg.locator('article.ficha').inner_text(); ok('NATURALEZA' in f.upper(),'ficha abierta: '+f[:200].replace('\n',' | ')); pg.screenshot(path='/tmp/hu/u3.png',full_page=True)
    pg.evaluate("history.back()"); pg.wait_for_timeout(700)
    pg.click('button:has-text("Vaciar esta caja de Huevos")'); pg.wait_for_timeout(400); ok(sum('(30)' in x for x in pg.locator('.cab-cajas option').all_inner_texts())==sum('(30)' in x for x in antes)+2,'vaciar una caja')
    # editar un Pokémon con una habilidad que no es suya: se conserva
    pg.locator('.equipo .pkcard').first.click(); pg.click('button:has-text("Editar")'); pg.wait_for_selector('.editor'); H='.editor select:has(optgroup)'; v=pg.locator(H).evaluate("s=>[...s.querySelectorAll('option')].find(o=>o.textContent=='Levitación').value"); pg.select_option(H,v); pg.click('.editor button.prim'); pg.wait_for_timeout(500)
    F=lambda:pg.locator('article.ficha').inner_text(); ok('Levitación' in F(),'habilidad ajena puesta'); pg.click('button:has-text("Editar")'); pg.wait_for_selector('.editor'); ok(pg.input_value(H)==v,'el editor la enseña'); pg.fill('.editor input[maxlength="10"]','Prueba'); pg.click('.editor button.prim'); pg.wait_for_timeout(500); ok('Levitación' in F() and 'Prueba' in F(),'cambiar el mote no la toca')
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
