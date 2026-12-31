# v1.98: Negro 2 y Blanco 2 en la app: combates fijos, intercambios, noria, exclusivos, nombres, Sustituir; generar y reabrir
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
    def ir(pg,sec): pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent.startsWith(t)).click()",sec); pg.wait_for_timeout(1000)
    volver=lambda pg:(pg.click('button.volver:has-text("Secciones")'),pg.wait_for_timeout(700)); txt=lambda pg:pg.locator('section.hack').inner_text(); cabe=lambda pg,n:ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),n+' cabe a 360 px')
    def pon(pg,et,v): i=pg.locator(f'input[aria-label="{et}"]').first; i.fill(v); i.press('Tab'); pg.wait_for_timeout(900)
    for v,suyo,otro,ajeno,da,pide in (('negro2','Mandibuzz','Braviary','Blanco 2','Petilil','Cottonee'),('blanco2','Braviary','Mandibuzz','Negro 2','Cottonee','Petilil')):
        pg=nueva(f'/home/claude/roms/ds/nb/{v}.nds'); ir(pg,'Combates fijos e intercambios'); s=txt(pg); n=pg.locator('ul.reg li').count(); ok(n==52,f'{v}: {n} filas'); val=pg.locator('ul.reg input').evaluate_all('l=>l.map(x=>x.value)')
        ok(suyo in val and otro not in val and 'Intercambios en la noria' in s and 'También cambian el dibujo del mapa' in s,f'{v}: {suyo}, noria y nota'); cabe(pg,'combates fijos'); pg.screenshot(path=f'/tmp/b2u3_{v}_1.png',full_page=True)
        pon(pg,'Pokémon de Montaña Reversia, con la Piedra Magma','Emboar'); pon(pg,'Nivel de Montaña Reversia, con la Piedra Magma','33'); pon(pg,'Pokémon que piden en Ruta 4','Pikachu'); pon(pg,'Pokémon que dan en Ruta 4','Gastly'); pon(pg,'Pokémon que piden en Pueblo Terracota','Rattata'); s=txt(pg); ok('con el que Corina te reta' in s,'aviso de Corina'); ok(f'antes {pide} por {da}' in s and 'antes Heatran nv. 68' in s,'lo de antes')
        pon(pg,'Pokémon que dan en Ruta 7','Emolga'); ok('no pueden ser el mismo' in txt(pg),'el mismo no vale'); pon(pg,'Pokémon que dan en Ruta 7','Gigalith'); volver(pg)
        ir(pg,'Pokémon salvajes'); pg.locator(f'summary:has-text("Pokémon de {ajeno}")').click(); pg.wait_for_timeout(300); pg.click(f'button:has-text("Poner los de {ajeno}")'); pg.wait_for_timeout(4000); s=txt(pg); ok('zonas' in s,'exclusivos: '+' | '.join(l for l in s.split('\n') if ajeno in l)[:200]); cabe(pg,'salvajes'); volver(pg)
        ir(pg,'Sustituir'); cabe(pg,'sustituir'); ok('Sustituir' in txt(pg),'Sustituir'); volver(pg)
        ir(pg,'Cambios'); s=txt(pg); ok('Heatran' in s and 'Emboar' in s and 'Gastly' in s and 'Corina' in s,'en Cambios'); volver(pg)
        pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=180000); s=pg.locator('.verif').first.inner_text(); ok(('cambios están' in s or 'el cambio está' in s),s[:200]); pg.context.close()
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
