# v1.59: mejoras de Platino en la app y comprobación de la ROM tras generar (Platino y Rojo Fuego)
from playwright.sync_api import sync_playwright
mal=0
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    def nueva(rom):
        pg=b.new_context(viewport={'width':390,'height':1400},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);}).observe(document,{childList:true,subtree:true})")
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); pg.wait_for_selector('.b-op',timeout=90000); return pg
    def ir(pg,sec): pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent===t).click()",sec); pg.wait_for_timeout(900)
    volver=lambda pg:(pg.click('button.volver:has-text("Secciones")'),pg.wait_for_timeout(700))
    def generar(pg):
        pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=120000); return pg.locator('.verif').inner_text()
    pg=nueva('/home/claude/roms/pt/platino_nointro.nds'); pg.locator('.b-op').last.click(); pg.wait_for_timeout(900)
    if pg.locator('.tesela').count()==0: volver(pg)
    ir(pg,'Mejoras del juego'); L=['Repelente infinito','Caramelo Raro infinito','Texto rápido','MT reutilizables','Obediencia total']; ok(set(pg.locator('.op b').all_inner_texts())>=set(['Repelente infinito','Caramelo Raro infinito','Texto rápido','MT reutilizables','Obediencia total']),str(L))
    for t in L: pg.locator(f'.op:has-text("{t}")').first.click(); pg.wait_for_timeout(700)
    ok(pg.locator('.op input:checked').count()==5,'las cinco puestas'); pg.screenshot(path='/tmp/t112a.png'); pg.locator('.op:has-text("Repelente infinito")').click(); pg.wait_for_timeout(700); ok('vuelven a como estaban' in pg.locator('.hack').inner_text(),'quitar el repelente'); pg.locator('.op:has-text("Repelente infinito")').click(); pg.wait_for_timeout(700); t=pg.locator('p.ok').inner_text(); ok('Superrepelente' in t and 'tiendas' in t,t)
    volver(pg); t=generar(pg); ok('los 5 cambios están' in t,t); pg.screenshot(path='/tmp/t112b.png')
    with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
    d.value.save_as('/tmp/t112.nds')
    pg=nueva('/tmp/t112.nds'); pg.locator('.b-op').last.click(); pg.wait_for_timeout(900)
    if pg.locator('.tesela').count()==0: volver(pg)
    ir(pg,'Mejoras del juego'); ok(pg.locator('.op input:disabled:checked').count()==5,'al reabrir, las lleva la base')
    pg=nueva('/home/claude/roms/fr/pkrofu.gba'); pg.click('.b-op.oscura'); pg.wait_for_timeout(900); pg.locator('button:has-text("Aplicar todo")').click(); pg.wait_for_selector('.hecho',timeout=60000); volver(pg); t=generar(pg); ok('coincide todo' in t,t); pg.screenshot(path='/tmp/t112c.png')
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(mal)
