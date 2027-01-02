# v2.06: organizar, más datos y .pk5 en la app. uso: ui206.py partida.sav salida.sav [partida de otro juego]
import sys,os,re
from playwright.sync_api import sync_playwright
SAV,SAL=sys.argv[1:3]; OTRA=sys.argv[3] if len(sys.argv)>3 else None; mal=0; URL=os.environ.get('URL','http://localhost:4173'); T=os.environ.get('FOTOS','/tmp')
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]; pg=b.new_context(viewport={'width':360,'height':1300},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL+'/#partida'); C='label:has-text("Cargar partida") input'; pg.wait_for_selector(C,state='attached'); pg.set_input_files(C,SAV); pg.wait_for_selector('.tarjeta-ent'); pg.wait_for_timeout(600)
    av=pg.locator('.archivos .aviso').inner_text(); ok('se ha cambiado a los datos oficiales' in av,av)
    cabe=lambda t:ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),t+' cabe en 360 px')
    cam=lambda:int(pg.locator('.barra-cambios b').inner_text()) if pg.locator('.barra-cambios').count() else 0
    E=lambda:[x.get_attribute('aria-label') for x in pg.locator('.huecos >> nth=0').locator('.hueco').all()]; Cj=lambda:[x.get_attribute('aria-label') for x in pg.locator('.huecos.caja .hueco').all()]
    pg.click('button:has-text("Organizar")'); pg.wait_for_selector('.organizar'); pg.select_option('.cab-org select','15'); cabe('organizar'); e0=E(); print(e0); n=sum('vacío' not in x for x in e0)
    eq=pg.locator('.huecos >> nth=0').locator('.hueco'); cj=pg.locator('.huecos.caja .hueco')
    eq.nth(1).click(); pg.wait_for_selector('.sel-pk'); pg.screenshot(path=T+'/o1.png',full_page=True); cj.nth(4).click(); pg.wait_for_timeout(300)
    ok(sum('vacío' not in x for x in E())==n-1 and e0[1].split(',')[0] in Cj()[4],'del equipo a la caja 16'); ok(cam()==1,'un cambio')
    cj.nth(4).click(); eq.nth(0).click(); pg.wait_for_timeout(300); ok(E()[0].split(',')[0]==e0[1].split(',')[0] and e0[0].split(',')[0] in Cj()[4],'intercambio caja y equipo'); ok(cam()==2,'dos cambios')
    cj.nth(4).click(); pg.click('button:has-text("Duplicar")'); pg.wait_for_timeout(300); ok(sum('vacío' not in x for x in Cj())==2,'duplicar')
    cj.nth(4).click()
    with pg.expect_download() as d: pg.click('button:has-text("Guardar en archivo")')
    pk=T+'/'+d.value.suggested_filename; d.value.save_as(pk); ok(re.search(r'\.pk[45]$',pk) and os.path.getsize(pk)==136,d.value.suggested_filename)
    pg.click('button:has-text("Soltar")'); pg.wait_for_timeout(300); ok(sum('vacío' not in x for x in Cj())==1,'soltar'); pg.click('button:has-text("Deshacer")'); pg.wait_for_timeout(300); ok(sum('vacío' not in x for x in Cj())==2,'deshacer')
    M='label:has-text("Meter Pokémon") input'; open(T+'/malo.pk5','wb').write(b'x'*136); pg.set_input_files(M,[pk,T+'/malo.pk5',pk]); pg.wait_for_selector('.organizar .error'); er=pg.locator('.organizar .error').inner_text(); ok('2 dentro' in er and 'malo.pk5' in er,er); ok(sum('vacío' not in x for x in Cj())==4,'metidos dos')
    pg.click('button:has-text("Cambiar nombre")'); pg.fill('[aria-label="Nombre de la caja"]','Prueba'); pg.click('.organizar form button'); pg.wait_for_timeout(300); ok('Prueba (4)' in pg.locator('.cab-org option').all_inner_texts(),'nombre de la caja')
    while sum('vacío' not in x for x in E())>1: eq.nth(1).click(); pg.click('button:has-text("Soltar")'); pg.wait_for_timeout(150)
    eq.nth(0).click(); pg.click('button:has-text("Soltar")'); pg.wait_for_selector('.organizar .error'); ok('al menos un Pokémon' in pg.locator('.organizar .error').inner_text(),'no deja el equipo vacío')
    cj.nth(4).click() if False else None
    # más datos
    pg.click('button:has-text("Ver ficha")'); pg.wait_for_selector('article.ficha'); pg.click('button:has-text("Editar")'); pg.wait_for_selector('.editor'); pg.click('summary:has-text("Más datos")'); pg.wait_for_timeout(300); cabe('más datos'); pg.screenshot(path=T+'/o2.png',full_page=True)
    va=pg.locator('article.ficha h1').inner_text(); D='details.mas '; pg.select_option(D+'label:has-text("Poké Ball") select','11'); NB=pg.locator(D+'label:has-text("Poké Ball") select option:checked').inner_text(); pg.select_option('.editor label:has-text("Naturaleza") select','3'); pg.fill(D+'label:has-text("Amistad") input','255'); pg.select_option(D+'label:has-text("Pokérus") select','si'); pg.locator(D+'.fila2 >> nth=1').locator('select').first.select_option('3'); pg.fill(D+'label:has-text("Nombre") input','Otro'); pg.fill(D+'label:has-text("N.º de ID") input','12345')
    pg.click('.editor button.prim'); pg.wait_for_timeout(500); f=pg.locator('article.ficha').inner_text(); ok(NB in f and 'Firme' in f and 'con Pokérus' in f and 'Otro' in f and '12345' in f and '255' in f and 'PP +3' in f,'más datos puestos: '+f[:420].replace('\n',' | ')); ok(('★' in va)==('★' in pg.locator('article.ficha h1').inner_text()),'no cambia lo de variocolor')
    pg.click('button:has-text("Editar")'); pg.wait_for_selector('.editor'); pg.click('summary:has-text("Más datos")'); pg.click('button:has-text("Ponerme a mí")'); pg.click('.editor button.prim'); pg.wait_for_timeout(400); ok('Otro' not in pg.locator('article.ficha').inner_text(),'ponerme a mí')
    pg.screenshot(path=T+'/o3.png',full_page=True); pg.evaluate("history.back()"); pg.wait_for_selector('.organizar'); ok('Prueba' in pg.locator('.cab-org select option:checked').inner_text(),'al volver, misma caja y organizando')
    with pg.expect_download() as d: pg.click('button:has-text("Descargar .sav")')
    d.value.save_as(SAL); ok(os.path.getsize(SAL)==os.path.getsize(SAV),'descargada')
    if OTRA:
        pg.set_input_files('.archivo:has-text("Partida") label:has-text("Cambiar") input >> nth=-1',OTRA); pg.wait_for_timeout(2500); av=pg.locator('.archivos .aviso').inner_text(); ok('se ha cambiado' in av,av); ok(cam()==0,'sin cambios'); pg.click('button:has-text("Organizar")'); pg.select_option('.cab-org select','13'); pg.set_input_files(M,pk); pg.wait_for_timeout(500); igual=pg.locator('.organizar label:has-text("Meter")').inner_text().strip().rstrip(')').endswith(pk[-3:]); n1=sum('vacío' not in x for x in Cj()); ok(n1==1 if igual else n1==0 and 'otra generación' in pg.locator('.organizar .error').inner_text(),'el archivo '+('entra' if igual else 'de otra generación no entra')+' en la otra partida')
        pg.goto(URL+'/#juegos'); pg.wait_for_timeout(300)
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
