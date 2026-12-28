# v1.65: Diamante y Perla en la app: todas las secciones, aleatorio con dificultad, generar, reabrir
from playwright.sync_api import sync_playwright
mal=0
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    def nueva(rom,w=390):
        pg=b.new_context(viewport={'width':w,'height':1400},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);}).observe(document,{childList:true,subtree:true})")
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); (pg.wait_for_selector('.b-op,.tesela',timeout=90000,state='attached'),pg.wait_for_timeout(600),pg.locator('.b-op').count() and pg.locator('.b-op').last.click(),pg.wait_for_timeout(900),pg.locator('.tesela').count()==0 and pg.locator('button.volver').first.click(),pg.wait_for_selector('.tesela',timeout=9000,state='attached')); return pg
    def ir(pg,sec): pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent===t).click()",sec); pg.wait_for_timeout(900)
    def volver(pg):
        for _ in range(3):
            v=pg.locator('button.volver:has-text("Secciones")')
            if v.count(): v.first.click(); break
            w=pg.locator('button.volver'); (w.first.click(timeout=5000) if w.count() else pg.evaluate('history.back()')); pg.wait_for_timeout(500)
            if pg.locator('.tesela').count(): break
        pg.wait_for_timeout(700)
    def generar(pg):
        pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=120000); return pg.locator('.verif').inner_text()
    for q,sp in (('diamante','ADAS'),('perla','APAS')):
        pg=nueva(f'/home/claude/roms/dp/{q}.nds',320); print(pg.locator('section.hack').inner_text()[:300]); pg.wait_for_timeout(900)
        T=pg.locator('.tesela b').all_inner_texts(); print(q,T); ok({'Aleatorio','Dificultad','Resumen de jefes'}<=set(T),'herramientas'); ok({'Hack rápido','Mejoras del juego','Torre Batalla'}<=set(T),'v1.69: Hack rápido, mejoras y Torre')
        for x in [t for t in T if t!='Pokédex del hack']:
            ir(pg,x); pg.wait_for_timeout(300); a=pg.evaluate('document.documentElement.scrollWidth'); ok(a<=320,f'{x}: cabe a 320 px ({a})')
            if x=='Resumen de jefes': tx=pg.locator('section.hack').inner_text(); ok('Brega' in tx and 'Cintia' in tx and 'Zona de Combate' in tx,'jefes en orden'); pg.screenshot(path=f'/tmp/t120_{q}.png',full_page=True)
            if x=='Aleatorio': pg.screenshot(path=f'/tmp/t120a_{q}.png',full_page=True); pg.locator('button:has-text("Aplicar"), button:has-text("Hacer aleatorio"), button.prim').first.click(); pg.wait_for_timeout(3500)
            volver(pg)
        ok('Sin cambios' not in pg.locator('section.hack').inner_text(),'hay cambios'); t=generar(pg); ok('coincide todo' in t,t); ok(pg.locator('.aviso-bloque:has-text("No se ha podido")').count()==0,'todo aplicado')
        with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
        d.value.save_as(f'/tmp/t120_{q}.nds'); pg=nueva(f'/tmp/t120_{q}.nds'); ok(pg.locator('.tesela').count()>5,'se vuelve a abrir')
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(mal)
