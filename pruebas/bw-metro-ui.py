# v1.94: Metro Batalla de Negro y Blanco en la app: cambiar un rival y un Jefe, lo que no se deja guardar, el Aleatorio, Cambios y la ROM
import os,re
from playwright.sync_api import sync_playwright
mal=0; URL=os.environ.get('URL','http://localhost:4173')
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    for rom in ('negro','blanco'):
        pg=b.new_context(viewport={'width':360,'height':1500},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(URL+'/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',f'/home/claude/roms/ds/nb/{rom}.nds'); pg.wait_for_selector('.b-op',timeout=90000)
        txt=lambda:pg.locator('section.hack').inner_text(); ir=lambda t:(pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent.startsWith(t)).click()",t),pg.wait_for_timeout(700))
        pg.locator('.b-op').last.click(); pg.wait_for_timeout(500); print(txt()[:600]) if os.environ.get('V') else 0
        volver=lambda:(pg.click('button.volver:has-text("Secciones")'),pg.wait_for_timeout(700))
        ir('Metro Batalla'); s=txt(); ok('988 Pokémon' in s and 'Jefe Metro' not in s.split('Grupo')[0] and 'Frente' not in s and 'Torre' not in s,'lista de rivales, sin nombres de otros juegos')
        G=pg.locator('select').filter(has=pg.locator('option:has-text("Fero, Jefe Metro (Combate Individual)")')); O=G.locator('option').all_inner_texts(); ok(len(O)==5,str(O))
        pg.locator('.fila-btn').first.click(); E=pg.locator('form.form'); E.locator('input').first.fill('Pikachu'); E.locator('input').first.press('Enter'); M=E.locator('.movs4 input'); M.nth(0).fill('Rayo')
        for i in (1,2,3): M.nth(i).fill('')
        E.locator('button:has-text("Listo")').click(); pg.wait_for_timeout(300); ok('1 cambiado' in txt() and 'Pikachu' in pg.locator('.fila-btn').first.inner_text(),'rival cambiado')
        G.select_option(label='Caril, Jefe Metro (Combate Múltiple)'); s=txt(); ok('Tren Multi' in s and 'Supertrén Multi' in s and 'entre los dos no pueden repetir' in s and pg.locator('.fila-btn').count()==4,'Caril en los dos trenes'); ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),'cabe a 360 px'); pg.screenshot(path=f'/tmp/bwm_{rom}.png',full_page=True)
        pg.locator('.fila-btn').nth(2).click(); E=pg.locator('form.form'); E.locator('input').first.fill('Haxorus'); E.locator('input').first.press('Enter'); pg.wait_for_timeout(300); s=txt(); ok('Fero y Caril (Supertrén Multi) llevarían dos Pokémon iguales' in s and 'No se guarda' in s,'no deja repetir entre los dos Jefes')
        E.locator('input').first.fill('Mew'); E.locator('input').first.press('Enter'); pg.wait_for_timeout(300); E.locator('button:has-text("Listo")').click(); pg.wait_for_timeout(300); ok('2 cambiados' in txt(),'Jefe cambiado')
        volver(); ir('Cambios'); s=txt(); ok('Metro Batalla' in s and 'Frente' not in s and 'Torre' not in s,'en Cambios'); volver()
        ir('Aleatorio'); s=txt(); ok('Metro Batalla' in s and 'Fero y Caril' in s and 'Frente' not in s,'en Aleatorio'); pg.locator('label.chk:has-text("Metro Batalla") input').first.check(); pg.locator('button.prim:has-text("Hacer aleatorio")').first.click(); pg.click("button:has-text(\"Dejarlos\")",timeout=60000); pg.wait_for_timeout(3000); volver()
        ir('Metro Batalla'); n=txt(); ok(re.search(r'(9|10)\d\d cambiados',n) is not None and 'Pikachu' in pg.locator('.fila-btn').first.inner_text(),'Aleatorio aplicado y lo puesto a mano se conserva '+str(re.findall(r'\d+ cambiados',n))); volver()
        pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=240000); s=pg.locator('.verif').first.inner_text(); ok('cambios están' in s,s)
        pg.context.close()
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
