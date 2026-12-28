# v1.53: Platino en la app: lista de entrenadores sin cambios falsos, inicial → rival, resumen de jefes, generar y releer
from playwright.sync_api import sync_playwright
ROM='/home/claude/roms/pt/platino_nointro.nds'; mal=0
def ok(c,t):
    global mal; print('OK ' if c else 'FALLO',t); mal+=not c
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1200,'height':900}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})")
    def abrir(rom):
        pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', rom); pg.wait_for_selector('.teselas', timeout=180000); pg.wait_for_timeout(500)
    ir=lambda n: (pg.click(f'.teselas:not(.seguir) .tesela:has(b:text-is("{n}"))'), pg.wait_for_timeout(700))
    vuelve=lambda: (pg.click('button.volver:has-text("Secciones")'), pg.wait_for_selector('.teselas'))
    abrir(ROM); ir('Entrenadores')
    c=pg.locator('.cab-ent:has-text("equipo cambiado")').all_inner_texts(); ok(not c,f'ningún equipo cambiado al empezar {c[:3]}')
    vuelve(); ir('Iniciales y regalos')
    li=pg.locator('ul.reg li:has-text("Inicial: Turtwig")'); i=li.locator('input').first; i.fill('Gible'); i.press('Tab'); pg.wait_for_timeout(2500)
    n=pg.locator('ul.reg small.ok').all_inner_texts(); ok(any('equipos del rival, León y Maya' in x for x in n),f'nota del rival {n}'); print(pg.locator('.cambios-n, a:has-text("cambios"), button:has-text("cambios")').all_inner_texts()[:2])
    vuelve(); ir('Resumen de jefes'); t=pg.inner_text('.hack'); ok('Gible' in t and 'Mundo Distorsión' in t,'resumen de jefes con Gible')
    ok(pg.locator('[role=radio]').first.inner_text()=='Gible','la primera variante del rival es Gible')
    vuelve(); pg.click('.gen-inicio'); pg.wait_for_timeout(600); pg.locator('button:has-text("Generar")').last.click(); pg.wait_for_selector('button:has-text("Descargar ROM"), a:has-text("Descargar ROM")',timeout=120000)
    print(pg.inner_text('.hack')[:900])
    with pg.expect_download(timeout=60000) as d: pg.locator('button:has-text("Descargar ROM"), a:has-text("Descargar ROM")').first.click()
    d.value.save_as('/tmp/t102.nds'); pg.close(); ctx=b.new_context(viewport={'width':390,'height':844}); pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script("new MutationObserver(()=>{const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"); abrir('/tmp/t102.nds'); ir('Iniciales y regalos'); v=[x.input_value() for x in pg.locator('ul.reg li').first.locator('input').all()]; ok(v and v[0]=='Gible',f'al reabrir la ROM: {v}')
    ok(not errs,f'sin errores {errs}'); b.close()
print('FALLOS',mal); raise SystemExit(mal)
