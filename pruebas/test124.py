# v1.67: Diamante y Perla 3.ª parte en la app: combates fijos, errantes, intercambios, nombres, exclusivos de la otra versión
from playwright.sync_api import sync_playwright
import os
P=os.environ.get('PUERTO','4173'); mal=0
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    def nueva(rom):
        pg=b.new_context(viewport={'width':360,'height':1400},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);}).observe(document,{childList:true,subtree:true})")
        pg.goto(f'http://localhost:{P}/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); (pg.wait_for_selector('.b-op,.tesela',timeout=90000,state='attached'),pg.wait_for_timeout(600),pg.locator('.b-op').count() and pg.locator('.b-op').last.click(),pg.wait_for_timeout(900),pg.locator('.tesela').count()==0 and pg.locator('button.volver').first.click(),pg.wait_for_selector('.tesela',timeout=9000,state='attached')); return pg
    def ir(pg,sec): pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent===t).click()",sec); pg.wait_for_timeout(900)
    def volver(pg): pg.locator('button.volver').first.click(); pg.wait_for_timeout(700)
    for q,leg,otra,ex in (('diamante','Dialga','Perla','Misdreavus'),('perla','Palkia','Diamante','Murkrow')):
        pg=nueva(f'/home/claude/roms/dp/{q}.nds'); T=pg.locator('.tesela b').all_inner_texts(); ok({'Combates fijos e intercambios','Sustituir'}<=set(T),f'{q}: secciones')
        ir(pg,'Combates fijos e intercambios'); pg.locator('details.mas-info summary').first.click(); t=pg.inner_text('section.hack'); ok('Mundo Distorsión' not in t and 'Errantes' in t and pg.locator('ul.reg li').count()==18,'18 y sin cosas de Platino')
        v=[i.input_value() for i in pg.locator('ul.reg li input').all() if i.is_visible()]; ok(leg in v,f'{leg} en la Columna Lanza')
        i=pg.locator('ul.reg li').first.locator('input').first; i.fill('Snorlax'); i.press('Tab'); pg.wait_for_timeout(1800); m=[x for x in pg.locator('ul.reg li input').all() if x.input_value()=='Mesprit'][0]; m.fill('Starly'); m.press('Tab'); pg.wait_for_timeout(1800)
        ok(pg.locator('ul.reg small.cambiado, ul.reg .cambiado').count()>=2,'se guardan'); a=pg.evaluate('document.documentElement.scrollWidth'); ok(a<=360,f'cabe ({a})'); volver(pg)
        ir(pg,'Pokémon salvajes'); d=pg.locator(f'details:has(summary:has-text("Pokémon de {otra}"))'); d.locator('summary').first.click(); tx=d.inner_text(); ok(ex in tx and 'Ruta 218' in tx,tx[:160]); d.locator('button.prim').click(); pg.wait_for_timeout(2500); print(d.inner_text()[-260:].replace('\n',' ')); volver(pg)
        ir(pg,'Sustituir'); ok('12 letras' in pg.inner_text('section.hack') or pg.locator('section.hack input').count()>0,'Sustituir se abre'); volver(pg)
        ir(pg,'Pokédex del hack'); t=pg.inner_text('section.hack'); ok('todavía no lee' not in t,'Pokédex del hack sin el aviso de datos que faltan'); print(t[:300].replace('\n',' ')); volver(pg)
        pg.click('.gen-inicio'); pg.wait_for_timeout(800); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('.verif b, .verif .error',timeout=120000); t=pg.locator('.verif').inner_text(); ok('coincide todo' in t,t[:90]); ok(pg.locator('.aviso-bloque:has-text("No se ha podido")').count()==0,'todo aplicado')
        with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
        d.value.save_as(f'/tmp/t124_{q}.nds'); pg=nueva(f'/tmp/t124_{q}.nds'); ir(pg,'Combates fijos e intercambios'); v=[i.input_value() for i in pg.locator('ul.reg li input').all()]; ok('Snorlax' in v and 'Starly' in v,'se vuelve a abrir igual'); pg.context.close()
    ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(mal)
