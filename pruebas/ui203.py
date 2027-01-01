# v2.03: probabilidad de variocolor en la app: Hack rápido, código, Mejoras del juego, lista de cambios y ROM comprobada. uso: ui203.py [cristal|esmeralda|negro]
import os,sys
from playwright.sync_api import sync_playwright
J=sys.argv[1] if len(sys.argv)>1 else 'cristal'; ROM={'cristal':'/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc','esmeralda':'/home/claude/roms/em/ind-pes.gba','negro':'/home/claude/roms/ds/nb/negro.nds'}[J]
mal=0; URL=os.environ.get('URL','http://localhost:4173')
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]; pg=b.new_context(viewport={'width':360,'height':1500},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL+'/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',ROM); pg.wait_for_selector('.b-op',timeout=180000); txt=lambda:pg.locator('section.hack').inner_text()
    cabe=lambda t:ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),t+' cabe en 360 px'); S='.vario select'
    pg.click('.b-op:has-text("Jugar ya")'); pg.wait_for_selector('.hr-paso'); ok(pg.input_value(S)=='','de serie, la del juego'); ok(pg.locator(S+' option').count()==14,'14 opciones'); pg.select_option(S,'64'); pg.locator('.vario').screenshot(path=f'/tmp/u203_{J}_hr.png'); cabe('Hack rápido')
    pg.click('button:has-text("Aplicar todo")'); pg.wait_for_selector('.hecho, p.error',timeout=90000); t=pg.locator('.hecho').inner_text(); ok('variocolor, 1 de cada 64' in t,'resumen: '+t[:300].replace('\n',' | '))
    import re; c=re.search(r'FR1-[\w.-]+',txt()); ok(c is not None,'código '+(c[0] if c else ''))
    def ir(t): pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent.startsWith(t)).click()",t); pg.wait_for_timeout(900)
    def generar(q):
        pg.locator('button:has-text("Generar la ROM"), button:has-text("Generar")').first.click(); pg.wait_for_timeout(700); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=300000); s=pg.locator('.verif').inner_text(); ok('no ' not in s.lower()[:60] and pg.locator('.verif .error').count()==0,q+': '+s[:120].replace('\n',' ')); return txt()
    t=generar('comprobada'); ok('Variocolor: 1 de cada 64' in t,'en la lista de lo escrito')
    pg.click('button:has-text("Secciones"), a:has-text("Secciones")'); pg.wait_for_timeout(400); ir('Mejoras del juego'); pg.wait_for_selector(S); ok(pg.input_value(S)=='64','Mejoras del juego lo enseña'); pg.select_option(S,'1'); pg.wait_for_timeout(900); ok(pg.input_value(S)=='1','cambiado a todos'); pg.locator('.vario').screenshot(path=f'/tmp/u203_{J}_mj.png'); cabe('Mejoras del juego')
    v=pg.locator('.vario').inner_text(); ok(('Guardería' in v)==(J=='cristal') and ('nunca variocolor' in v)==(J=='negro'),'texto propio del juego')
    pg.select_option(S,''); pg.wait_for_timeout(900); ok(pg.input_value(S)=='','se puede quitar'); pg.select_option(S,'4'); pg.wait_for_timeout(900)
    pg.click('button:has-text("Secciones"), a:has-text("Secciones")'); pg.wait_for_timeout(400); ir('Cambios'); ok('Variocolor: 1 de cada 4' in txt(),'en Cambios')
    if c: 
        pg.click('button:has-text("Secciones"), a:has-text("Secciones")'); pg.wait_for_timeout(400); ir('Hack rápido'); pg.wait_for_selector('.hr-paso'); pg.select_option(S,''); pg.evaluate("document.querySelector('#hr-cod').closest('details')?.setAttribute('open','')"); i=pg.locator('#hr-cod'); i.fill(c[0]); pg.locator('button:has-text("Usar código")').first.click(); pg.wait_for_timeout(600); ok(pg.input_value(S)=='64','el código trae la probabilidad')
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
