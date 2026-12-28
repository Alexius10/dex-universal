# v0.80: Rojo Fuego, entrenadores con clase, registros sin usar ocultos y dificultad por tramos; generar y releer
from playwright.sync_api import sync_playwright
import json
ROM='/home/claude/roms/fr/pkrofu.gba'
AUTO="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1280,'height':900}, accept_downloads=True); pg=ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(AUTO)
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.inicio', timeout=180000)
    print('cifras:', pg.locator('.cifras').inner_text().replace('\n',' '))
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Entrenadores"))'); pg.wait_for_timeout(500)
    n1=pg.locator('ul.ents > li').count(); pg.check('label.chk:has-text("registros sin usar") input'); pg.wait_for_timeout(300); n2=pg.locator('ul.ents > li').count()
    pg.uncheck('label.chk:has-text("registros sin usar") input')
    pg.fill('input[placeholder*="Nombre, número"]', 'líder'); pg.wait_for_timeout(300)
    print('lista', n1, 'con sin usar', n2, '| líderes:', [x.split('\n')[0] for x in pg.locator('ul.ents > li .nom').all_inner_texts()][:10])
    pg.locator('ul.ents > li').first.locator('button.mini').first.click(); pg.wait_for_timeout(500); pg.screenshot(path='v80_ent.png')
    pg.click('.volver'); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Dificultad"))'); pg.wait_for_timeout(400)
    print('tramos:', pg.locator('.dif legend').all_inner_texts()[:4], '| IA visible:', pg.locator('text=Jefes que piensan mejor').count())
    pg.click('.perfiles button:has-text("Difícil")'); pg.click('button:has-text("Aplicar dificultad")'); pg.wait_for_timeout(3000)
    print('msg:', pg.locator('.dif .ok').first.inner_text()[:160])
    pg.click('.volver'); pg.click('.gen-inicio'); pg.wait_for_timeout(600)
    print('avisos:', pg.locator('.avisos-gen').inner_text()[:200] if pg.locator('.avisos-gen').count() else 'ninguno')
    pg.click('button.gen-grande'); pg.wait_for_selector('.resultado', timeout=180000)
    print('resultado:', pg.locator('.resultado h3').inner_text(), '| no aplicado:', pg.locator('.aviso-bloque').all_inner_texts()[:2])
    with pg.expect_download() as dl: pg.click('text=Descargar ROM')
    dl.value.save_as('/tmp/fr_app.gba')
    hijo = pg.evaluate("""async () => { const db = await new Promise(r => { const q = indexedDB.open('dex-universal'); q.onsuccess = () => r(q.result); }); const st = db.transaction('paquetes').objectStore('paquetes'); const all = await new Promise(r => { const q = st.getAll(); q.onsuccess = () => r(q.result); }); return all.find(x => x.manifiesto?.extiende) }""")
    json.dump(hijo, open('/tmp/fr_hijo.json','w'))
    print(errs); b.close()
