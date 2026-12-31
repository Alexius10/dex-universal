# v2.00: Metro Batalla, PWT y Rascacielos Negro o Cavernogal Blanco en la app. uso: b2-metro-ui.py [negro2|blanco2]
import os,re,sys
from playwright.sync_api import sync_playwright
mal=0; URL=os.environ.get('URL','http://localhost:4173')
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    for rom,sitio in (('negro2','Rascacielos Negro'),('blanco2','Cavernogal Blanco')):
        if len(sys.argv)>1 and sys.argv[1]!=rom: continue
        pg=b.new_context(viewport={'width':360,'height':1500},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(URL+'/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',f'/home/claude/roms/ds/nb/{rom}.nds'); pg.wait_for_selector('.b-op',timeout=120000)
        txt=lambda:pg.locator('section.hack').inner_text(); ir=lambda t:(pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent.startsWith(t)).click()",t),pg.wait_for_timeout(700))
        pg.locator('.b-op').last.click(); pg.wait_for_timeout(500); ok(sitio in pg.evaluate("[...document.querySelectorAll('.tesela')].map(x=>x.textContent).join('|')"),'la tesela nombra el sitio de esta versión')
        volver=lambda:(pg.click('button.volver:has-text("Secciones")'),pg.wait_for_timeout(700))
        ir('Metro Batalla y PWT'); s=txt(); ok('988 Pokémon' in s and 'Frente' not in s and 'Torre' not in s,'lista del Metro')
        G=pg.locator('select').filter(has=pg.locator('option:has-text("PWT: Campeones")')); O=G.locator('option').all_inner_texts(); ok(len(O)==15 and O[-1]==sitio,str(O))
        V=lambda q:G.select_option(label=q); fila=lambda k=0:pg.locator('.fila-btn').nth(k)
        def pon(k,poke,esp=True):
            fila(k).click(); E=pg.locator('form.form'); E.locator('input').first.fill(poke); E.locator('input').first.press('Enter'); pg.wait_for_timeout(300)
            if esp: E.locator('button:has-text("Listo")').click(); pg.wait_for_timeout(300)
            return E
        for q,n in (('PWT: Fayenza, Préstamo y Trueque','102 '),('PWT: Líderes de Kanto','48 '),('PWT: Mundial y supertorneos','342 '),('PWT: Campeones','42 '),('PWT: Pokémon prestados','908 '),(sitio,'369 ')): V(q); s=txt(); ok(n+'Pokémon' in s,q+': '+n); ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),'cabe a 360 px')
        ok('Matís, se cambia' not in txt(),'nota propia'); V('PWT: Líderes de Kanto'); ok('Brock, su Pokémon estrella' in fila().inner_text(),'estrella de Brock'); pg.screenshot(path=f'/tmp/b2m_{rom}.png',full_page=True)
        E=pon(0,'Golem',False); s=txt(); ok('Brock (Líderes de Kanto) tendría dos Pokémon iguales' in s and 'No se guarda' in s,'no deja repetir'); E.locator('input').first.fill('Pikachu'); E.locator('input').first.press('Enter'); pg.wait_for_timeout(300); E.locator('button:has-text("Listo")').click(); pg.wait_for_timeout(300); ok('1 cambiado' in txt() and 'Pikachu' in fila().inner_text(),'Brock cambiado')
        pg.fill('input[type=search]','misty'); pg.wait_for_timeout(300); ok(pg.locator('.fila-btn').count()==6,'busca por rival'); pg.fill('input[type=search]','')
        V(sitio); pon(0,'Magikarp'); V('PWT: Pokémon prestados'); pon(0,'Ditto'); ok('3 cambiados' in txt(),'tres cambiados')
        volver(); ir('Cambios'); s=txt(); ok('Metro Batalla y PWT' in s and 'Frente' not in s,'en Cambios'); volver()
        ir('Aleatorio'); s=txt(); ok('PWT' in s and sitio in s and 'Frente' not in s,'en Aleatorio'); pg.locator('label.chk:has-text("Metro Batalla y PWT") input').first.check(); pg.locator('button.prim:has-text("Hacer aleatorio")').first.click(); pg.click("button:has-text(\"Dejarlos\")",timeout=60000); pg.wait_for_timeout(4000); volver()
        ir('Metro Batalla y PWT'); V('PWT: Líderes de Kanto'); n=txt(); ok(re.search(r'3 ?0\d\d cambiados',n) is not None and 'Pikachu' in fila().inner_text(),'Aleatorio aplicado y lo puesto a mano se conserva '+str(re.findall(r'\d+ cambiados',n))); volver()
        pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=300000); s=pg.locator('.verif').first.inner_text(); ok('cambios están' in s,s)
        pg.context.close()
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
