# Revisión visual de toda la app con solapes.js. solapes.py datos|fichas|hack [anchos] [juego/rom…]
import sys,json,collections; from playwright.sync_api import sync_playwright
JS=open('/home/claude/pruebas/solapes.js').read(); PQ='/home/claude/dex-universal/app/public/paquetes/'
INIT="new MutationObserver(()=>{const b=document.querySelector('.dlg .d-si'); if(b) setTimeout(()=>b.click(),30);const w=document.querySelector('.bienv .b-op:not(.oscura)'); if(w) setTimeout(()=>w.click(),30);}).observe(document,{childList:true,subtree:true})"
modo=sys.argv[1]; AN=[int(x) for x in (sys.argv[2] if len(sys.argv)>2 else '320,360,412,768,1000').split(',')]; arg=sys.argv[3:]
IDS=[x['id'] for x in (lambda j:j if isinstance(j,list) else j['paquetes'])(json.load(open(PQ+'indice.json')))]
H=collections.OrderedDict()
def mira(pg,donde,W):
    pg.evaluate('document.fonts.ready')
    for k,v,x,n in pg.evaluate(JS):
        d=H.setdefault((k,v),{'n':0,'ej':[],'W':set(),'don':set()}); d['n']+=1; d['W'].add(W); d['don'].add(donde)
        if len(d['ej'])<4 and (x,n) not in d['ej']: d['ej'].append((x,n))
def pagina(b,W,pq=None):
    pg=b.new_context(viewport={'width':W,'height':800}).new_page(); pg.add_init_script(INIT+(f";try{{localStorage.setItem('dex-paquete','{pq}')}}catch{{}}" if pq else '')); return pg
def ir(pg,h,sel): pg.goto('http://localhost:4173/#'+h); pg.reload(); pg.wait_for_selector(sel,timeout=60000); pg.wait_for_timeout(500)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for W in AN:
        if modo in('datos','fichas'):
            for g in arg or IDS:
                pg=pagina(b,W,g); ir(pg,'pokedex','.lista li .nom'); mira(pg,g+' pokedex',W)
                if modo=='datos':
                    ir(pg,'movimientos','main table, main .lista'); mira(pg,g+' movimientos',W); ir(pg,'tipos','main table, main .matriz'); mira(pg,g+' tipos',W)
                    if g==(arg or IDS)[0]:
                        for h in('juegos','ajustes','partida','hack'): ir(pg,h,'main > *'); mira(pg,h,W)
                else:
                    pg.set_viewport_size({'width':W,'height':800}); L=pg.locator('.lista li button'); N=pg.evaluate("[...document.querySelectorAll('.lista li button')].map((e,i)=>[i,e.querySelector('.nom').textContent.length,e.querySelector('.tipos').textContent.length])")
                    S=set(i for i,_,_ in sorted(N,key=lambda x:-x[1])[:5])|set(i for i,_,_ in sorted(N,key=lambda x:-x[2])[:3])|set(range(0,len(N),max(1,len(N)//12)))|({N[132][0],N[0][0]} if len(N)>133 else {0})
                    for i in sorted(S):
                        ir(pg,'pokedex','.lista li .nom'); L.nth(i).click(); pg.wait_for_timeout(350)
                        for d in pg.locator('main details:not([open]) > summary').all()[:8]:
                            try: d.click(timeout=600)
                            except Exception: pass
                        mira(pg,f'{g} ficha {i}',W)
                    ir(pg,'movimientos','main table, main .lista'); m=pg.locator('main .lista li button, main tbody tr button'); c=m.count()
                    for i in sorted({0,c//5,c//3,c//2,2*c//3,c-1}) if c else []:
                        ir(pg,'movimientos','main table, main .lista'); m.nth(i).click(); pg.wait_for_timeout(300); mira(pg,f'{g} mov {i}',W)
                pg.context.close()
        elif modo=='extra': # Partida con un guardado, buscador, desplegables, diálogos y resultado de generar
            U='/mnt/user-data/uploads/'; NB=U+'5585_-_Pokemon_-_Black_Version_full_Español.nds'; SV=U+'0648052b-5585_-_Pokemon_-_Black_Version_full_Espa_ol.sav'
            pg=pagina(b,W); foto=lambda n:pg.screenshot(path=f'/tmp/ex_{n}_{W}.png'); ir(pg,'partida','.archivos'); pg.set_input_files('.archivo:nth-child(1) input[type=file]',NB); mira(pg,'partida cargar',W); foto('cargar'); pg.fill('input[aria-label="Nombre del hack"]','Pokémon Negro de prueba'); pg.click('text=Leer datos'); pg.wait_for_selector('.msg',timeout=120000)
            pg.set_input_files('.archivo:nth-child(2) input[type=file]',SV); pg.wait_for_selector('.pkcard'); pg.wait_for_timeout(700); mira(pg,'partida',W); foto('partida')
            for k in range(min(8,pg.locator('.pkcard').count())):
                pg.locator('.pkcard').nth(k).click(); pg.wait_for_timeout(400); mira(pg,f'pk {k}',W); foto('pk'); e=pg.locator('button:has-text("Editar"):visible')
                if e.count(): e.first.click(); pg.wait_for_timeout(400); mira(pg,f'pk {k} editar',W); foto('pkeditar')
                pg.click('button.volver'); pg.wait_for_timeout(300)
            pg.click('button.dinero'); pg.click('button:has-text("Crear Pokémon")'); pg.wait_for_timeout(500); mira(pg,'crear pk',W); foto('crear'); pg.click('button:has-text("Cancelar") >> nth=0'); pg.click('button:has-text("Mochila")'); pg.wait_for_timeout(500); mira(pg,'mochila',W); foto('mochila')
            for x in pg.locator('main [role=tab]:visible, main .pestanas button:visible').all(): x.click(); pg.wait_for_timeout(200); mira(pg,'mochila bolsillo',W)
            pg.context.close()
            for rom in arg:
                pg=b.new_context(viewport={'width':W,'height':800}).new_page(); pg.add_init_script(INIT.replace(".dlg .d-si",".nada")); ir(pg,'hack','.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); pg.wait_for_selector('.teselas:visible, .gen-inicio',timeout=120000)
                for q in('a','pal','mewtwo','poción','ruta 1','zzz'): pg.fill('.buscador input',q); pg.wait_for_timeout(350); mira(pg,'buscador '+q,W); foto('buscador')
                pg.fill('.buscador input',''); ses=lambda t:(pg.click(f'.teselas:not(.seguir) .tesela:has(b:text-is("{t}"))'),pg.wait_for_timeout(700))
                ses('Hack rápido'); pg.click('button:has-text("Aplicar todo")'); pg.wait_for_selector('.hecho',timeout=240000); foto('hecho'); pg.click('.hecho button:has-text("Generar la ROM")'); pg.wait_for_timeout(600); mira(pg,'generar',W); foto('generar'); pg.click('text=Generar ROM y parche'); pg.wait_for_selector('.resultado',timeout=300000); pg.wait_for_timeout(600); mira(pg,'resultado',W); pg.locator('.resultado').scroll_into_view_if_needed(); foto('resultado')
                def vuelve():
                    while not pg.locator('.teselas').count(): pg.locator('button.volver:visible').first.click(); pg.wait_for_timeout(400)
                vuelve(); ses('Cambios'); foto('cambios')
                for d in pg.locator('main details:not([open]) > summary').all()[:10]:
                    try: d.click(timeout=600)
                    except Exception: pass
                mira(pg,'cambios abiertos',W); x=pg.locator('button:has-text("Empezar de nuevo"):visible')
                if x.count(): x.first.click(); pg.wait_for_selector('.dlg'); pg.wait_for_timeout(300); mira(pg,'diálogo',W); foto('dialogo'); pg.click('.dlg button >> nth=0'); pg.wait_for_timeout(300)
                else: print('sin diálogo')
                if pg.locator('.dlg').count(): pg.keyboard.press('Escape')
                vuelve(); ses('Entrenadores'); pg.locator('ul.ents button:visible').first.click(); pg.wait_for_timeout(500); i=pg.locator('.elegir input:visible, .poke input:visible').first; i.click(); i.fill('ma'); pg.wait_for_timeout(500); mira(pg,'elegir Pokémon',W); foto('elegir')
                pg.context.close()
        else:
            for rom in arg:
                pg=pagina(b,W); ir(pg,'hack','.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',rom); pg.wait_for_selector('.teselas:visible, .gen-inicio',timeout=120000); pg.wait_for_timeout(500); R=rom.split('/')[-1][:8]
                T='.teselas:not(.seguir) .tesela'; mira(pg,R+' secciones',W); n=pg.locator(T+' b').all_inner_texts()
                def volver():
                    for _ in range(5):
                        if pg.locator('.teselas').count(): return
                        v=pg.locator('button.volver:visible, button:has-text("Listo"):visible')
                        if v.count():
                            try: v.first.click(timeout=3000)
                            except Exception: pg.goto('http://localhost:4173/#hack')
                        else: pg.goto('http://localhost:4173/#hack')
                        pg.wait_for_timeout(450)
                    print('ATASCO',R,W)
                def seccion(t,f):
                    pg.click(f'{T}:has(b:text-is("{t}"))'); pg.wait_for_timeout(700); mira(pg,f'{R} {f}{t}',W)
                    for _ in range(2):
                        for d in pg.locator('main details:not([open]) > summary').all()[:14]:
                            try: d.click(timeout=600)
                            except Exception: pass
                    pg.wait_for_timeout(200); mira(pg,f'{R} {f}{t} abierto',W)
                    for k in range(3):
                        e=pg.locator('ul.ents button.mini:visible, ul.ents li .cab-ent:visible, main .lista li button:visible'); c=e.count()
                        if not c: break
                        try: e.nth([0,c//2,c-1][k]).click(timeout=1500); pg.wait_for_timeout(400); mira(pg,f'{R} {f}{t} editor {k}',W)
                        except Exception: break
                        if pg.locator('.teselas').count(): break
                    volver()
                for t in n: seccion(t,'')
                if 'Hack rápido' in n: # con todo cambiado
                    pg.click(f'{T}:has(b:text-is("Hack rápido"))'); pg.wait_for_timeout(400)
                    for c in pg.locator('.hr-paso input[type=checkbox]:not(:checked)').all():
                        try: c.check(timeout=500)
                        except Exception: pass
                    pg.click('button:has-text("Aplicar todo")'); pg.wait_for_selector('.hecho',timeout=240000); mira(pg,R+' hecho',W); volver(); mira(pg,R+' secciones con cambios',W)
                    for t in n:
                        if t!='Hack rápido': seccion(t,'cambiado ')
                    pg.evaluate("location.hash='pokedex'"); pg.wait_for_timeout(1200); mira(pg,R+' pokedex hack',W); pg.evaluate("location.hash='movimientos'"); pg.wait_for_timeout(900); mira(pg,R+' movs hack',W)
                pg.context.close()
    b.close()
F={'pisa':0,'tapa':1,'fuera':2,'pantalla':3,'cortado':4,'casilla':5,'puntos':6,'partida':2}
for (k,v),d in sorted(H.items(),key=lambda x:(F[x[0][0]],-x[1]['n'])): print(f"{k:8} x{d['n']:<5} {sorted(d['W'])} {v}\n         {d['ej']}  en: {sorted(d['don'])[:3]}")
print('TIPOS DE FALLO',len(H)); raise SystemExit(1 if any(k[0]!='puntos' for k in H) else 0)
