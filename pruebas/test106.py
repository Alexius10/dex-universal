# v1.55: Platino en la app: cambiar una MT, un tutor y su precio; generar y releer
from playwright.sync_api import sync_playwright
mal=0
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
    def nueva(rom):
        pg=b.new_context(viewport={'width':390,'height':1300},accept_downloads=True).new_page(); pg.on('pageerror',lambda e:errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); pg.wait_for_selector('.teselas', timeout=90000); pg.wait_for_timeout(500); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("MT y tutores"))'); pg.wait_for_timeout(900); return pg
    pg=nueva('/home/claude/roms/pt/platino_nointro.nds'); ok(pg.locator('.hack h3').all_inner_texts()[:4]==['MT','Tutor de la Ruta 212','Tutor de la Zona Sobrevivir','Tutor de Ciudad Puntaneva'],str(pg.locator('.hack h3').all_inner_texts()))
    m=pg.locator('[aria-label="Movimiento de MT01"]'); m.fill('Hoja Aguda'); m.press('Tab'); pg.wait_for_timeout(1500); t=pg.locator('[aria-label="Movimiento de Tutor 1"]'); t.fill('Lluevehojas'); t.press('Tab'); pg.wait_for_timeout(1500)
    pr=pg.locator('[aria-label="Precio de Tutor 1 en partes"] input'); [ (pr.nth(k).fill(str(v))) for k,v in enumerate((1,0,3,0))]; pr.nth(3).press('Tab'); pg.wait_for_timeout(1500); ok(pg.locator('small.error').count()==0,'sin errores al guardar'); pg.locator('h3:has-text("Ruta 212")').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/t106.png')
    pr.nth(0).fill('0'); pr.nth(2).fill('0'); pr.nth(2).press('Tab'); pg.wait_for_timeout(1500); ok('al menos una parte' in ' '.join(pg.locator('small.error').all_inner_texts()),'precio cero avisa'); pr.nth(0).fill('1'); pr.nth(2).fill('3'); pr.nth(2).press('Tab'); pg.wait_for_timeout(1500)
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_selector('.teselas'); pg.click('.gen-inicio'); pg.wait_for_timeout(600); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('a:has-text("Descargar ROM")',timeout=90000)
    with pg.expect_download() as d: pg.click('a:has-text("Descargar ROM")')
    d.value.save_as('/tmp/t106.nds'); pg.close(); pg=nueva('/tmp/t106.nds'); v=[pg.locator(f'[aria-label="Movimiento de {x}"]').input_value() for x in ('MT01','Tutor 1')]+[x.input_value() for x in pg.locator('[aria-label="Precio de Tutor 1 en partes"] input').all()]; ok(v==['Hoja Aguda','Lluevehojas','1','0','3','0'],str(v)); ok(not errs,str(errs)); b.close()
print('FALLOS',mal); raise SystemExit(mal)
