# v0.79: Pokémon salvajes de Rojo Fuego: leer, editar, aleatorio, generar y releer
from playwright.sync_api import sync_playwright
import subprocess, json
ROM='/home/claude/roms/fr/pkrofu.gba'
AUTO="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); pg=ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(AUTO)
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.inicio', timeout=180000)
    print('teselas:', pg.locator('.teselas .tesela b').all_inner_texts())
    pg.screenshot(path='v79_ini.png', full_page=True)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Pokémon salvajes"))'); pg.wait_for_timeout(500)
    pg.fill('input[placeholder*="Buscar"]', 'Ruta 1'); pg.wait_for_timeout(300)
    print('zonas:', pg.locator('ul.ents li').first.inner_text().replace('\n',' | ')[:150])
    pg.locator('ul.ents li').first.locator('button').first.click(); pg.wait_for_timeout(500)
    pg.screenshot(path='v79_zona.png', full_page=True)
    pg.click('.volver'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Aleatorio"))'); pg.wait_for_timeout(500)
    for t in ['Entrenadores','Movimientos que aprenden']:
        l=pg.locator(f'label.chk:has-text("{t}") input').first
        if l.is_checked(): l.uncheck()
    pg.check('label.chk:has-text("Pokémon salvajes") input'); pg.fill('input[aria-label*="emilla"]', '4242') if pg.locator('input[aria-label*="emilla"]').count() else None
    pg.click('button:has-text("Hacer aleatorio")'); pg.wait_for_timeout(3000)
    print('msg:', pg.locator('.ok').all_inner_texts()[:2])
    pg.click('.volver'); pg.click('.gen-inicio'); pg.wait_for_timeout(800)
    print('lleva:', pg.locator('.lleva').inner_text().replace('\n',' | ') if pg.locator('.lleva').count() else '-')
    pg.click('button.gen-grande'); pg.wait_for_selector('.resultado', timeout=180000)
    print('resultado:', pg.locator('.resultado').inner_text().replace('\n',' | ')[:300])
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/fr_app.gba')
    # el hack tal como lo guarda la app
    hijo = pg.evaluate("""async () => { const db = await new Promise(r => { const q = indexedDB.open('dex-universal'); q.onsuccess = () => r(q.result); }); const st = db.transaction('paquetes').objectStore('paquetes'); const all = await new Promise(r => { const q = st.getAll(); q.onsuccess = () => r(q.result); }); return all.find(x => x.manifiesto?.extiende) }""")
    json.dump(hijo, open('/tmp/fr_hijo.json','w'))
    print(errs); b.close()
