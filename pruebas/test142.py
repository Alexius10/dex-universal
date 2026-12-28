# v1.77: mejoras del juego en HeartGold y SoulSilver, en la app: solo las hechas, mochila al empezar, generar y reabrir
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
    for rom,otro in (('/home/claude/roms/ds/hgss.nds','HeartGold'),('/home/claude/roms/ds/ss.nds','SoulSilver')):
        pg=nueva(rom); t=pg.locator('.tesela b').all_inner_texts(); ok('Mejoras del juego' in t and 'Hack rápido' in t,otro+' secciones'); pass
        ir(pg,'Mejoras del juego'); n=pg.locator('label.op b').all_inner_texts(); print(n); ok(sorted(n)==sorted(['Caramelo Raro infinito','Combates dobles solo con 2 Pokémon','MO sin enseñarlas','Texto rápido','MT reutilizables','Obediencia total','Barra de vida rápida','Límite de nivel','Repelente infinito','Botiquín','Recordador de movimientos','IV y EV a la vista','Objetos de evento']),'las trece'); cabe(pg,'mejoras'); s=txt(pg); ok('Torbellino' in s and 'el botón X enseña sus IV' in s and 'En camino' not in s and 'Misticristal' in s and ('hasta Latios' if otro=='HeartGold' else 'hasta Latias') in s and 'Tickets:' not in s and 'Platino' not in s,'textos propios')
        for x in n: pg.locator(f'label.op:has(b:text-is("{x}")) > input').check(); pg.wait_for_timeout(700)
        s=txt(pg); ok('Escondite Rocket de Pueblo Caoba' in s and '8.ª medalla de Kanto' in s and 'para el combate con Rojo' in s and 'Eusine' in s and pg.locator('.hitos li').count()==30,'topes de Johto y Kanto'); cabe(pg,'topes')
        i=pg.locator('input[aria-label="Añadir objeto a la mochila"]'); print('elegir',i.count()); i.first.fill('Master Ball'); i.first.press('Tab'); pg.wait_for_timeout(900); ok(pg.locator('.moch li').count()==1,'Master Ball en la mochila'); pg.screenshot(path='/tmp/t142.png',full_page=True); volver(pg)
        ir(pg,'Cambios'); ok('Barra de vida rápida' in txt(pg) and 'Master Ball' in txt(pg),'en Cambios'); volver(pg)
        pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=120000); s=pg.locator('.verif').first.inner_text(); ok(('cambios están' in s or 'el cambio está' in s),s)
        with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
        d.value.save_as('/tmp/t142.nds'); pg=nueva('/tmp/t142.nds'); ir(pg,'Mejoras del juego'); ok(pg.locator('label.op input:checked').count()==13 and pg.locator('label.op input:disabled').count()==13,'al reabrir, puestas y fijas')
    ok(not errs,str(errs)); b.close(); os.remove('/tmp/t142.nds')
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
