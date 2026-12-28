# v1.51: pulsa y rellena al azar en toda la app; falla si hay errores de JavaScript, pantallas de fallo o el hack deja de abrirse
import sys,random
from playwright.sync_api import sync_playwright
src=open('/home/claude/pruebas/revisar_ui.py').read().split('\n'); exec(src[3]); exec(src[4]); ROMS['am']='/home/claude/roms/am/Pokemon - Edicion Amarilla - Edicion Especial Pikachu (Spain) (GBC,SGB Enhanced).gb'; ROMS['pt']='/home/claude/roms/pt/platino_nointro.nds'
JUEGOS=sys.argv[1].split(','); N=int(sys.argv[2]); S=int(sys.argv[3]) if len(sys.argv)>3 else 1; mal=0
SEL="main button:visible:not([disabled]),main input:visible:not([disabled]):not([type=file]),main select:visible:not([disabled]),main summary:visible,main li.fila:visible,nav.tabs button:visible"
VOLCAR='''async()=>{const r=[];for(const {name} of await indexedDB.databases()){const d=await new Promise((o,n)=>{const q=indexedDB.open(name);q.onsuccess=()=>o(q.result);q.onerror=n});for(const s of d.objectStoreNames){const v=await new Promise(o=>{const q=d.transaction(s).objectStore(s).getAll();q.onsuccess=()=>o(q.result)});for(const x of v)if(x?.manifiesto?.extiende?.startsWith?.('rom-'))r.push(x)}}return JSON.stringify(r)}'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for j in JUEGOS:
        R=random.Random(S*1000+hash(j)%1000 if 0 else S*1000+sum(map(ord,j))); c=b.new_context(viewport={'width':R.choice([390,1280]),'height':900},accept_downloads=True); g=c.new_page(); g.add_init_script(INIT)
        er=[]; hist=[]
        g.on('pageerror',lambda e:er.append(('JS',str(e)[:300],hist[-4:]))); g.on('console',lambda m:er.append(('consola',m.text[:300],hist[-4:])) if m.type=='error' and 'Failed to load' not in m.text and 'net::' not in m.text else None)
        g.on('filechooser',lambda f:None); g.on('popup',lambda q:q.close())
        g.goto('http://localhost:4173/#hack'); g.wait_for_selector('.guardar input'); g.set_input_files('.hack input[type=file]',ROMS[j]); g.wait_for_selector('.teselas:not([hidden])',timeout=90000)
        for i in range(N):
            if R.random()<.06: g.evaluate("location.hash='#hack'"); g.wait_for_timeout(100)
            if R.random()<.05: hist.append('atrás'); g.evaluate('setTimeout(()=>history.back(),0)'); g.wait_for_timeout(400)
            if 'localhost' not in g.url: g.goto('http://localhost:4173/#hack'); g.wait_for_timeout(800)
            tl=g.locator('.tesela:visible'); nt=tl.count()
            if nt>4 and R.random()<.6:
                hist.append('tesela')
                try: tl.nth(R.randrange(nt)).click(timeout=1500); g.wait_for_timeout(150)
                except Exception: pass
            try: L=g.locator(SEL); n=L.count()
            except Exception: g.wait_for_timeout(500); continue
            if not n: g.goto('http://localhost:4173/#hack'); g.wait_for_timeout(700); continue
            e=L.nth(R.randrange(n))
            try:
                t=e.evaluate("e=>e.tagName+'|'+(e.type||'')+'|'+(e.innerText||e.getAttribute('aria-label')||e.placeholder||'').slice(0,40)",timeout=1000); hist.append(t); tg,ty,tx=t.split('|',2)
                if tx.startswith('Quitar') and 'dispositivo' in tx or 'Borrar' in tx or 'Eliminar' in tx: continue
                if tg=='SELECT': k=e.locator('option').count(); e.select_option(index=R.randrange(k),timeout=1000)
                elif tg=='INPUT' and ty in('checkbox','radio'): e.click(timeout=800,force=True)
                elif tg=='INPUT': e.fill(R.choice(['0','1','50','100','255','999','','-3','pika','Pikachu','Gyarados','Surf','Poción','ñ<b>','1e5'][:9 if ty=='number' else 15]),timeout=800); e.press(R.choice(['Tab','Enter']),timeout=800)
                else: e.click(timeout=800)
            except Exception as x:
                if 'Cannot type text' not in str(x) and 'Timeout' not in str(x) and 'not attached' not in str(x) and 'Malformed' not in str(x) and 'ntercept' not in str(x): hist.append('exc '+str(x)[:80])
            g.wait_for_timeout(60)
            if g.locator('.caja-fallo').count(): er.append(('PANTALLA DE FALLO',g.url,hist[-5:])); g.reload(); g.wait_for_timeout(800)
        g.wait_for_timeout(1200); g.goto('http://localhost:4173/?x#hack'); g.wait_for_timeout(2500)
        h=g.evaluate(VOLCAR); open(f'/tmp/fz/mono_{j}_{S}.json','w').write(h)
        ok=g.locator('.teselas').count()>0 or g.locator('.hack').count()>0
        u=[]; [u.append(x) for x in er if x[:2] not in [y[:2] for y in u]]
        print(j,'pasos',N,'errores',len(er),'abre',ok); [print('  ',x) for x in u[:12]]; mal+=len(u)+(not ok); c.close()
print('fallos',mal); sys.exit(1 if mal else 0)
