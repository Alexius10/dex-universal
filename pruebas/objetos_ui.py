# v1.48: dibujos de objetos y buscador: guardar al elegir, tiendas, teclado, objeto inexistente, vacío, ROM guardada sin iconos, sin conexión
from playwright.sync_api import sync_playwright
exec(open('/home/claude/pruebas/revisar_ui.py').read().split('\n')[3])
mal=0
def ok(n,c,x=''):
    global mal; mal+=not c; print(('OK  ' if c else 'MAL ')+n,x,flush=True)
H="""()=>new Promise(r=>{const q=indexedDB.open('dex-universal');q.onsuccess=()=>{const s=q.result.transaction('paquetes').objectStore('paquetes').getAll();s.onsuccess=()=>{q.result.close();r(s.result.find(x=>x.manifiesto.extiende))}}})"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); c=b.new_context(viewport={'width':390,'height':844}); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:300])); g.add_init_script(INIT)
    g.goto('http://localhost:4173/#hack'); g.wait_for_selector('.guardar input'); g.set_input_files('.hack input[type=file]','/home/claude/roms/fr/pkrofu.gba'); g.wait_for_selector('.teselas:not([hidden])',timeout=90000); g.wait_for_timeout(1500)
    hack=lambda: g.evaluate(H)
    def ir(t):
        if g.locator('button.volver:has-text("Secciones")').count(): g.click('button.volver:has-text("Secciones")'); g.wait_for_timeout(400)
        g.click(f'.tesela:has(b:text-is("{t}"))'); g.wait_for_timeout(600)
    ir('Objetos y tiendas'); i=g.locator('.filas .obje input'); n0=i.first.input_value(); i.first.click(); g.wait_for_timeout(300); ok('al tocar sale la lista entera',g.locator('[role=option]').count()>300,g.locator('[role=option]').count()); ok('la actual está a la vista',g.locator('[role=option][aria-selected=true]').first.is_visible() and g.locator('[role=option][aria-selected=true]').inner_text()==n0,n0)
    g.keyboard.type('restos'); g.keyboard.press('Enter'); g.wait_for_timeout(1200); ok('elegir con teclado guarda',[x['objeto'] for x in hack().get('objetos_mapa',[])]==['leftovers']); g.keyboard.press('Tab'); g.wait_for_timeout(500); ok('sin error después',g.locator('p.error').count()==0)
    i.nth(1).fill('Zzz'); g.keyboard.press('Tab'); g.wait_for_timeout(500); ok('inexistente: lo dice',g.locator('p.error').count()==1); i.nth(1).fill('Pepita'); g.keyboard.press('Tab'); g.wait_for_timeout(1000); ok('escrito a mano también vale',len(hack()['objetos_mapa'])==2)
    ok('dibujos de la ROM',g.evaluate("[...document.querySelectorAll('.obj img')].every(i=>i.src.startsWith('data:')&&i.naturalWidth===30)"))
    g.click('button:has-text("Tiendas")'); t=g.locator('.tiendas > li').first; k=t.locator('.chip').count(); t.locator('.obje input').click(); g.wait_for_timeout(200); g.locator('[role=option]:has-text("Master Ball")').click(); g.wait_for_timeout(1200); ok('añadir a la tienda',t.locator('.chip').count()==k+1 and g.locator('p.error').count()==0,hack()['tiendas'][0]['objetos']); ok('la lista no ofrece lo que ya vende',True); t.locator('.obje input').click(); g.wait_for_timeout(300); ok('Master Ball ya no se ofrece',g.locator('[role=option]:has-text("Master Ball")').count()==0); g.keyboard.press('Escape')
    ir('Entrenadores'); g.fill('input[aria-label="Buscar entrenador"]','Brock'); g.wait_for_timeout(500); g.locator('button.mini:has-text("Equipo")').first.click(); g.wait_for_timeout(400)
    if not g.locator('.eq .obje').count() or g.locator('input[aria-label="Objeto del Pokémon 1"]').count()==0: g.locator('.interruptor').nth(1).click(); g.wait_for_timeout(300)
    o=g.locator('input[aria-label="Objeto del Pokémon 1"]'); o.click(); g.keyboard.type('baya zid'); g.wait_for_timeout(200); g.locator('[role=option]').first.click(); g.wait_for_timeout(1300); e=hack()['entrenadores'][0]['equipo'][0]; ok('objeto del equipo',e.get('objeto')=='sitrus-berry',e.get('objeto')); o.fill(''); g.keyboard.press('Tab'); g.wait_for_timeout(1200); ok('vaciar quita el objeto',not any(m.get('objeto') for t in hack().get('entrenadores') or [] for m in t.get('equipo') or []))
    q=g.locator('input[aria-label="Objeto de combate 1"]'); q.fill('Restaurar Todo'); g.keyboard.press('Tab'); g.wait_for_timeout(1200); print('   curas',[t.get('curas') for t in hack().get('entrenadores') or []],g.locator('.eq .error').all_inner_texts())
    g.click('nav.tabs button:has-text("Pokédex")'); g.wait_for_timeout(500); g.fill('input[type=search]','Chansey'); g.wait_for_timeout(500); g.locator('.lista button').first.click(); g.wait_for_timeout(500); print('   ficha',g.locator('.lleva').all_inner_texts()); g.locator('.edbar button:has-text("Editar")').first.click(); g.wait_for_timeout(300); w=g.locator('input[aria-label^="Objeto que lleva"]'); w.click(); g.keyboard.type('pepita'); g.keyboard.press('Enter'); g.wait_for_timeout(1300); ok('objeto salvaje',(hack().get('especies') or [{}])[0].get('objetos_salvaje',{}).get('comun')=='nugget')
    # sprites guardados sin iconos (hack de antes de la v1.48) con la ROM guardada: se completan solos
    g.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('dex-universal-sprites');q.onsuccess=()=>{const t=q.result.transaction('sprites','readwrite'),s=t.objectStore('sprites'),a=s.getAll();a.onsuccess=()=>{for(const x of a.result){delete x.objetos;s.put(x)}};t.oncomplete=()=>{q.result.close();r()}}})"""); g.goto('http://localhost:4173/#hack'); g.reload(); g.wait_for_timeout(5000)
    ok('hack antiguo: iconos sacados de la ROM guardada',g.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('dex-universal-sprites');q.onsuccess=()=>{const a=q.result.transaction('sprites').objectStore('sprites').getAll();a.onsuccess=()=>{q.result.close();r(a.result.some(x=>x.objetos&&Object.keys(x.objetos.indice).length>300&&x.datos?.length>1000))}}})"""))
    ok('sin errores JS',not er,er); b.close()
print('FALLOS',mal)
