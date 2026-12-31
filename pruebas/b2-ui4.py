# v1.99: Negro 2 y Blanco 2 en la app: mejoras del juego (también modo Reto y Sistema Clave), topes, mochila, botones de combates, generar, comprobar y reabrir
import os
from playwright.sync_api import sync_playwright
mal=0; URL=os.environ.get('URL','http://localhost:4173')
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    def nueva(rom,w=360):
        pg=b.new_context(viewport={'width':w,'height':1400},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(URL+'/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); pg.wait_for_selector('.b-op, .gen-inicio',timeout=120000); pg.wait_for_timeout(800); d=pg.locator('.b-op:has-text("Crear con detalle")'); d.count() and d.first.click(); pg.wait_for_selector('.gen-inicio'); pg.wait_for_timeout(500); return pg
    def ir(pg,sec): pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent.startsWith(t)).click()",sec); pg.wait_for_timeout(900)
    volver=lambda pg:(pg.click('button.volver:has-text("Secciones")'),pg.wait_for_timeout(700)); txt=lambda pg:pg.locator('section.hack').inner_text(); cabe=lambda pg,n:ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),n+' cabe a 360 px')
    for v,lider in (('negro2','Iris'),('blanco2','Iris')):
        pg=nueva(f'/home/claude/roms/ds/nb/{v}.nds'); t=pg.locator('.tesela b').all_inner_texts(); ok('Mejoras del juego' in t,v+' secciones: '+', '.join(t))
        ir(pg,'Mejoras del juego'); n=pg.locator('label.op b').all_inner_texts(); ok(sorted(n)==sorted(['Caramelo Raro infinito','MO sin enseñarlas','Texto rápido','Obediencia total','Límite de nivel','Repelente infinito','Triples y rotatorios a individuales','Dobles a individuales','Botiquín','Recordador de movimientos','IV y EV a la vista','Modo Reto desde el principio','Sistema Clave abierto']),'solo las hechas: '+', '.join(n)); cabe(pg,'mejoras')
        for x in n: pg.locator(f'label.op:has(b:text-is("{x}")) > input').check(); pg.wait_for_timeout(700)
        s=txt(pg); ok('63' in pg.locator('.hitos').inner_text(),'topes del modo Reto'); ok(pg.locator('.hitos li').count()==20 and lider in s and 'Ruga' in s and 'Alto Mando' in s and 'Platino' not in s and 'Kanto' not in s,'topes de Teselia '+str(pg.locator('.hitos li').count())); cabe(pg,'topes')
        i=pg.locator('input[aria-label="Añadir objeto a la mochila"]'); i.first.fill('Master Ball'); i.first.press('Tab'); pg.wait_for_timeout(900); ok(pg.locator('.moch li').count()==1,'Master Ball en la mochila'); pg.screenshot(path=f'/tmp/b2u4_{v}.png',full_page=True); volver(pg)
        T='button:has-text("Triples y rotatorios a individuales")'; D='button:has-text("Dobles a individuales")'
        ir(pg,'Entrenadores'); ok('813 individuales · 0 dobles · 0 triples · 0 rotatorios' in txt(pg) and pg.locator(T).is_disabled() and pg.locator(D).is_disabled(),'cuenta con las mejoras; botones a la vista, sin nada que hacer')
        pg.fill('input[aria-label="Buscar entrenador"]','21'); pg.wait_for_timeout(700); q=pg.locator('select[aria-label*="Tato y Pol"]').first; ok(q.input_value()=='individual','gemelas: individual'); q.select_option('doble'); pg.wait_for_timeout(900); ok(q.input_value()=='doble' and '1 doble ' in txt(pg) and pg.locator(T).is_disabled(),'se pueden dejar en doble'); pg.screenshot(path=f'/tmp/b2u4_e_{v}.png',full_page=True); cabe(pg,'entrenadores')
        if v=='blanco2': pg.locator(D).click(); pg.wait_for_timeout(900); ok(q.input_value()=='individual','el botón las vuelve a pasar')
        volver(pg); ir(pg,'Cambios'); ok('Triples y rotatorios a individuales' in txt(pg) and 'Dobles a individuales' in txt(pg) and 'Límite de nivel' in txt(pg) and 'Master Ball' in txt(pg),'en Cambios'); volver(pg)
        pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=180000); s=pg.locator('.verif').first.inner_text(); ok(('cambios están' in s or 'el cambio está' in s),s[:200])
        with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
        d.value.save_as('/tmp/b2u4.nds'); pg.context.close(); pg=nueva('/tmp/b2u4.nds'); ir(pg,'Mejoras del juego'); ok(pg.locator('label.op input:checked').count()==13 and pg.locator('label.op input:disabled').count()==13,'al reabrir, puestas y fijas'); pg.context.close()
    # v1.91: los botones por separado, sin pasar por Mejoras
    pg=nueva('/home/claude/roms/ds/nb/negro2.nds'); ir(pg,'Entrenadores'); ok('754 individuales · 31 dobles · 15 triples · 13 rotatorios' in txt(pg),'original'); pg.locator(T).click(); pg.wait_for_timeout(1200); ok('782 individuales · 31 dobles · 0 triples · 0 rotatorios' in txt(pg) and pg.locator(D).is_enabled(),'solo triples y rotatorios'); volver(pg)
    ir(pg,'Mejoras del juego'); C=lambda n:pg.locator(f'label.op:has(b:text-is("{n}")) > input'); ok(C('Triples y rotatorios a individuales').is_checked() and not C('Dobles a individuales').is_checked(),'en Mejoras, solo esa'); C('Triples y rotatorios a individuales').uncheck(); pg.wait_for_timeout(700); volver(pg)
    ir(pg,'Entrenadores'); ok('31 dobles · 15 triples · 13 rotatorios' in txt(pg),'al quitarla vuelven'); pg.locator(D).click(); pg.wait_for_timeout(1200); ok('785 individuales · 0 dobles · 15 triples · 13 rotatorios' in txt(pg),'solo dobles'); pg.context.close()
    ok(not errs,str(errs)); b.close(); os.remove('/tmp/b2u4.nds')
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
