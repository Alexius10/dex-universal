# v0.77: código del Hack rápido: crear, copiar a otro dispositivo (otro navegador limpio) y reproducir el mismo hack
from playwright.sync_api import sync_playwright
import json
ROM='/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'
AUTO="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30); const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
def nuevo(b):
    pg=b.new_context(viewport={'width':390,'height':844}).new_page(); pg.add_init_script(AUTO)
    pg.goto('http://localhost:4173/#hack'); pg.wait_for_selector('.hack')
    pg.set_input_files('.hack input[type=file]', ROM); pg.wait_for_selector('.inicio', timeout=120000)
    pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))'); pg.wait_for_timeout(400); return pg
def huella(pg):
    return pg.evaluate("""async () => { const db = await new Promise(r => { const q = indexedDB.open('dex-universal'); q.onsuccess = () => r(q.result); });
      const t = db.transaction('paquetes'); const st = t.objectStore('paquetes'); const all = await new Promise(r => { const q = st.getAll(); q.onsuccess = () => r(q.result); });
      const h = all.find(x => x?.manifiesto?.extiende); if (!h) return 'sin hack ' + all.map(x => Object.keys(x.manifiesto ?? {})).join('|'); const c = structuredClone(h); delete c.manifiesto; delete c.fragua; if (c.receta?.dificultad) { delete c.receta.dificultad.perfil; } const j = JSON.stringify(c); return j.length + ':' + j.split('').reduce((a,ch)=>(a*31+ch.charCodeAt(0))|0,0) + ':' + Object.keys(c).join(','); }""")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=nuevo(b)
    pg.evaluate("localStorage.setItem('fragua-perfiles-dificultad', JSON.stringify([{id:'pz',nombre:'Duro propio',cfg:{porcentaje:25,evolucionar:true,modo:'tramos',jefes:{movimientos:'logicos',mt:true,ia:true,curas:false,tramos:[{pokemon:3,potMin:0,potMax:70,objetos:'bayas'},{pokemon:5,potMin:40,potMax:0,objetos:'competitivos'},{pokemon:6,potMin:60,potMax:0,objetos:'competitivos'}]}}}]))"); pg.reload(); pg.wait_for_timeout(2500); pg.locator('button.volver').count() and pg.locator('button.volver').first.click(); pg.wait_for_selector('.inicio', timeout=120000); pg.click('.teselas:not(.seguir) .tesela:has(b:text-is("Hack rápido"))'); pg.wait_for_timeout(400)
    pg.click('.hr-paso label:has-text("Entrenadores") input'); pg.click('.hr-paso label:has-text("Pokémon salvajes") input')
    pg.click('.perfiles button:has-text("Duro propio")'); pg.click('.hr-paso label:has-text("Texto rápido") input')
    pg.fill('input[aria-label="Semilla del hack rápido"]','777')
    pg.click('button:has-text("Aplicar todo")'); pg.wait_for_selector('.hr-cod-final code', timeout=180000)
    cod=pg.inner_text('.hr-cod-final code'); h1=huella(pg); print('codigo', cod, 'huella1', h1)
    pg2=nuevo(b)
    pg2.click('.hr-codigo summary'); pg2.fill('#hr-cod', cod.replace('-', '-',1)[:-1]+('a' if cod[-1]!='a' else 'b')); pg2.click('button:has-text("Usar código")'); print('error esperado:', pg2.inner_text('.hr-codigo .error'))
    pg2.fill('#hr-cod', cod); pg2.click('button:has-text("Usar código")'); pg2.wait_for_timeout(300)
    print('opciones:', pg2.input_value('input[aria-label="Semilla del hack rápido"]'), pg2.locator('.perfiles button.on').inner_text(), pg2.is_checked('.hr-paso label:has-text("Texto rápido") input'), pg2.is_checked('.hr-paso label:has-text("Entrenadores") input'))
    pg2.click('button:has-text("Aplicar todo")'); pg2.wait_for_selector('.hr-cod-final code', timeout=180000)
    h2=huella(pg2); print('codigo2 igual:', pg2.inner_text('.hr-cod-final code') == cod, 'mismo hack:', h1 == h2, h2)
    b.close()
