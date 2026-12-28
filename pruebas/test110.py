# v1.58: Platino en la app: Hack rápido con código, Aleatorio, Dificultad, Sustituir con nombre nuevo; generar y releer
from playwright.sync_api import sync_playwright
mal=0
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    def nueva(rom):
        pg=b.new_context(viewport={'width':390,'height':1400},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);}).observe(document,{childList:true,subtree:true})")
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); return pg
    def ir(pg,sec): pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent===t).click()",sec); pg.wait_for_timeout(900)
    volver=lambda pg:(pg.click('button.volver:has-text("Secciones")'),pg.wait_for_timeout(700))
    pg=nueva('/home/claude/roms/pt/platino_nointro.nds'); pg.wait_for_selector('.b-op',timeout=90000); pg.screenshot(path='/tmp/t110a.png'); pg.click('.b-op.oscura'); pg.wait_for_timeout(900)
    ok(pg.locator('.hr-paso legend').all_inner_texts()==['1. Regulación actual','2. Aleatorio','3. Evoluciones','4. Dificultad','5. Mejoras del juego'],str(pg.locator('.hr-paso legend').all_inner_texts()))
    for t in ('Pokémon salvajes','Entrenadores'): pg.locator(f'.hr-paso label:has-text("{t}")').first.click()
    pg.screenshot(path='/tmp/t110b.png',full_page=True); pg.locator('button:has-text("Aplicar todo")').click(); pg.wait_for_timeout(9000); t=pg.locator('.hack').inner_text(); ok('FR1-T-' in t,'código de Platino'); pg.screenshot(path='/tmp/t110c.png')
    volver(pg); ir(pg,'Dificultad'); ok('Equipo Galaxia' in pg.locator('.dif').inner_text(),'texto de los jefes'); ok(pg.locator('.dif label:has-text("Jefes que piensan mejor")').count()==1,'IA'); pg.screenshot(path='/tmp/t110d.png'); pg.locator('.perfiles button:has-text("Muy difícil")').click(); pg.locator('.dif button.prim').first.click(); pg.wait_for_timeout(6000)
    volver(pg); ir(pg,'Aleatorio'); ok(all(pg.locator(f'.opc label:has-text("{x}")').count() for x in ('Qué enseña cada MT','Qué enseña cada tutor','Combates fijos e intercambios','Habilidades')),'opciones del aleatorio'); pg.locator('.opc label:has-text("Qué enseña cada MT")').first.click(); pg.locator('.azar button.prim').click(); pg.wait_for_timeout(8000); ok('Hecho con la semilla' in pg.locator('.azar').inner_text(),'aleatorio hecho'); pg.screenshot(path='/tmp/t110e.png')
    volver(pg); ir(pg,'Sustituir'); x=pg.locator('[aria-label="Pokémon que se sustituye"]'); x.fill('Drifloon'); x.press('Tab'); pg.wait_for_timeout(500); u=pg.locator('.elegido small').inner_text(); ok('combate fijo' in u or 'salvajes' in u,u); pg.locator('button:has-text("Editar su ficha")').click(); pg.wait_for_timeout(1200); pg.locator('button:has-text("Editar")').first.click(); pg.wait_for_timeout(700); n=pg.locator('label:has-text("Nombre") input').first; n.fill('Globito'); n.press('Tab'); pg.wait_for_timeout(1800)
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_timeout(1200)
    if pg.locator('.gen-inicio').count()==0: volver(pg)
    pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.screenshot(path='/tmp/t110f.png'); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('a:has-text("Descargar ROM")',timeout=90000); na=pg.locator('.hack').inner_text(); ok('no se han podido' not in na.lower() and 'no se aplica' not in na.lower(),'todo aplicado')
    with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
    d.value.save_as('/tmp/t110.nds'); ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(mal)
