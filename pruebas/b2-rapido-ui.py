# v2.00: Hack rápido de Negro 2 y Blanco 2 en la app
import os
from playwright.sync_api import sync_playwright
mal=0; URL=os.environ.get('URL','http://localhost:4173')
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]; cods={}
    for rom,L in (('negro2','G'),('blanco2','W')):
        def abre(f='/home/claude/roms/ds/nb/'+rom+'.nds'):
            pg=b.new_context(viewport={'width':360,'height':1500},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
            pg.goto(URL+'/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',f); pg.wait_for_selector('.b-op',timeout=120000); return pg
        pg=abre(); txt=lambda:pg.locator('section.hack').inner_text(); pg.click('.b-op:has-text("Jugar ya")'); pg.wait_for_selector('.hr-paso'); s=txt()
        C=pg.locator('.hr-paso:has(legend:has-text("5.")) label.chk'); m=[x.split('\n')[0] for x in C.all_inner_texts()]; ok(len(m)==13 and not any(z in ' '.join(m) for z in ('miel','Feebas','Correr','MT')),'las 13 mejoras: '+', '.join(m))
        ok([m[i] for i in range(13) if not C.nth(i).locator('input').is_checked()]==['Modo Reto desde el principio','Dobles a individuales'],'todas marcadas menos el modo Reto y los dobles'); ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),'cabe a 360 px')
        for t in ('Pokémon salvajes','Entrenadores','Iniciales y regalos','Habilidades','Objetos del suelo'): pg.locator(f'.hr-paso label.chk:has(span:text-matches("^{t}")) input').first.check()
        pg.fill('input[aria-label="Semilla del hack rápido"]','777'); pg.screenshot(path=f'/tmp/b2r_{rom}.png',full_page=True); pg.click('button:has-text("Aplicar todo")'); pg.wait_for_selector('.hecho, p.error',timeout=120000); s=txt(); ok('Sistema Clave abierto' in s and 'modo Reto' not in s.split('Hecho')[-1] and 'triples y rotatorios a individuales' in s and 'naturaleza' not in s and pg.locator('p.error').count()==0,'resumen'); print(pg.locator('.hecho').inner_text())
        c=[w for w in s.split() if w.startswith('FR1-'+L)]; ok(bool(c),'código '+str(c)); cods[rom]=c[0]
        pg.click('.hecho button:has-text("Generar la ROM")'); pg.wait_for_timeout(900); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=240000); s=pg.locator('.verif').first.inner_text(); ok('cambios están' in s,s)
        with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
        d.value.save_as(f'/tmp/b2r_{rom}.nds'); pg.context.close()
        pg=abre(f'/tmp/b2r_{rom}.nds'); ok(pg.locator('.b-op:has-text("Jugar ya")').count()==1,'la ROM hecha se vuelve a abrir'); pg.context.close()
        if rom=='blanco2':
            pg=abre(); pg.click('.b-op:has-text("Jugar ya")'); pg.wait_for_selector('.hr-paso'); pg.click('summary:has-text("ódigo")'); i=pg.locator('input[placeholder*="FR1"]').first
            i.fill(cods['negro2']); pg.click('button:has-text("Usar")'); pg.wait_for_timeout(400); ok('otro juego' in txt(),'el código de Negro 2 no vale en Blanco 2'); i.fill(cods['blanco2']); pg.click('button:has-text("Usar")'); pg.wait_for_timeout(600); D=pg.locator('.hr-paso label:has-text("Dobles a individuales") input'); ok(pg.input_value('input[aria-label="Semilla del hack rápido"]')=='777' and not D.is_checked(),'el suyo, sí'); pg.context.close()
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
