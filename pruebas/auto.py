# v1.47: guardado automático en cada editor: salir sin pulsar nada, valores no válidos, un solo paso de deshacer, deshacer con el editor abierto, cambios seguidos
import sys,re
from playwright.sync_api import sync_playwright
exec(open('/home/claude/pruebas/revisar_ui.py').read().split('\n')[3])
R={'fr':'/home/claude/roms/fr/pkrofu.gba','cr':'/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc','em':'/home/claude/roms/em/ind-pes.gba','ru':'/home/claude/roms/rs/rubi.gba'}
mal=0
def ok(n,c,x=''):
    global mal; mal+=not c; print(('OK  ' if c else 'MAL ')+n,x,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for j in sys.argv[1:] or ['fr','cr','em','ru']:
        print('==',j); c=b.new_context(viewport={'width':390,'height':844}); g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)[:300])); g.add_init_script(INIT)
        g.goto('http://localhost:4173/#hack'); g.wait_for_selector('.guardar input'); g.uncheck('.guardar input'); g.set_input_files('.hack input[type=file]',R[j]); g.wait_for_selector('.teselas:visible',timeout=90000); g.wait_for_timeout(500)
        H="""()=>new Promise(r=>{const q=indexedDB.open('dex-universal');q.onsuccess=()=>{const s=q.result.transaction('paquetes').objectStore('paquetes').getAll();s.onsuccess=()=>{q.result.close();r(s.result.find(x=>x.manifiesto.extiende))}}})"""
        hack=lambda: g.evaluate(H)
        def ir(t): 
            if g.locator('button.volver:has-text("Secciones")').count(): g.click('button.volver:has-text("Secciones")'); g.wait_for_timeout(300)
            g.click(f'.tesela:has(b:text-is("{t}"))'); g.wait_for_timeout(500)
        def fuera(): g.click('button.volver:has-text("Secciones")'); g.wait_for_timeout(1200)
        nd=lambda: g.locator('.inicio button[aria-label^="Deshacer"]').is_enabled()
        quien={'fr':'Brock','cr':'Pegaso','em':'Petra','ru':'Petra'}[j]
        ir('Entrenadores'); g.fill('input[aria-label="Buscar entrenador"]',quien); g.wait_for_timeout(500); g.locator('button.mini:has-text("Equipo")').first.click(); g.wait_for_timeout(500)
        for _ in range(3): g.locator('button[aria-label^="Subir Nivel del Pokémon 1"]').click()
        g.locator('button:has-text("Añadir Pokémon")').click(); fuera()
        h=hack(); t=(h.get('entrenadores') or [{}])[0]; n0=len(t.get('equipo',[])); ok('equipo guardado al salir',n0>=3,(t.get('id'),[ (m['especie'],m['nivel'],m.get('movimientos')) for m in t.get('equipo',[])]))
        ok('un solo paso de deshacer',nd()); g.locator('.inicio button[aria-label^="Deshacer"]').click(); g.wait_for_timeout(1000); ok('deshacer quita todo',not hack().get('entrenadores') and not nd())
        # texto a medias no se guarda; especie no válida avisa al salir
        ir('Entrenadores'); g.fill('input[aria-label="Buscar entrenador"]',quien); g.wait_for_timeout(400); g.locator('button.mini:has-text("Equipo")').first.click(); g.wait_for_timeout(400)
        i=g.locator('input[aria-label="Pokémon 1"]'); i.fill('Mew'); g.wait_for_timeout(900); ok('a media palabra no se guarda',not hack().get('entrenadores'))
        i.fill('Mewtw'); g.wait_for_timeout(300); g.locator('[role=option]').first.click(); g.wait_for_timeout(1200); e=(hack().get('entrenadores') or [{'equipo':[{}]}])[0]['equipo'][0].get('especie'); ok('al elegir de la lista se guarda',e=='mewtwo',e)
        g.locator('.toast button:has-text("Deshacer")').click(); g.wait_for_timeout(1300); v=g.locator('input[aria-label="Pokémon 1"]').input_value(); ok('deshacer desde el aviso con el editor abierto',v not in ('Mewtwo','') and not hack().get('entrenadores'),v)
        g.locator('input[aria-label="Pokémon 1"]').fill('Xyz'); g.keyboard.press('Tab'); g.wait_for_timeout(500); ok('no válido: lo dice',g.locator('.eq .error').count()==1,g.locator('.eq .error').inner_text() if g.locator('.eq .error').count() else ''); fuera(); ok('no válido: avisa al salir y no guarda',g.locator('.toast.error').count()==1 and not hack().get('entrenadores'),g.locator('.toast').all_inner_texts())
        # zona
        ir('Pokémon salvajes'); g.fill('input[aria-label="Buscar zona o Pokémon salvaje"]','Ruta 1'); g.wait_for_timeout(400); g.locator('button.mini:has-text("Editar")').first.click(); g.wait_for_timeout(400); g.locator('button[aria-label^="Subir Nivel"]').first.click() if j!='cr' else g.locator('button[aria-label^="Subir"]').first.click(); 
        f=g.locator('input[aria-label="Pokémon de la ranura 2"]'); f.fill('Pikachu'); fuera(); z=hack().get('zonas'); ok('zona guardada',bool(z) and any(r['especie']=='pikachu' for m in z[0]['metodos'] for r in m['ranuras']))
        # regalos: dos filas seguidas
        ir('Iniciales y regalos'); s=g.locator('.reg .esp input'); s.nth(0).fill('Dratini'); s.nth(1).fill('Bagon' if j!='cr' else 'Larvitar'); fuera(); r=hack().get('regalos') or []; ok('dos regalos seguidos',len(r)>=2,[x.get('especie') for x in r]); ok('rival cambiado',len(hack().get('entrenadores') or [])>0,len(hack().get('entrenadores') or []))
        # escribir en la misma fila mientras se guarda lo anterior (en Gen 3 el nivel es común a los tres)
        ir('Iniciales y regalos'); l=g.locator('.reg > li').first; l.locator('.esp input').fill('Totodile'); l.locator('.nv input').fill('9'); g.wait_for_timeout(1500); fuera(); r=[x for x in hack().get('regalos') or [] if x.get('especie')=='totodile']; ok('misma fila: Pokémon y nivel seguidos',bool(r) and r[0].get('nivel')==9,r)
        # MT
        ir('MT y tutores' if j in('fr','em') else 'MT'); m=g.locator('.mtl input'); a=m.nth(0).input_value(); m.nth(0).fill('Placaje'); m.nth(1).fill('Arañazo'); m.nth(2).fill('Nada'); g.keyboard.press('Tab'); g.wait_for_timeout(1500); q=hack().get('maquinas') or []; ok('dos MT seguidas',len(q)==2,[x.get('movimiento') for x in q]); ok('MT no válida lo dice en su fila',g.locator('.mtl .error').count()==1); fuera()
        ir([x for x in g.locator('.tesela b').all_text_contents() if x.startswith('Combates fijos')][0]); g.locator('.reg button[aria-label^="Subir"]').first.click(); fuera(); ok('combate fijo',bool(hack().get('encuentros')))
        fr=[x for x in g.locator('.tesela b').all_text_contents() if x in('Frente Batalla','Torre Batalla')]
        if fr:
            ir(fr[0]); g.locator('.fila-btn').nth(0).click(); g.wait_for_timeout(500); g.locator('.form input[placeholder="Movimiento 1"]').fill('Placaje'); g.locator('.fila-btn').nth(1).click(); g.wait_for_timeout(1500); g.locator('.form input[placeholder="Movimiento 1"]').fill('Arañazo'); fuera(); x=hack().get('frente') or []; ok('Frente: dos fichas seguidas',len(x)==2,[y.get('movimientos') for y in x])
        # ficha de Pokémon: los dos editores a la vez
        g.click('nav.tabs button:has-text("Pokédex")'); g.wait_for_timeout(500); g.locator('.lista button').nth(3).click(); g.wait_for_timeout(500); bs=g.locator('main button:has-text("Editar")'); ne=bs.count(); g.locator('.edbar button:has-text("Editar")').first.click(); g.wait_for_timeout(300); g.locator('.st input').first.fill('99'); g.keyboard.press('Tab'); g.wait_for_timeout(900)
        o=g.locator('main button:has-text("Editar")'); [o.nth(k).click() for k in range(o.count()) if o.nth(k).is_visible()][:1]; g.wait_for_timeout(400)
        fm=g.locator('.filamov input[aria-label="Movimiento"]')
        if fm.count(): fm.first.fill('Placaje'); g.keyboard.press('Tab'); g.wait_for_timeout(900); g.locator('.st input').nth(1).fill('98'); g.keyboard.press('Tab'); g.wait_for_timeout(1000)
        e=[x for x in hack().get('especies') or [] if x['id']=='charmander'][0]; ok('ficha: datos y movimientos no se pisan',(e.get('stats') or {}).get('hp',(e.get('stats') or {}).get('ps'))==99 and (not fm.count() or 'aprendizaje' in e),(e.get('stats'),fm.count(),(e.get('aprendizaje') or {}).get('nivel',[])[:2]))
        g.click('nav.tabs button:has-text("Datos")'); g.wait_for_timeout(500); g.locator('tr.click').first.click(); g.wait_for_timeout(400); g.locator('.edbar button:has-text("Editar")').first.click(); g.wait_for_timeout(300); g.locator('.stats-ed input').first.fill('77'); g.click('nav.tabs button:has-text("Hack")'); g.wait_for_timeout(1300); ok('movimiento guardado al cambiar de pestaña',any(x.get('potencia')==77 for x in hack().get('movimientos') or []))
        ok('sin errores JS',not errs,errs); c.close()
    b.close()
print('FALLOS',mal)
