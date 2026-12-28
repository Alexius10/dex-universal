# v1.45: flujo real con errores: recarga, dos pestañas, sin conexión, actualización, zip, atrás, doble clic, nombre raro, sin almacenamiento, ROM equivocada al generar
import zipfile,os,re,shutil,subprocess,time,threading,http.server,functools
from playwright.sync_api import sync_playwright
A='/home/claude/roms/am/Pokemon - Edicion Amarilla - Edicion Especial Pikachu (Spain) (GBC,SGB Enhanced).gb'; R='/home/claude/roms/rs/rubi.gba'; C='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
Z='/tmp/malos_zip'; os.makedirs(Z,exist_ok=True)
with zipfile.ZipFile(Z+'/uno.zip','w',zipfile.ZIP_DEFLATED) as z: z.write(C,'carpeta/Cristal ñ.gbc'); z.writestr('leeme.txt','x'); z.writestr('__MACOSX/carpeta/._Cristal.gbc','x')
with zipfile.ZipFile(Z+'/dos.zip','w',zipfile.ZIP_STORED) as z: z.write(C,'a.gbc'); z.write(A,'b.gb')
with zipfile.ZipFile(Z+'/nada.zip','w') as z: z.writestr('leeme.txt','x')
d=open(Z+'/uno.zip','rb').read(); open(Z+'/roto.zip','wb').write(d[:-900000]); b=bytearray(d); b[400000:400100]=bytes(100); open(Z+'/danado.zip','wb').write(b)
S='/tmp/sitio'; shutil.rmtree(S,ignore_errors=True); shutil.copytree('/home/claude/dex-universal/app/dist',S)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def end_headers(self): self.send_header('Cache-Control','no-cache'); super().end_headers()
H.extensions_map['.js']='text/javascript'
srv=http.server.ThreadingHTTPServer(('127.0.0.1',4199),functools.partial(H,directory=S)); threading.Thread(target=srv.serve_forever,daemon=True).start()
U='http://localhost:4199/'; malos=0
def ok(n,c,x=''):
    global malos; malos+=not c; print(('OK  ' if c else 'MAL ')+n,x,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def nuevo(**k):
        c=b.new_context(viewport={'width':390,'height':844},accept_downloads=True,**k); g=c.new_page(); g.errs=[]; g.on('pageerror',lambda e:g.errs.append(str(e)[:200])); return c,g
    def cargar(g,f,sel='.bienv,.teselas,.error'):
        g.set_input_files('.hack input[type=file]',f); g.wait_for_selector(sel,timeout=90000); g.wait_for_timeout(300)
        e=g.locator('p.error'); return e.first.inner_text() if e.count() else ''
    def fuera(g):
        for _ in range(3):
            if g.locator('.bienv .b-op:not(.oscura)').count(): g.locator('.bienv .b-op:not(.oscura)').first.click(); g.wait_for_timeout(500)
    c,g=nuevo(); g.goto(U+'#hack'); g.wait_for_selector('.hack')
    for f in ('dos','nada','roto','danado'):
        e=cargar(g,f'{Z}/{f}.zip','p.error'); ok('zip '+f,bool(e),e); g.reload(); g.wait_for_selector('.hack')
    g.fill('.hack input[placeholder="Mi hack"]','Mi "súper" hack <b>x</b> / ñandú 🔥 con un nombre larguísimo que no cabe en ningún sitio')
    e=cargar(g,Z+'/uno.zip'); ok('zip con Cristal',e=='',e); fuera(g); g.wait_for_selector('.teselas')
    ok('nombre raro no rompe',g.evaluate('document.documentElement.scrollWidth')<=390); ok('sello verificada',g.locator('.sello.ok').count()==1)
    g.screenshot(path='/tmp/flujo_nombre.png')
    # generar con la ROM guardada, tras recargar
    g.wait_for_timeout(1500); g.reload(); g.wait_for_selector('.teselas'); g.locator('.gen-inicio').click(); g.wait_for_timeout(500)
    bt=g.locator('button:has-text("Generar ROM y parche")').last; bt.dblclick(); g.wait_for_selector('a[download]',timeout=60000)
    n=g.locator('a[download]').first.get_attribute('download'); ok('genera tras recargar y doble clic',True,n)
    g.evaluate("location.reload()"); g.wait_for_selector('.hack')
    # sin conexión (service worker listo)
    g.wait_for_timeout(2500); c.set_offline(True); g.reload(); 
    try: g.wait_for_selector('button.volver',timeout=15000); ok('abre sin conexión',True)
    except Exception as x: ok('abre sin conexión',False)
    f=g.evaluate("document.fonts.load(\"20px 'Fragua Pixel'\").then(l=>l.length)"); ok('letra sin conexión',f==1)
    g.locator('button:has-text("Generar ROM y parche")').last.click()
    try: g.wait_for_selector('a[download]',timeout=60000); ok('genera sin conexión',True)
    except Exception: ok('genera sin conexión',False)
    c.set_offline(False)
    # dos pestañas
    h=c.new_page(); h.errs=[]; h.on('pageerror',lambda e:h.errs.append(str(e))); h.goto(U+'#hack'); h.wait_for_selector('.teselas'); g.click('button.volver'); g.wait_for_selector('.teselas')
    g.locator('.tesela:has(b:text-is("Mejoras del juego"))').click(); g.wait_for_timeout(600); g.locator('main input[type=checkbox]').first.click(); g.wait_for_timeout(1500)
    ap=g.locator('main button:has-text("Aplicar"), main button:has-text("Guardar")')
    if ap.count(): ap.first.click(); g.wait_for_timeout(1500)
    t=h.locator('.cifras').inner_text(); ok('la otra pestaña se entera',not re.match(r'0\s*cambios\s*0\s*mejoras',t),repr(t)+' | '+' '.join(h.locator('[role=status]').all_inner_texts()))
    # versión nueva: no recarga sola y avisa
    g.evaluate('window.marca=1'); s=open(S+'/sw.js').read(); open(S+'/sw.js','w').write(s+'\n//2'); g.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update())"); 
    try: g.wait_for_selector('text=Hay una versión nueva',timeout=15000); ok('avisa de versión nueva sin recargar',g.evaluate('window.marca')==1); g.screenshot(path='/tmp/flujo_nueva.png'); g.locator('.fijo .prim').click(); g.wait_for_timeout(3000); g.wait_for_selector('.hack'); ok('actualiza al pulsar',g.evaluate('window.marca===undefined'))
    except Exception as x: ok('avisa de versión nueva',False,str(x)[:200])
    ok('sin errores JS',not g.errs and not h.errs,g.errs+h.errs)
    # fallo inesperado: aviso con informe
    g.evaluate("setTimeout(()=>{throw new Error('prueba de fallo')},0)"); g.wait_for_timeout(400); ok('aviso de fallo',g.locator('text=Algo ha fallado').count()==1); g.click('text=Ver el informe'); g.screenshot(path='/tmp/flujo_fallo.png'); c.close()
    # ROM equivocada al generar (sin guardar)
    c,g=nuevo(); g.goto(U+'#hack'); g.wait_for_selector('.hack'); g.uncheck('.guardar input'); cargar(g,A); fuera(g); g.reload(); g.wait_for_selector('.gen-inicio'); g.locator('.gen-inicio').click(); g.wait_for_timeout(400)
    g.set_input_files('main input[type=file]',C); g.wait_for_selector('p.error',timeout=20000); ok('ROM equivocada al generar',True,g.locator('p.error').first.inner_text())
    g.set_input_files('main input[type=file]',A); g.wait_for_selector('a[download]',timeout=60000); ok('y con la buena genera',True); c.close()
    # atrás del móvil desde una sección
    c,g=nuevo(); g.goto('about:blank'); g.goto(U+'#hack'); g.wait_for_selector('.hack'); g.uncheck('.guardar input'); cargar(g,C); fuera(g); g.locator('.tesela b:text-is("Entrenadores")').first.click(); g.wait_for_timeout(500)
    atras=lambda:(g.evaluate('setTimeout(()=>history.back(),0)'),g.wait_for_timeout(700))
    h1=lambda:' '.join(g.locator('main h1, main h2').all_inner_texts())[:80]
    atras(); ok('atrás vuelve al inicio del hack',g.locator('.teselas').count()>0,g.url)
    g.locator('.tesela b:text-is("Entrenadores")').first.click(); g.wait_for_timeout(300); s1=h1(); g.wait_for_timeout(800); print(g.evaluate('JSON.stringify(history.state)'),s1); g.reload(); g.wait_for_timeout(3000); g.screenshot(path='/tmp/x.png'); print(g.evaluate('JSON.stringify(history.state)')); g.wait_for_selector('button.volver'); ok('al recargar sigue en la sección',h1()==s1,h1())
    g.click('nav.tabs button:has-text("Pokédex")'); g.wait_for_timeout(600); g.locator('.lista button').nth(3).click(); g.wait_for_timeout(500); g.locator('.enlace').first.click(); g.wait_for_timeout(500)
    ok('dos fichas',g.locator('button.volver').count()==1); atras(); atras(); ok('atrás x2: lista',g.locator('.lista button').count()>5); atras(); ok('atrás x3: la sección del hack',h1()==s1,h1())
    g.click('button.volver:has-text("Secciones")'); g.wait_for_timeout(500); ok('botón Secciones',g.locator('.teselas').count()>0)
    g.locator('.tesela b:text-is("Aleatorio")').first.click(); g.wait_for_timeout(300); g.click('nav.tabs button:has-text("Hack")'); g.wait_for_timeout(500); ok('pestaña Hack vuelve al inicio',g.locator('.teselas').count()>0)
    g.click('nav.tabs button:has-text("Pokédex")'); g.wait_for_timeout(500); g.locator('.lista button').nth(3).click(); g.wait_for_timeout(400); g.click('nav.tabs button:has-text("Juegos")'); g.wait_for_timeout(400); atras(); ok('atrás no se queda en una ficha cerrada',g.locator('.lista button').count()>5,g.url)
    ok('sin errores JS atrás',not g.errs,g.errs); c.close()
    # sin almacenamiento (IndexedDB bloqueado, como algunos modos privados)
    c,g=nuevo(); g.add_init_script("Object.defineProperty(window,'indexedDB',{get(){return {open(){throw new Error('bloqueado')}}}}); Object.defineProperty(window,'localStorage',{get(){throw new Error('bloqueado')}});")
    g.goto(U+'#hack'); g.wait_for_selector('.hack'); e=cargar(g,A); fuera(g); ok('sin almacenamiento: se puede usar y avisa',g.locator('.teselas').count()>0 and g.locator('text=no deja guardar').count()==1,e+' | '+' '.join(g.locator('.aviso').all_inner_texts())[:300]); ok('sin errores JS privados',not g.errs,g.errs); g.screenshot(path='/tmp/flujo_privado.png'); c.close()
    b.close()
print('FALLOS',malos); srv.shutdown(); raise SystemExit(malos>0)
