# v2.10: cambiar de partida mientras se organiza una caja que la otra no tiene, o con un formulario abierto. Si el archivo no vale, todo queda como estaba. uso: cambio210.py
import os; from playwright.sync_api import sync_playwright
D='/home/claude/partidas/'; mal=0; URL=os.environ.get('URL','http://localhost:4173')
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=b.new_context(viewport={'width':360,'height':1300}).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:d.accept())
    pg.goto(URL+'/#partida'); C='label:has-text("Cargar partida") input'; pg.wait_for_selector(C,state='attached'); pg.set_input_files(C,D+'negro.sav'); pg.wait_for_selector('.tarjeta-ent'); pg.wait_for_timeout(600); open('/tmp/mala.sav','wb').write(b'x'*131072)
    M='.archivo:has-text("Partida") label:has-text("Cambiar") input >> nth=-1'; N={'platino-usuario':18,'esmeralda':14,'negro':24,'rubi':14,'negro2':24,'heartgold':18}
    for g,n in N.items():
        pg.click('button:has-text("Organizar")'); pg.wait_for_selector('.organizar'); k=pg.locator('.cab-org option').count()-1; pg.select_option('.cab-org select',str(k))
        pg.set_input_files(M,'/tmp/mala.sav'); pg.wait_for_timeout(500); ok(pg.locator('.organizar').count()==1 and pg.locator('.cab-org select').input_value()==str(k) and 'No se puede editar' in pg.locator('.archivos').inner_text(),'archivo malo: sigue en la caja %d'%(k+1))
        pg.set_input_files(M,D+g+'.sav'); pg.wait_for_timeout(2500); ok(pg.locator('.caja-fallo').count()==0 and pg.locator('.tarjeta-ent').count()==1 and pg.locator('[aria-label="Caja"] option').count()==n and g+'.sav' in pg.locator('.archivos').inner_text(),'%s con %d cajas'%(g,n))
        for q in ['Crear Pokémon','Llenar cajas']: # con un formulario abierto
            pg.click('button:has-text("%s")'%q); pg.wait_for_selector('form.editor'); pg.set_input_files(M,D+g+'.sav'); pg.wait_for_timeout(700); ok(pg.locator('form.editor').count()==0 and pg.locator('.tarjeta-ent').count()==1,'se cierra '+q)
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(1 if mal else 0)
