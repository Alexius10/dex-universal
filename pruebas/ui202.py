# v2.02: legendarios por grupos, MT con cualquier movimiento y tiendas al azar, en la app. uso: ui202.py
import os
from playwright.sync_api import sync_playwright
mal=0; URL=os.environ.get('URL','http://localhost:4173'); ROM='/home/claude/roms/em/ind-pes.gba'
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    pg=b.new_context(viewport={'width':360,'height':1500},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL+'/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',ROM); pg.wait_for_selector('.b-op',timeout=120000); txt=lambda:pg.locator('section.hack').inner_text()
    pg.click('.b-op:has-text("Jugar ya")'); pg.wait_for_selector('.hr-paso'); H=lambda t:pg.locator(f'.hr-paso label.chk:has(span:text-matches("^{t}")) input').first
    ok(pg.locator('.leg-grupos').count()==0,'sin Pokémon al azar no se ofrecen legendarios'); H('Pokémon salvajes').check(); ok(pg.locator('.leg-grupos').count()==1,'con salvajes, sí'); s=pg.locator('.leg-grupos').inner_text(); ok('Articuno' in s and 'Mewtwo' in s and 'Mew,' in s and 'Dialga' not in s,'ejemplos del juego: '+s.replace('\n',' | ')[:300])
    H('Legendarios menores').check(); H('Tiendas').check(); H('Conservar lo básico'); ok(H('Conservar lo básico').is_checked(),'lo básico se conserva de serie'); H('Qué enseña cada MT').check(); H('Cualquier movimiento').check()
    pg.screenshot(path='/tmp/u202_hr.png',full_page=True); ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),'cabe en 360 px')
    pg.click('button:has-text("Aplicar todo")'); pg.wait_for_timeout(5000); ok(pg.locator('text=¿Quitar los cambios').count()==0,'no pregunta por cambios a mano que no hay'); pg.wait_for_selector('.hecho, p.error',timeout=20000); s=txt(); ok('tiendas' in s.lower() and 'legendarios menores' in s.lower() and 'cualquier movimiento' in s.lower(),'resumen'); cod=[w for w in s.split() if w.startswith('FR1-E')]; ok(bool(cod),'código '+str(cod))
    def ir(t):
        pg.goto(URL+'/#hack'); 
    pg.click('.hecho button:has-text("Generar la ROM")'); pg.wait_for_timeout(700); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=240000); s=pg.locator('.verif').first.inner_text(); ok('coincide todo' in s,'verificada: '+s[:160].replace('\n',' '))
    ok('Legendarios como salvajes' not in txt(),'sin aviso por los legendarios que se han elegido')
    pg.click('button:has-text("Secciones"), a:has-text("Secciones")'); pg.wait_for_timeout(500); A=lambda t:pg.locator(f'.azar label.chk:has(span:text-matches("^{t}")) input').first
    def tiendas():
        (pg.locator('button:has-text("Secciones"), a:has-text("Secciones")').count() and pg.locator('button:has-text("Secciones"), a:has-text("Secciones")').first.click()); pg.wait_for_timeout(400); pg.screenshot(path='/tmp/u202_x.png'); pg.click('button:has-text("A mano"), [role=tab]:has-text("A mano")'); pg.wait_for_timeout(200); pg.locator('.b-op:has-text("Objetos y tiendas"), button:has-text("Objetos y tiendas")').first.click(); pg.wait_for_timeout(400); pg.click('[role=tab]:has-text("Tiendas")'); pg.wait_for_timeout(400); t=txt()
        pg.click('button:has-text("Secciones"), a:has-text("Secciones")'); pg.wait_for_timeout(300); pg.click('button:has-text("Rápido")'); pg.wait_for_timeout(200); return t
    import re; rep=lambda t:len(re.findall(r'(?<!Súper)(?<!Super)(?<!Máx)\bRepelente\b(?! Máx)',t))
    t1=tiendas(); ok(len(t1)>800 and rep(t1)==0,f'tiendas al azar, sin Repelente ({rep(t1)}, {len(t1)})')
    [x for x in pg.locator('button:visible').all() if x.inner_text().strip().startswith('Aleatorio')][0].click(); pg.wait_for_selector('.azar'); ok(A('Tiendas').is_checked() and A('Cualquier movimiento').is_checked() and A('Legendarios menores').is_checked() and not A('Singulares').is_checked(),'el Aleatorio recuerda lo marcado')
    A('Combates fijos').check(); A('Legendarios en sus combates').uncheck(); pg.screenshot(path='/tmp/u202_az.png',full_page=True); ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),'Aleatorio a 360 px')
    pg.click('button:has-text("Actualizar aleatorio")'); pg.wait_for_selector('.azar .ok, .azar .error',timeout=60000); ok('Hecho' in pg.locator('.azar').inner_text(),'actualizado'); ok(pg.locator('.resortear button:has-text("Tiendas")').count()==1,'«Sortear otra vez» tiene Tiendas'); pg.click('.resortear button:has-text("Tiendas")'); pg.wait_for_timeout(2500); t2=tiendas(); ok(t2!=t1 and rep(t2)==0,'sortear otra vez cambia las tiendas')
    [x for x in pg.locator('button:visible').all() if x.inner_text().strip().startswith('Aleatorio')][0].click(); pg.wait_for_selector('.azar'); ok(not A('Legendarios en sus combates').is_checked(),'recuerda los combates fijos'); A('Tiendas').uncheck(); pg.click('button:has-text("Actualizar aleatorio")'); pg.wait_for_selector('.azar .ok, .azar .error',timeout=60000); pg.wait_for_timeout(500); t3=tiendas(); ok(t3!=t2 and rep(t3)==0,f'sin tiendas al azar, el Repelente sigue sin venderse ({rep(t3)})')
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
