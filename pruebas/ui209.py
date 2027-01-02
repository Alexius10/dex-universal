# v2.09: HeartGold y SoulSilver en la app: Balls de bonguri y mochila. uso: ui209.py partida.sav salida.sav [partida de Platino]
import sys,os
from playwright.sync_api import sync_playwright
SAV,SAL,PT=sys.argv[1:4]; mal=0; T=os.environ.get('FOTOS','/tmp')
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]; pg=b.new_context(viewport={'width':360,'height':1300},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    C='label:has-text("Cargar partida") input'
    def abre(f): pg.goto('about:blank'); pg.goto('http://localhost:4173/#partida'); pg.wait_for_selector(C,state='attached'); pg.set_input_files(C,f); pg.wait_for_selector('.tarjeta-ent'); pg.wait_for_timeout(600)
    def ficha():
        pg.locator('.lista-pk button, .pk, .tarjeta-pk').first.click() if not pg.locator('text=/^Equipo$/').count() else pg.locator('h2:has-text("Equipo") ~ * button').first.click()
        pg.wait_for_selector('article.ficha'); pg.click('button:has-text("Editar")'); pg.wait_for_selector('.editor'); pg.click('summary:has-text("Más datos")'); return pg.locator('label:has-text("Poké Ball") select')
    abre(SAV); ok('HeartGold y SoulSilver' in pg.locator('.tarjeta-ent').inner_text(),pg.locator('.tarjeta-ent').inner_text().replace('\n',' | '))
    s=ficha(); o=s.locator('option').all_inner_texts(); print(o); ok(len(o)==24 and 'Peso Ball' in o and 'Competi Ball' in o,'24 Balls'); s.select_option(label='Peso Ball'); ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),'cabe'); pg.screenshot(path=T+'/b1.png',full_page=True)
    pg.click('.editor button.prim'); pg.wait_for_timeout(400)
    ok('Peso Ball' in pg.locator('article.ficha').inner_text(),'la ficha lo dice'); pg.click('button:has-text("Volver")'); pg.wait_for_timeout(300)
    with pg.expect_download() as d: pg.click('button:has-text("Descargar .sav")')
    d.value.save_as(SAL); abre(SAL); s=ficha(); ok(s.evaluate('x=>x.selectedOptions[0].text')=='Peso Ball','guardada y releída')
    abre(SAV); pg.click('button:has-text("Mochila")'); pg.wait_for_timeout(500); t=pg.locator('body').inner_text(); pg.screenshot(path=T+'/b2.png',full_page=True)
    for x in ('Objetos','Medicinas','Poké Balls','MT y MO','Bayas','Cartas','Combate','Objetos clave'): ok(x in t,x)
    abre(PT); s=ficha(); o=s.locator('option').all_inner_texts(); ok(len(o)==16 and 'Peso Ball' not in o,'en Platino, solo las 16 suyas'); ok(not errs,str(errs))
print('FALLOS',mal); sys.exit(1 if mal else 0)
