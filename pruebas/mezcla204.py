# v2.04: recorre todas las secciones de un juego, con los «Más información» abiertos y una ficha abierta donde las hay, y busca opciones o textos que son de otros juegos.
# uso: mezcla204.py clave [volcado.txt]
import os,sys,re
from playwright.sync_api import sync_playwright
R='/home/claude/roms/'; ROMS={'am':'am/Pokemon - Edicion Amarilla - Edicion Especial Pikachu (Spain) (GBC,SGB Enhanced).gb','cr':'cr/Pokemon - Edicion Cristal (Spain).gbc','or':'gs/oro.gbc','pl':'gs/plata.gbc','rf':'fr/pkrofu.gba','vh':'vh.gba','es':'em/ind-pes.gba','ru':'rs/rubi.gba','za':'rs/zafiro.gba','pt':'pt/platino_nointro.nds','di':'dp/diamante.nds','pe':'dp/perla.nds','hg':'ds/hgss.nds','ss':'ds/ss.nds','ng':'ds/nb/negro.nds','bl':'ds/nb/blanco.nds','n2':'ds/nb/negro2.nds','b2':'ds/nb/blanco2.nds'}
g=sys.argv[1]; GEN={'am':1,'cr':2,'or':2,'pl':2,'rf':3,'vh':3,'es':3,'ru':3,'za':3,'pt':4,'di':4,'pe':4,'hg':4,'ss':4,'ng':5,'bl':5,'n2':5,'b2':5}[g]
# palabra → juegos en los que tiene sentido
S=lambda *x:set(x); NB,N2=S('ng','bl'),S('n2','b2'); G5=NB|N2; SI=S('pt','di','pe'); HG=S('hg','ss'); OP=S('or','pl'); EO=S('ru','za','es'); FR=S('rf','vh')
VOC={r'\btriples?\b':G5,r'rotatori':G5,r'\bCheren\b':G5,r'\bBel\b':G5,r'hierba oscura':G5,r'Metro Batalla':G5,r'\bPWT\b':N2,r'modo Reto|Modo Reto':N2,r'Sistema Clave':N2,r'Nexo Teselia':N2,r'Ciudad Negra':G5,r'Bosque Blanco':G5,r'Claros? Ocultos?':N2,r'Rascacielos Negro|Cavernogal':N2,r'\bGhechis\b':G5,r'Equipo Plasma':G5,
 r'[ÁáA]rboles de miel':SI,r'Feebas en todo':SI,r'(y|,) Treparrocas\b':SI|HG,r'Jard[ií]n Trofeo':SI,r'Pok[eé] ?Radar':SI,r'Carn[eé] Socio':SI,r'Misticristal en':HG,r'Zona Safari.{0,20}bloques':HG,r'Pok[eé]walker':HG,r'Concurso de Captura':HG|OP|S('cr'),
 r'Ticket E[oó]n':EO,r'Misti-ticket|Ori-ticket':FR|S('es'),r'Mapa Viejo':S('es'),r'Tutores reutilizables':S('es'),r'(y|,) Buceo\b':EO|G5,r'Pok[eé]dex Nacional':FR|SI|HG|EO|G5,r'GS Ball':S('cr'),r'Correr con B':OP|S('cr'),r'^Centro Pok[eé]mon port[aá]til$':OP|S('cr'),r'Frente Batalla':S('es','pt')|HG,r'Torre Batalla':S('cr','ru','za','es')|SI|HG,r'variocolor':set(ROMS)-{'am'},r'[Hh]abilidad oculta':G5,r'HeartGold|SoulSilver':HG,r'Platino':SI,r'^(?!Criapok).*en Esmeralda':S('es'),r'Negro 2|Blanco 2':N2,r'Cristal\b':S('cr')|OP,r'Rojo Fuego|Verde Hoja':FR|SI}
GBA=['Límite de nivel','Repelente infinito','Botiquín','Caramelo Raro infinito','Recordador de movimientos','Combates dobles solo con 2 Pokémon','MO sin enseñarlas','Correr en interiores','Texto rápido','MT reutilizables','Obediencia total','Naturaleza, IV y EV a la vista']
C4=['Límite de nivel','Objetos de evento','Repelente infinito','Botiquín','Caramelo Raro infinito','Recordador de movimientos','Combates dobles solo con 2 Pokémon','MO sin enseñarlas','Texto rápido','MT reutilizables','Obediencia total','Barra de vida rápida']
C5=['Límite de nivel','Repelente infinito','Botiquín','Caramelo Raro infinito','Recordador de movimientos','Triples y rotatorios a individuales','Dobles a individuales','MO sin enseñarlas','Texto rápido','Obediencia total','IV y EV a la vista']
C2=['Límite de nivel','Caramelo Raro infinito','Repelente infinito','Correr con B','MT reutilizables','Texto rápido por defecto','Obediencia total','Centro Pokémon portátil','MO sin enseñarlas','Recordador de movimientos']
TIENE={**{k:GBA+['Tickets de evento','Evolucionar sin la Pokédex Nacional'] for k in FR},'es':GBA+['Tickets de evento','Tutores reutilizables'],'ru':GBA+['Ticket Eón'],'za':GBA+['Ticket Eón'],**{k:C4+['Árboles de miel sin espera','Feebas en todo su lago','Naturaleza, IV y EV a la vista'] for k in SI},**{k:C4+['IV y EV a la vista'] for k in HG},**{k:C5+['Objetos de evento'] for k in NB},**{k:C5+['Modo Reto desde el principio','Sistema Clave abierto'] for k in N2},**{k:C2 for k in OP},'cr':C2+['Celebi (GS Ball)'],'am':None}
URL=os.environ.get('URL','http://localhost:4173'); out=[]; sale={}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]; pg=b.new_context(viewport={'width':1000,'height':1400}).new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL+'/#hack'); pg.wait_for_selector('.hack'); pg.uncheck('.guardar input'); pg.set_input_files('.hack input[type=file]',R+ROMS[g]); pg.wait_for_selector('.b-op, .gen-inicio',timeout=180000); pg.wait_for_timeout(800); d=pg.locator('.b-op:has-text("Crear con detalle")'); d.count() and d.first.click(); pg.wait_for_selector('.gen-inicio'); pg.wait_for_timeout(500)
    TEXTO="()=>{const q=document.querySelector('section.hack')??document.querySelector('main')??document.body;q.querySelectorAll('details').forEach(d=>d.open=true);const w=document.createTreeWalker(q,NodeFilter.SHOW_TEXT),r=[];while(w.nextNode()){const t=w.currentNode.textContent.trim();if(t&&!w.currentNode.parentElement.closest('style,script'))r.push((w.currentNode.parentElement.closest('option')?'[op] ':'')+t)}q.querySelectorAll('[title],[aria-label],[placeholder]').forEach(e=>['title','aria-label','placeholder'].forEach(k=>e.getAttribute(k)&&r.push('['+k+'] '+e.getAttribute(k))));return r}"
    def mira(sec):
        l=pg.evaluate(TEXTO); pg.wait_for_timeout(150); l=list(dict.fromkeys(pg.evaluate(TEXTO)+l)); out.append('#### '+sec); out.extend(l)
        for t in l:
            for k,v in VOC.items():
                if g not in v and re.search(k,t): sale.setdefault((k,sec),[]).append(t)
    mira('inicio'); n=pg.evaluate("[...document.querySelectorAll('.tesela b')].map(x=>x.textContent)"); print(g,'secciones',n)
    for t in [x for x in n if x!='Pokédex del hack']:
        pg.evaluate("t=>[...document.querySelectorAll('.tesela')].find(x=>x.querySelector('b').textContent===t).click()",t); pg.wait_for_timeout(900); mira(t)
        if t=='Mejoras del juego':
            m=pg.locator('label.op b').all_inner_texts(); print('mejoras',m); hay=True
            if sorted(m)!=sorted(TIENE[g] or []): sale[('lista de mejoras',t)]=['sobran '+str(sorted(set(m)-set(TIENE[g] or [])))+', faltan '+str(sorted(set(TIENE[g] or [])-set(m)))]
        L=[re.sub(r'\s+',' ',x)[:60] for x in pg.evaluate("[...document.querySelectorAll('section.hack label')].filter(l=>l.querySelector('input[type=checkbox]')).map(l=>(l.querySelector('b,span')?.firstChild?.textContent??l.textContent).trim())")]
        if t in('Hack rápido','Dificultad','Aleatorio','Nuzlocke','Evoluciones','Regulación actual','Físico/Especial','En bloque'): print('CAS',t,'|',' ; '.join(L))
        for sel in ('.ent-lista button, .lista-ent button','.zonas button','.lista button','.fila-obj button','li button'): # abre la primera ficha de la sección
            q=pg.locator('section.hack '+sel)
            if t in('Generar','Cambios','Receta del hack') or not q.count() or not q.first.is_visible(): continue
            try: q.first.click(timeout=1500); pg.wait_for_timeout(500); mira(t+' (ficha)')
            except Exception: pass
            break
        for _ in range(4):
            v=pg.locator('button.volver:has-text("Secciones")')
            if v.count() and v.first.is_visible(): v.first.click(); pg.wait_for_timeout(500); break
            pg.go_back(); pg.wait_for_timeout(500)
        if not pg.locator('.tesela').count(): pg.goto(URL+'/#hack'); pg.wait_for_timeout(600)
    if TIENE[g] is not None and 'Mejoras del juego' not in n: sale[('sin Mejoras','inicio')]=['']
    b.close()
open(sys.argv[2] if len(sys.argv)>2 else f'/tmp/mz_{g}.txt','w').write('\n'.join(out))
for (k,s),l in sale.items():
    print('AJENO',g,'|',s,'|',k); [print('     ',x[:330]) for x in dict.fromkeys(l)]
print('errores',errs); print('FALLOS',len(sale)+len(errs)); raise SystemExit(1 if sale or errs else 0)
