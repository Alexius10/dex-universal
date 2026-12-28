# v1.62: Frente Batalla de Platino en la app: ver, editar, avisos, aleatorio, generar y reabrir (320 px)
from playwright.sync_api import sync_playwright
mal=0
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    def nueva(rom,w=390):
        pg=b.new_context(viewport={'width':w,'height':1400},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);}).observe(document,{childList:true,subtree:true})")
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); pg.wait_for_selector('.b-op',timeout=90000); pg.locator('.b-op:has-text("Crear con detalle")').click(); pg.wait_for_selector('.tesela'); pg.wait_for_timeout(500); return pg
    def ir(pg,sec): pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent===t).click()",sec); pg.wait_for_timeout(900)
    volver=lambda pg:(pg.click('button.volver:has-text("Secciones")'),pg.wait_for_timeout(700))
    def generar(pg):
        pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=120000); return pg.locator('.verif').inner_text()

    import sys; PT=sys.argv[1] if len(sys.argv)>1 else '/home/claude/roms/pt/platino_nointro.nds'
    pg=nueva(PT,320); ir(pg,'Frente Batalla'); t=pg.locator('.hack').inner_text(); ok('950 Pokémon' in t and 'N.º 1 ' in t,'lista de rivales')
    ok(pg.locator('.filtros select option').all_inner_texts()==['Rivales y alquiler','Sala Batalla','Jericor, As de la Torre Batalla','Delila, As de la Ruleta Batalla','Kokuran, As del Castillo Batalla'],str(pg.locator('.filtros select option').all_inner_texts()))
    ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),'cabe en 320'); pg.screenshot(path='/tmp/t117a.png')
    def fila(n): return pg.locator('.reg li').nth(n)
    def poner(loc,v): loc.fill(v); loc.press('Tab'); pg.wait_for_timeout(1500)
    fila(0).locator('.fila-btn').click(); pg.wait_for_timeout(500); poner(fila(0).locator('.esp input').first,'Pikachu'); ok('Pikachu' in fila(0).locator('.fila-btn').inner_text(),'rival n.º 1: Pikachu'); poner(fila(0).locator('.ob-c input').first,'Restos'); ok('Restos' in fila(0).locator('.fila-btn').inner_text(),'con Restos'); ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),'la ficha cabe en 320'); pg.screenshot(path='/tmp/t117b.png',full_page=True)
    pg.select_option('.filtros select','0'); pg.wait_for_timeout(500); ok(pg.locator('.reg li').count()==6,'Jericor: 6'); fila(1).locator('.fila-btn').click(); pg.wait_for_timeout(500)
    poner(fila(1).locator('.esp input').first,'Rhyperior'); ok('Jericor no podría' in fila(1).inner_text(),'aviso de equipo imposible: '+(pg.locator('.form .error').inner_text() if pg.locator('.form .error').count() else '')); pg.screenshot(path='/tmp/t117c.png',full_page=True)
    poner(fila(1).locator('.esp input').first,'Gyarados'); ok('Gyarados' in fila(1).locator('.fila-btn').inner_text() and not pg.locator('.form .error').count(),'Gyarados sí')
    pg.select_option('.filtros select','sala'); pg.wait_for_timeout(500); ok('477 Pokémon' in pg.locator('.hack').inner_text(),'Sala: 477'); fila(0).locator('.fila-btn').click(); pg.wait_for_timeout(500); poner(fila(0).locator('.esp input').first,'Tangela'); ok('Tangela' in fila(0).locator('.fila-btn').inner_text(),'Sala n.º 1: Tangela')
    volver(pg); t=generar(pg); ok('los 3 cambios están' in t,t)
    with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
    d.value.save_as('/tmp/t117.nds')
    pg=nueva('/tmp/t117.nds'); ir(pg,'Frente Batalla'); ok('Pikachu' in fila(0).inner_text() and 'Restos' in fila(0).inner_text(),'al reabrir, Pikachu con Restos'); pg.select_option('.filtros select','0'); pg.wait_for_timeout(400); ok('Gyarados' in fila(1).inner_text(),'al reabrir, Jericor con Gyarados')
    pg.locator('button.volver:has-text("Secciones")').click(); pg.wait_for_timeout(700); ir(pg,'Aleatorio'); t=pg.locator('.opc').first.inner_text(); ok('Sala Batalla' in pg.locator('.azar').inner_text(),'opción en el Aleatorio')
    pg.evaluate("()=>document.querySelectorAll('.opc input[type=checkbox]').forEach(x=>{if(x.checked)x.click()})"); pg.wait_for_timeout(500)
    pg.locator('.opc label:has-text("Sala Batalla")').first.click(); pg.locator('.azar button.prim').click(); pg.wait_for_selector('text=Hecho con la semilla',timeout=60000); volver(pg); t=generar(pg); ok('están' in t and 'no está' not in t,t); pg.screenshot(path='/tmp/t117d.png')
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
