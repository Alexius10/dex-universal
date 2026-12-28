# v1.66: Diamante y Perla 2.ª parte en la app (iniciales, objetos, tiendas, MT, Nuzlocke), política de seguridad y archivos dañados
from playwright.sync_api import sync_playwright
import zipfile,struct,io
mal=0
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]; csp=[]
    def pagina():
        pg=b.new_context(viewport={'width':360,'height':1400},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:csp.append(m.text) if 'Content Security' in m.text else 0); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);}).observe(document,{childList:true,subtree:true})")
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); return pg
    def nueva(rom):
        pg=pagina(); pg.set_input_files('.hack input[type=file]',rom); (pg.wait_for_selector('.b-op,.tesela',timeout=90000,state='attached'),pg.wait_for_timeout(600),pg.locator('.b-op').count() and pg.locator('.b-op').last.click(),pg.wait_for_timeout(900),pg.locator('.tesela').count()==0 and pg.locator('button.volver').first.click(),pg.wait_for_selector('.tesela',timeout=9000,state='attached')); return pg
    def ir(pg,sec): pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent===t).click()",sec); pg.wait_for_timeout(900)
    def volver(pg): pg.locator('button.volver').first.click(); pg.wait_for_timeout(700)
    for q in ('diamante','perla'):
        pg=nueva(f'/home/claude/roms/dp/{q}.nds'); T=pg.locator('.tesela b').all_inner_texts(); ok({'Iniciales y regalos','Objetos y tiendas','MT','Nuzlocke'}<=set(T),f'{q}: secciones nuevas {T}')
        ir(pg,'Iniciales y regalos'); i=pg.locator('ul.reg li:has-text("Inicial: Turtwig") input').first; i.fill('Gible'); i.press('Tab'); pg.wait_for_timeout(2500)
        n=pg.locator('ul.reg small.ok').all_inner_texts(); ok(any('equipos del rival, León y Maya' in x for x in n),f'el rival cambia con el inicial {n}'); t=pg.inner_text('section.hack'); ok('Porygon' not in t and 'casa de Eevee nombra' in t,'texto de Diamante y Perla'); volver(pg)
        ir(pg,'MT'); i=pg.locator('.mtl li').first.locator('input').first; i.fill('Lanzallamas'); i.press('Tab'); pg.wait_for_timeout(2000); volver(pg)
        ir(pg,'Nuzlocke'); print(pg.locator('section.hack button').all_inner_texts()); 
        for x in pg.locator('section.hack button.prim, section.hack .boton.prim').all()[:1]: x.click(); pg.wait_for_timeout(2500)
        print(pg.inner_text('section.hack')[:500]); volver(pg)
        ir(pg,'Aleatorio')
        for c in pg.locator('section.hack input[type=checkbox]').all():
            if c.is_visible() and not c.is_checked(): c.check()
        pg.locator('button.prim').first.click(); pg.wait_for_timeout(5000); volver(pg)
        ir(pg,'Objetos y tiendas'); a=pg.evaluate('document.documentElement.scrollWidth'); ok(a<=360,f'cabe ({a})'); t=pg.inner_text('section.hack'); ok('482 objetos en los mapas (229 ocultos) · 25 tiendas' in t,'recuento'); volver(pg)
        pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=120000); t=pg.locator('.verif').inner_text(); ok('coincide todo' in t,t); ok(pg.locator('.aviso-bloque:has-text("No se ha podido")').count()==0,'todo aplicado')
        with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
        d.value.save_as(f'/tmp/t122_{q}.nds'); pg=nueva(f'/tmp/t122_{q}.nds'); ir(pg,'Iniciales y regalos'); ok(pg.locator('ul.reg li').count()==13,'se vuelve a abrir con los 13 regalos'); pg.context.close()
    ok(not csp,f'la política de seguridad no estorba a la app {csp[:2]}')
    # la página no puede mandar nada fuera
    pg=pagina(); r=pg.evaluate("""async()=>{const r={};try{await fetch('https://example.com/',{method:'POST',body:'rom',mode:'no-cors'});r.fetch='sale'}catch{r.fetch='bloqueado'}
      r.img=await new Promise(k=>{const i=new Image();document.addEventListener('securitypolicyviolation',e=>k('bloqueado'),{once:true});i.onload=()=>k('sale');i.src='https://example.com/x.png';setTimeout(()=>k('?'),3000)});
      const s=document.createElement('script');s.textContent='window.colado=1';document.head.append(s);r.script=window.colado?'sale':'bloqueado';return r}"""); ok(set(r.values())=={'bloqueado'},f'envíos y código ajenos: {r}')
    # archivos dañados: mensaje claro, sin colgarse
    rom=open('/home/claude/roms/dp/diamante.nds','rb').read(); L=[]
    x=bytearray(rom); f=struct.unpack_from('<I',x,0x40)[0]; x[f:f+0x8000]=b'\xff'*0x8000; L.append(('carpetas borradas',bytes(x),'d.nds')); x=bytearray(rom); x[0x100000:0x2000000]=bytes(0x1f00000); L.append(('mitad a cero',bytes(x),'d.nds'))
    z=io.BytesIO(); zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED).writestr('j.gba',bytes(300<<20)); w=bytearray(z.getvalue()); c=w.rfind(b'PK\x01\x02'); struct.pack_into('<I',w,c+24,1<<24); L.append(('zip que miente en el tamaño',bytes(w),'b.zip'))
    z=io.BytesIO(); zipfile.ZipFile(z,'w').writestr('j.nds',bytes(w[:200000])); L.append(('zip dentro de zip',z.getvalue(),'c.zip'))
    for n,dat,nom in L:
        open('/tmp/t122_'+nom,'wb').write(dat); pg=pagina(); pg.set_input_files('.hack input[type=file]','/tmp/t122_'+nom); pg.wait_for_selector('.error, .aviso-bloque, .fallo, [role=alert]',timeout=60000); t=pg.locator('.error, .aviso-bloque, .fallo, [role=alert]').first.inner_text(); ok('dañad' in t or 'falta un archivo' in t or 'otro .zip' in t,f'{n}: {t[:170]}'); pg.context.close()
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(mal)
