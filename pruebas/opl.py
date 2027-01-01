# v1.49: Oro y Plata de principio a fin: Hack rápido con todo, exclusivos, código, generar, reabrir el resultado y arrancarlo
import sys,zlib
from playwright.sync_api import sync_playwright
exec(open('/home/claude/pruebas/revisar_ui.py').read().split('\n')[3])
mal=0
def ok(n,c,x=''):
    global mal; mal+=not c; print(('OK  ' if c else 'MAL ')+n,x,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for v,otra,let in (('oro','Plata','O'),('plata','Oro','P')):
        c=b.new_context(viewport={'width':390,'height':844},accept_downloads=True); g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)[:300])); g.add_init_script(INIT)
        g.goto('http://localhost:4173/#hack'); g.wait_for_selector('.guardar input'); g.uncheck('.guardar input'); g.set_input_files('.hack input[type=file]',f'/home/claude/roms/gs/{v}.gbc'); g.wait_for_selector('.teselas:visible',timeout=90000); g.wait_for_timeout(600)
        def ir(t):
            if g.locator('button.volver:has-text("Secciones")').count(): g.click('button.volver:has-text("Secciones")'); g.wait_for_timeout(400)
            if not g.locator(f'.tesela:has(b:text-is("{t}")):visible').count():
                for q in ('Rápido','A mano','Revisar'):
                    g.locator(f'button[role=tab]:has-text("{q}")').first.click(); g.wait_for_timeout(200)
                    if g.locator(f'.tesela:has(b:text-is("{t}")):visible').count(): break
            g.locator(f'.tesela:has(b:text-is("{t}")):visible').first.click(); g.wait_for_timeout(600)
        txt=g.locator('main').inner_text(); ok(f'{v}: nombre y copia verificada',f'Mi {v.capitalize()}' in txt and 'verificada' in txt)
        ir('Pokémon salvajes'); g.locator(f'summary:has-text("Pokémon de {otra}")').click(); g.locator(f'button:has-text("Poner los de {otra}")').click(); g.wait_for_timeout(1500); m=g.locator('main').inner_text(); ok('exclusivos','zonas cambiadas' in m,[l for l in m.split('\n') if 'Hecho' in l])
        ir('Físico/Especial'); g.wait_for_selector('button.prim:has-text("oficiales (")',timeout=30000); g.click('button.prim:has-text("oficiales (")'); g.wait_for_timeout(1500)
        ir('Hack rápido')
        for t in ('Entrenadores','Iniciales y regalos','Movimientos que aprenden'):
            g.locator(f'fieldset label.chk:has-text("{t}") input').first.check()
        ok('mejoras en el Hack rápido',g.locator('text=5. Mejoras del juego').count()==1 and g.locator('.hr-paso:has(legend:has-text("5.")) >> text=Celebi').count()==0)
        g.click('button:has-text("Aplicar todo")'); g.wait_for_selector('.hecho',timeout=60000); print(g.locator('.hecho').inner_text().replace('\n',' | ')); cod=g.locator('.cod-fila code').inner_text(); ok('código propio de la versión',cod.startswith(f'FR1-{let}-'),cod)
        g.click('.hecho button:has-text("Generar la ROM")'); g.wait_for_timeout(500); g.locator('button:has-text("Generar ROM y parche")').last.click(); g.wait_for_selector('a[download]',timeout=90000)
        t=g.locator('main').inner_text(); ok('nada sin aplicar','No se ha' not in t and 'no se aplic' not in t.lower(),[l for l in t.split('\n') if 'no se' in l.lower()][:4])
        with g.expect_download() as d: g.locator('a[download$=".gbc"]').click()
        f=f'/tmp/gs/ui_{v}.gbc'; d.value.save_as(f); r=open(f,'rb').read(); ok('ROM .gbc',len(r)==2097152 and zlib.crc32(r)!=zlib.crc32(open(f'/home/claude/roms/gs/{v}.gbc','rb').read()),d.value.suggested_filename)
        ok('sin errores',not errs,errs); c.close()
        # reabrir el resultado como base
        c=b.new_context(viewport={'width':390,'height':844}); g=c.new_page(); g.add_init_script(INIT); g.goto('http://localhost:4173/#hack'); g.wait_for_selector('.guardar input'); g.uncheck('.guardar input'); g.set_input_files('.hack input[type=file]',f); g.wait_for_selector('.teselas:visible',timeout=90000); ok('hack sobre hack: se abre',True); c.close()
    b.close()
print('fallos',mal); sys.exit(mal>0)
