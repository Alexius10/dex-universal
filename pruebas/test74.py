# v1.09: Pokémon de la otra versión (Rojo Fuego ↔ Verde Hoja): las dos versiones, idempotente, generar y releer
from playwright.sync_api import sync_playwright
import subprocess, sys
ROM=sys.argv[1] if len(sys.argv)>1 else '/home/claude/roms/fr/pkrofu.gba'
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.teselas', timeout=180000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Pokémon salvajes"))'); pg.wait_for_timeout(500)
    print('panel:', pg.locator('.exc > summary').inner_text())
    pg.click('.exc > summary'); pg.click('.exc button.prim'); pg.wait_for_selector('.exc .ok', timeout=60000); print('1:', pg.locator('.exc .ok').inner_text())
    pg.click('.exc button.prim'); pg.wait_for_timeout(1500); print('2:', pg.locator('.exc .ok').inner_text())
    pg.fill('input[aria-label="Buscar zona o Pokémon salvaje"]', 'Ruta 24'); pg.wait_for_timeout(300)
    print('ruta 24:', pg.locator('ul.ents li').first.inner_text().replace('\n',' ')[:200])
    pg.click('button.volver:has-text("Secciones")'); pg.wait_for_selector('.teselas')
    pg.click('.gen-btn, .gen-inicio'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado', timeout=300000)
    print('no aplicado:', pg.locator('.aviso-bloque').all_inner_texts())
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/exc109.gba')
    print('ERR', errs); b.close()
print(subprocess.run(['node','-e',"""
import('/home/claude/pruebas/exc2.mjs')"""],capture_output=True,text=True).stdout)
