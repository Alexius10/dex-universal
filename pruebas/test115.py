# v1.61: Platino: todas las mejoras y la mochila al empezar en la app
from playwright.sync_api import sync_playwright
import sys; ROM=sys.argv[1] if len(sys.argv)>1 else '/home/claude/roms/pt/platino_nointro.nds'; DP='/dp/' in ROM; mal=0
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    def nueva(rom,w=390):
        pg=b.new_context(viewport={'width':w,'height':1400},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);}).observe(document,{childList:true,subtree:true})")
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); pg.wait_for_selector('.b-op',timeout=90000); return pg
    def ir(pg,sec): pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent===t).click()",sec); pg.wait_for_timeout(900)
    volver=lambda pg:(pg.click('button.volver:has-text("Secciones")'),pg.wait_for_timeout(700))
    def generar(pg):
        pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=120000); return pg.locator('.verif').inner_text()
    pg=nueva(ROM,320); pg.locator('.b-op').last.click(); pg.wait_for_timeout(900)
    if pg.locator('.tesela').count()==0: volver(pg)
    ir(pg,'Mejoras del juego'); L=pg.locator('.op b').all_inner_texts(); ok(len(L)==15 and 'Correr en interiores' not in L,str(L))
    for t in L: pg.locator(f'.op:has(b:text-is("{t}"))').first.click(); pg.wait_for_timeout(700)
    ok(pg.locator('.op input:checked').count()==15,'las quince puestas'); ok(pg.locator('.hitos li').count()==(27 if DP else 28),'hitos y el final')
    def meter(t): c=pg.locator('input[aria-label="Añadir objeto a la mochila"]'); c.fill(t); c.press('Enter'); c.blur() if c.count() else 0; pg.wait_for_timeout(800)
    for t in ['Superpoción','Master Ball']: meter(t)
    ok(pg.locator('.moch li').count()==2,'dos objetos en la mochila: '+pg.locator('.moch').inner_text().replace('\n',' ')); pg.locator('.moch input').first.fill('5'); pg.locator('.moch input').first.press('Tab'); pg.wait_for_timeout(600)
    meter('Caramelo Raro'); ok(pg.locator('.moch li').count()==2,'el Caramelo Raro ya lo da la mejora'); ok(pg.evaluate('document.documentElement.scrollWidth')<=320,'cabe a 320 px')
    pg.screenshot(path='/tmp/t115a.png',full_page=True)
    pg.locator('.rec-coste label:has-text("Dinero") input').first.click(); pg.wait_for_timeout(600)
    volver(pg); t=generar(pg); ok('coincide todo' in t,t); ok(pg.locator('.aviso-bloque:has-text("No se ha podido")').count()==0,'todo aplicado')
    with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
    d.value.save_as('/tmp/t115.nds')
    pg=nueva('/tmp/t115.nds'); pg.locator('.b-op').last.click(); pg.wait_for_timeout(900)
    if pg.locator('.tesela').count()==0: volver(pg)
    ir(pg,'Mejoras del juego'); ok(pg.locator('.op input:disabled:checked').count()==15,'al reabrir, las lleva la base'); ok([x.input_value() for x in pg.locator('.moch input').all()]==['5','1'],'la mochila se relee')
    pg.locator('.moch button').first.click(); pg.wait_for_timeout(700); ok(pg.locator('.moch li').count()==1,'y se puede quitar'); volver(pg); t=generar(pg); ok('coincide todo' in t,t)
    # Hack rápido con todo
    pg=nueva(ROM); pg.click('.b-op.oscura'); pg.wait_for_timeout(900); ok(pg.locator('.hr-paso').last.locator('input:checked').count()==15,'Hack rápido: quince mejoras'); pg.locator('button:has-text("Aplicar todo")').click(); pg.wait_for_selector('.hecho',timeout=60000); print(pg.locator('.hecho').inner_text()[:700]); volver(pg); t=generar(pg); ok('coincide todo' in t,t)
    with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
    d.value.save_as('/tmp/t115r.nds')
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(mal)
