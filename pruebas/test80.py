# v1.25: Hack rápido en FR/VH con las mejoras del juego: todas menos dobles, código, generar y releer
from playwright.sync_api import sync_playwright
import sys
ROM=sys.argv[1] if len(sys.argv)>1 else "/home/claude/roms/fr/pkrofu.gba"
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
def cargar(pg, rom):
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', rom); pg.wait_for_selector('.teselas', timeout=180000)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    cargar(pg, ROM)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))'); pg.wait_for_timeout(500)
    f=pg.locator('fieldset:has(legend:has-text("Mejoras del juego")) input[type=checkbox]')
    print('mejoras:', f.count(), 'marcadas', sum(1 for i in range(f.count()) if f.nth(i).is_checked()))
    pg.uncheck('label:has-text("Combates dobles solo con 2") input')
    pg.fill('input[aria-label="Semilla del hack rápido"]', '1234')
    pg.click('button:has-text("Aplicar todo")'); pg.wait_for_selector('.hecho', timeout=180000)
    print('hecho:', [t for t in pg.locator('.hecho li').all_inner_texts() if 'Mejoras' in t])
    cod=pg.locator('.hr-cod-final code').inner_text(); print('código:', cod)
    pg.click('.hecho button:has-text("Generar la ROM")'); pg.wait_for_timeout(500)
    pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=300000)
    print('no aplicado:', pg.locator('.aviso-bloque').all_inner_texts())
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/v125.gba')
    ctx2=b.new_context(viewport={'width':390,'height':844}); pg2=ctx2.new_page(); pg2.on('pageerror', lambda e: errs.append(str(e))); pg2.add_init_script(INIT)
    cargar(pg2, '/tmp/v125.gba')
    pg2.click('.teselas:not(.seguir) .tesela:has(b:text-is("Mejoras del juego"))'); pg2.wait_for_timeout(400)
    ch=pg2.locator('label.op input[type=checkbox]'); print('releídas:', [pg2.locator('label.op b').nth(i).inner_text() for i in range(ch.count()) if ch.nth(i).is_checked()])
    ctx3=b.new_context(viewport={'width':390,'height':844}); pg3=ctx3.new_page(); pg3.on('pageerror', lambda e: errs.append(str(e))); pg3.add_init_script(INIT)
    cargar(pg3, ROM)
    pg3.click('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))'); pg3.wait_for_timeout(400)
    pg3.click('summary:has-text("¿Tienes un código")'); pg3.fill('#hr-cod', cod); pg3.click('button:has-text("Usar código")'); pg3.wait_for_timeout(400)
    print('dobles desmarcado por código:', not pg3.locator('label:has-text("Combates dobles solo con 2") input').is_checked(), pg3.locator('label:has-text("Tickets de evento") input').is_checked())
    print('ERR', errs); b.close()
