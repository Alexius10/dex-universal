# v1.81: Hack rápido y objetos de evento de HeartGold y SoulSilver en la app
import os,sys,json
from playwright.sync_api import sync_playwright
mal=0; URL=os.environ.get('URL','http://localhost:4173')
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]; cods={}
    for rom,otro in (('ds/hgss.nds','HeartGold'),('ds/ss.nds','SoulSilver')):
        def abre():
            pg=b.new_context(viewport={'width':360,'height':1500},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
            pg.goto(URL+'/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]','/home/claude/roms/'+rom); pg.wait_for_selector('.b-op',timeout=90000); return pg
        pg=abre(); ok(pg.locator('.b-op:has-text("Jugar ya")').count()==1,otro+': «Jugar ya» al crear el hack'); pg.click('.b-op:has-text("Jugar ya")'); pg.wait_for_selector('.hr-paso'); txt=lambda:pg.locator('section.hack').inner_text(); s=txt()
        m=[x.split('\n')[0] for x in pg.locator('.hr-paso:has(legend:has-text("5.")) label.chk').all_inner_texts()]; print(m); ok(len(m)==13 and not any('miel' in x or 'Feebas' in x or 'Correr' in x for x in m),'las 13 mejoras')
        ok('Misticristal' in s and 'Torbellino' in s and 'con X sus IV' in s and 'Flauta Azur' not in s and 'Despejar' not in s,'textos propios'); ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),'cabe a 360 px')
        ok(all(pg.locator('.hr-paso:has(legend:has-text("5.")) input').nth(i).is_checked() for i in range(13)),'todas marcadas de serie')
        for t in ('Movimientos','Pokémon salvajes'): l=pg.locator(f'.hr-paso label.chk:has-text("{t}") input'); l.count() and l.first.check()
        pg.fill('input[aria-label="Semilla del hack rápido"]','777'); pg.screenshot(path=f'/tmp/t146_{otro}.png',full_page=True)
        pg.click('button:has-text("Aplicar todo")'); pg.wait_for_selector('.hecho',timeout=90000); s=pg.locator('.hecho').inner_text(); print(s[:900]); ok('objetos de evento' in s,'resumen')
        c=[w for w in (txt()+' '+' '.join(pg.evaluate("[...document.querySelectorAll('input')].map(i=>i.value)"))).split() if w.startswith('FR1-')]; ok(bool(c) and c[0].startswith('FR1-H-' if otro=='HeartGold' else 'FR1-S-'),'código '+str(c[:1])); cods[otro]=c[0]
        pg.click('.hecho button:has-text("Generar la ROM")'); pg.wait_for_timeout(900); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=170000); s=pg.locator('.verif').first.inner_text(); ok('cambios están' in s,s)
        with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
        d.value.save_as(f'/tmp/t146_{otro}.nds'); pg.context.close()
        if otro=='SoulSilver':
            pg=abre(); pg.click('.b-op:has-text("Jugar ya")'); pg.wait_for_selector('.hr-paso'); print(pg.evaluate("[...document.querySelectorAll('summary,input[placeholder]')].map(x=>x.innerText||x.placeholder)")); d=pg.locator('summary:has-text("ódigo")'); d.count() and d.first.click(); i=pg.locator('input[placeholder*="FR1"]').first
            i.fill(cods['HeartGold']); pg.click('button:has-text("Usar")'); pg.wait_for_timeout(400); s=txt(); ok('otro juego' in s,'el código de HeartGold no vale en SoulSilver'); i.fill(cods['SoulSilver']); pg.click('button:has-text("Usar")'); pg.wait_for_timeout(600); ok(pg.input_value('input[aria-label="Semilla del hack rápido"]')=='777','el suyo, sí'); pg.context.close()
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
