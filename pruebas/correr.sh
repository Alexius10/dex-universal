#!/bin/bash
export PYTHONPATH=/home/claude/pruebas/shim
for i in $(seq 9 76); do for f in test$i.py test${i}b.py test${i}c.py test${i}vh.py; do [ $f = test45b.py ] && continue; [ -f $f ] || continue; [ $f = test26.py ] && continue; [ $f = test54.py ] && continue; timeout 400 python3 $f > out_$f.txt 2>&1; echo "$f $?" >> resultados.txt; done; done
for f in test74.py test75.py test76.py; do timeout 400 python3 $f /home/claude/roms/vh.gba > out_${f%.py}_vh2.txt 2>&1; echo "$f vh $?" >> resultados.txt; done
for f in test77.py test78.py test79.py test80.py test81.py test82.py; do for r in /home/claude/roms/fr/pkrofu.gba /home/claude/roms/vh.gba; do timeout 500 python3 $f $r > out_${f%.py}_$(basename $r .gba).txt 2>&1; echo "$f $(basename $r) $?" >> resultados.txt; done; done
timeout 500 python3 test83.py /home/claude/roms/em/ind-pes.gba > out_test83.txt 2>&1; echo "test83 em $?" >> resultados.txt
for r in /home/claude/roms/cr/*.gbc /home/claude/roms/fr/pkrofu.gba /home/claude/roms/vh.gba /home/claude/roms/em/ind-pes.gba; do node test84.mjs "$r" > "out_test84_$(basename "$r" | cut -c1-8 | tr -d " ").txt" 2>&1; echo "test84 $(basename "$r") $?" >> resultados.txt; done
node test86.mjs > out_test86.txt 2>&1; echo "test86 $?" >> resultados.txt
for r in /home/claude/roms/em/ind-pes.gba /home/claude/roms/fr/pkrofu.gba /home/claude/roms/vh.gba /home/claude/roms/rs/rubi.gba /home/claude/roms/rs/zafiro.gba; do node test87.mjs "$r" > "out_test87_$(basename $r).txt" 2>&1; echo "test87 $(basename $r) $?" >> resultados.txt; done
timeout 600 python3 test80.py /home/claude/roms/em/ind-pes.gba > out_test80_em.txt 2>&1; echo "test80 em $?" >> resultados.txt
for r in /home/claude/roms/fr/pkrofu.gba /home/claude/roms/vh.gba; do timeout 900 node todo2.mjs "$r" > "out_todo2_$(basename $r).txt" 2>&1; echo "todo2 $(basename $r) $?" >> resultados.txt; done
timeout 900 node todoe.mjs /home/claude/roms/em/ind-pes.gba > out_todoe.txt 2>&1; echo "todoe $?" >> resultados.txt
timeout 400 python3 test85.py /home/claude/roms/em/ind-pes.gba "Danza Lluvia" > out_test85.txt 2>&1; echo "test85 $?" >> resultados.txt
timeout 400 python3 test88.py > out_test88.txt 2>&1; echo "test88 $?" >> resultados.txt
node test89.mjs > out_test89.txt 2>&1; echo "test89 $?" >> resultados.txt
timeout 900 python3 test90.py > out_test90.txt 2>&1; echo "test90 $?" >> resultados.txt
node test91.mjs > out_test91.txt 2>&1; echo "test91 $?" >> resultados.txt
node test91.mjs "/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc" > out_test91c.txt 2>&1; echo "test91c $?" >> resultados.txt
timeout 600 python3 test92.py > out_test92.txt 2>&1; echo "test92 $?" >> resultados.txt
timeout 900 node todoe.mjs /home/claude/roms/rs/rubi.gba > out_todoe_rubi.txt 2>&1; echo "todoe_rubi $?" >> resultados.txt
timeout 900 node todoe.mjs /home/claude/roms/rs/zafiro.gba > out_todoe_zafiro.txt 2>&1; echo "todoe_zafiro $?" >> resultados.txt
timeout 1200 python3 test93.py /home/claude/roms/rs/rubi.gba > out_test93r.txt 2>&1; echo "test93r $?" >> resultados.txt
timeout 1200 python3 test93.py /home/claude/roms/rs/zafiro.gba > out_test93z.txt 2>&1; echo "test93z $?" >> resultados.txt
timeout 1200 python3 auditar.py ru za > out_auditar_rs.txt 2>&1; echo "auditar_rs $?" >> resultados.txt
node test94.mjs > out_test94.txt 2>&1; echo "test94 $?" >> resultados.txt
for r in /home/claude/roms/rs/rubi.gba /home/claude/roms/rs/zafiro.gba; do timeout 400 python3 test95.py $r > out_test95_$(basename $r .gba).txt 2>&1; echo "test95 $(basename $r) $?" >> resultados.txt; done
node test96.mjs > out_test96.txt 2>&1; echo "test96 $?" >> resultados.txt
for r in /home/claude/roms/rs/rubi.gba /home/claude/roms/rs/zafiro.gba; do timeout 600 python3 test97.py $r > out_test97_$(basename $r .gba).txt 2>&1; echo "test97 $(basename $r) $?" >> resultados.txt; done
for r in /home/claude/roms/em/ind-pes.gba /home/claude/roms/fr/pkrofu.gba /home/claude/roms/vh.gba /home/claude/roms/rs/rubi.gba /home/claude/roms/rs/zafiro.gba; do timeout 900 node test98.mjs $r > out_test98_$(basename $r .gba).txt 2>&1; echo "test98 $(basename $r) $?" >> resultados.txt; done
timeout 300 node ida.mjs > out_ida.txt 2>&1; grep -q "fallos 0" out_ida.txt; echo "ida gen2 $?" >> resultados.txt
timeout 300 node mej.mjs > out_mej.txt 2>&1; grep -q "fallos 0" out_mej.txt; echo "mej gen2 $?" >> resultados.txt
timeout 500 python3 opl.py > out_opl.txt 2>&1; echo "opl oro-plata $?" >> resultados.txt
node test99.mjs > out_test99.txt 2>&1; echo "test99 $?" >> resultados.txt
timeout 900 node fuzz.mjs cristal,oro,plata,frlg,vh,e,rubi,zafiro,am,pt,dia,per,hgss,ss 2 $((RANDOM)) > out_fuzz.txt 2>&1; echo "fuzz $?" >> resultados.txt
mkdir -p /tmp/gs /tmp/fz; PYTHONPATH=shim timeout 900 python3 mono.py cr,em 150 $((RANDOM)) > out_mono.txt 2>&1; echo "mono $?" >> resultados.txt
node test100.mjs > out_test100.txt 2>&1; echo "test100 $?" >> resultados.txt
for t in 101 103 104 105 107 109; do node test$t.mjs > out_test$t.txt 2>&1; echo "test$t $?" >> resultados.txt; done
PYTHONPATH=shim timeout 300 python3 test102.py > out_test102.txt 2>&1; echo "test102 $?" >> resultados.txt
PYTHONPATH=shim timeout 300 python3 test106.py > out_test106.txt 2>&1; echo "test106 $?" >> resultados.txt
PYTHONPATH=shim timeout 400 python3 test110.py > out_test110.txt 2>&1; echo "test110 $?" >> resultados.txt
timeout 600 node test111.mjs > out_test111.txt 2>&1; echo "test111 $?" >> resultados.txt
PYTHONPATH=shim timeout 600 python3 test112.py > out_test112.txt 2>&1; echo "test112 $?" >> resultados.txt
timeout 900 node test114.mjs > out_test114.txt 2>&1; echo "test114 $?" >> resultados.txt
PYTHONPATH=shim timeout 600 python3 test115.py > out_test115.txt 2>&1; echo "test115 $?" >> resultados.txt
timeout 900 node test116.mjs > out_test116.txt 2>&1; echo "test116 $?" >> resultados.txt
PYTHONPATH=shim timeout 600 python3 test117.py > out_test117.txt 2>&1; echo "test117 $?" >> resultados.txt
for g in am cristal oro frlg e rubi pt dia per hgss ss bw b2w2; do timeout 300 node test113.mjs $g > out_test113_$g.txt 2>&1; echo "test113_$g $?" >> resultados.txt; done
PYTHONPATH=shim timeout 300 python3 test108.py > out_test108.txt 2>&1; echo "test108 $?" >> resultados.txt
node --max-old-space-size=3500 solo.mjs > out_solo.txt 2>&1; echo "solo $?" >> resultados.txt
timeout 600 node --max-old-space-size=3500 espacio.mjs > out_espacio.txt 2>&1; echo "espacio $?" >> resultados.txt
timeout 900 node --max-old-space-size=3500 todopt.mjs $((RANDOM)) > out_todopt.txt 2>&1; echo "todopt $?" >> resultados.txt
PYTHONPATH=shim timeout 400 python3 ancho.py > out_ancho.txt 2>&1; echo "ancho $?" >> resultados.txt
PYTHONPATH=shim timeout 900 python3 solo_ui.py cr,em,pt,di,hg > out_solo_ui.txt 2>&1; echo "solo_ui $?" >> resultados.txt
timeout 600 python3 test118.py > out_test118.txt 2>&1; echo "test118 $?" >> resultados.txt
timeout 600 node --max-old-space-size=3500 test119.mjs > out_test119.txt 2>&1; echo "test119 $?" >> resultados.txt
PYTHONPATH=shim timeout 500 python3 test120.py > out_test120.txt 2>&1; echo "test120 $?" >> resultados.txt
node test121.mjs > out_test121.txt 2>&1; echo "test121 $?" >> resultados.txt
PYTHONPATH=shim timeout 580 python3 test122.py > out_test122.txt 2>&1; echo "test122 $?" >> resultados.txt
timeout 1200 node rotas.mjs todos 5 > out_rotas.txt 2>&1; echo "rotas $?" >> resultados.txt
node test123.mjs > out_test123.txt 2>&1; echo "test123 $?" >> resultados.txt
PYTHONPATH=shim timeout 580 python3 test124.py > out_test124.txt 2>&1; echo "test124 $?" >> resultados.txt
node test125.mjs > out_test125.txt 2>&1; echo "test125 $?" >> resultados.txt
timeout 580 python3 test126.py > out_test126.txt 2>&1; echo "test126 $?" >> resultados.txt
timeout 900 python3 test127.py > out_test127.txt 2>&1; echo "test127 $?" >> resultados.txt
node test128.mjs > out_test128.txt 2>&1; echo "test128 $?" >> resultados.txt
timeout 580 python3 test129.py > out_test129.txt 2>&1; echo "test129 $?" >> resultados.txt
PYTHONPATH=shim timeout 580 python3 test130.py > out_test130.txt 2>&1; echo "test130 $?" >> resultados.txt
for g in diamante perla; do PYTHONPATH=shim timeout 580 python3 test115.py /home/claude/roms/dp/$g.nds > out_test115_$g.txt 2>&1; echo "test115 $g $?" >> resultados.txt; timeout 900 node todopt.mjs $((RANDOM)) /home/claude/roms/dp/$g.nds > out_todopt_$g.txt 2>&1; echo "todopt $g $?" >> resultados.txt; done
timeout 580 python3 test131.py > out_test131.txt 2>&1; echo "test131 $?" >> resultados.txt
node test132.mjs > out_test132.txt 2>&1; echo "test132 $?" >> resultados.txt
node test133.mjs > out_test133.txt 2>&1; echo "test133 $?" >> resultados.txt
node test134.mjs > out_test134.txt 2>&1; echo "test134 $?" >> resultados.txt
PYTHONPATH=shim timeout 580 python3 test135.py > out_test135.txt 2>&1; echo "test135 $?" >> resultados.txt
node test136.mjs > out_test136.txt 2>&1; echo "test136 $?" >> resultados.txt
PYTHONPATH=shim timeout 580 python3 test137.py > out_test137.txt 2>&1; echo "test137 $?" >> resultados.txt
node test138.mjs > out_test138.txt 2>&1; echo "test138 $?" >> resultados.txt
node test139.mjs > out_test139.txt 2>&1; echo "test139 $?" >> resultados.txt
PYTHONPATH=shim timeout 580 python3 test140.py > out_test140.txt 2>&1; echo "test140 $?" >> resultados.txt
for x in hgss ss sinnoh; do node --expose-gc test141.mjs $x > out_test141_$x.txt 2>&1; echo "test141 $x $?" >> resultados.txt; done
timeout 590 node lleno.mjs > out_lleno.txt 2>&1; echo "lleno $?" >> resultados.txt
PYTHONPATH=shim timeout 580 python3 test142.py > out_test142.txt 2>&1; echo "test142 $?" >> resultados.txt
for x in "cr/Pokemon - Edicion Cristal (Spain).gbc|3" "gs/oro.gbc|4" "gs/plata.gbc|4" "fr/pkrofu.gba|5" "vh.gba|5" "em/ind-pes.gba|5" "rs/rubi.gba|5" "rs/zafiro.gba|5" "pt/platino_nointro.nds|20" "dp/diamante.nds|20" "ds/hgss.nds|15" "ds/ss.nds|15"; do f=${x%|*}; timeout 590 node --expose-gc barrido.mjs "/home/claude/roms/$f" ${x#*|} $RANDOM > "out_barrido_$(basename "$f").txt" 2>&1; echo "barrido $(basename "$f" | tr ' ' '_') $?" >> resultados.txt; done
timeout 590 python3 textos.py > out_textos.txt 2>&1; echo "textos $?" >> resultados.txt
for m in "datos 320,360" "fichas 360 cristal platino escarlata-purpura" "extra 360 /home/claude/roms/em/ind-pes.gba" "hack 360 /home/claude/roms/em/ind-pes.gba" "hack 360 /home/claude/roms/pt/platino_nointro.nds" "hack 360 /home/claude/roms/ds/hgss.nds"; do timeout 900 python3 solapes.py $m > "out_solapes_${m%% *}.txt" 2>&1; echo "solapes $m $?" >> resultados.txt; done
for x in cristal oro frlg e rubi pt dia hgss datos; do node test143.mjs $x > out_test143_$x.txt 2>&1; echo "test143 $x $?" >> resultados.txt; done
PYTHONPATH=shim timeout 580 python3 test144.py > out_test144.txt 2>&1; echo "test144 $?" >> resultados.txt
for x in hgss ss; do node test145.mjs $x > out_test145_$x.txt 2>&1; echo "test145 $x $?" >> resultados.txt; done
PYTHONPATH=shim timeout 580 python3 test146.py > out_test146.txt 2>&1; echo "test146 $?" >> resultados.txt
node repetidos.mjs > out_repetidos.txt 2>&1; echo "repetidos $?" >> resultados.txt
PYTHONPATH=shim timeout 580 python3 test147.py > out_test147.txt 2>&1; echo "test147 $?" >> resultados.txt
for g in hgss ss; do node --max-old-space-size=5000 test116.mjs $g > out_test116_$g.txt 2>&1; echo "test116 $g $?" >> resultados.txt; done
for g in hgss ss; do timeout 1500 node --max-old-space-size=5000 todopt.mjs $((RANDOM)) /home/claude/roms/ds/$g.nds > out_todopt_$g.txt 2>&1; echo "todopt $g $?" >> resultados.txt; timeout 1500 node --max-old-space-size=5000 espacio.mjs /home/claude/roms/ds/$g.nds > out_espacio_$g.txt 2>&1; echo "espacio $g $?" >> resultados.txt; done
for g in hgss; do PYTHONPATH=shim timeout 580 python3 test117.py /home/claude/roms/ds/$g.nds > out_test117_$g.txt 2>&1; echo "test117 $g $?" >> resultados.txt; done
for g in negro blanco; do R=/home/claude/roms/ds/nb/$g.nds; for p in mejoras nivel; do timeout 580 node --max-old-space-size=5000 bw-mejoras.mjs $g $p > out_bwmej_${g}_$p.txt 2>&1; echo "bw-mejoras $g $p $?" >> resultados.txt; done
timeout 580 node --max-old-space-size=5000 bw-eventos.mjs $g > out_bwev_$g.txt 2>&1; echo "bw-eventos $g $?" >> resultados.txt
timeout 580 node --max-old-space-size=5000 bw-botiquin.mjs $g > out_bwbot_$g.txt 2>&1; echo "bw-botiquin $g $?" >> resultados.txt
timeout 580 node --max-old-space-size=5000 bw-rapido.mjs $g > out_bwrap_$g.txt 2>&1; echo "bw-rapido $g $?" >> resultados.txt
timeout 580 node --max-old-space-size=5000 bw-vecinos.mjs $g > out_bwvec_$g.txt 2>&1; echo "bw-vecinos $g $?" >> resultados.txt
timeout 580 node --max-old-space-size=5000 bw-metro.mjs $g > out_bwmet_$g.txt 2>&1; echo "bw-metro $g $?" >> resultados.txt
timeout 580 node --max-old-space-size=5000 bw-individual.mjs $g > out_bwind_$g.txt 2>&1; echo "bw-individual $g $?" >> resultados.txt
node --max-old-space-size=5000 bw-nombres.mjs $g > out_bwnom_$g.txt 2>&1; echo "bw-nombres $g $?" >> resultados.txt; timeout 900 node --max-old-space-size=5000 todopt.mjs $((RANDOM)) $R > out_todopt_$g.txt 2>&1; echo "todopt $g $?" >> resultados.txt
timeout 900 node --max-old-space-size=5000 espacio.mjs $R > out_espacio_$g.txt 2>&1; echo "espacio $g $?" >> resultados.txt; timeout 900 node --expose-gc --max-old-space-size=5000 barrido.mjs $R 25 $((RANDOM%25)) > out_barrido_$g.txt 2>&1; echo "barrido $g $?" >> resultados.txt; done
for g in bw blanco; do timeout 900 node --max-old-space-size=5000 fuzz.mjs $g 6 $((RANDOM)) > out_fuzz_$g.txt 2>&1; echo "fuzz $g $?" >> resultados.txt; done
PYTHONPATH=shim timeout 580 python3 bw-vecinos-ui.py > out_bwvecui.txt 2>&1; echo "bw-vecinos-ui $?" >> resultados.txt; PYTHONPATH=shim timeout 580 python3 bw-rapido-ui.py > out_bwrapui.txt 2>&1; echo "bw-rapido-ui $?" >> resultados.txt; PYTHONPATH=shim timeout 580 python3 bw-metro-ui.py > out_bwmetui.txt 2>&1; echo "bw-metro-ui $?" >> resultados.txt
PYTHONPATH=shim timeout 580 python3 bw-ui.py > out_bwui.txt 2>&1; echo "bw-ui $?" >> resultados.txt
for g in negro2 blanco2; do timeout 580 node --max-old-space-size=5000 b2-datos.mjs $g > out_b2dat_$g.txt 2>&1; echo "b2-datos $g $?" >> resultados.txt
for q in mejoras sola1 sola2 nivel; do timeout 580 node --expose-gc --max-old-space-size=3500 b2-mejoras.mjs $g $q > out_b2mej_${g}_$q.txt 2>&1; echo "b2-mejoras $g $q $?" >> resultados.txt; done
for q in mano azar; do timeout 580 node --expose-gc --max-old-space-size=3500 b2-metro.mjs $g $q > out_b2met_${g}_$q.txt 2>&1; echo "b2-metro $g $q $?" >> resultados.txt; done
timeout 580 node --expose-gc --max-old-space-size=3500 b2-rapido.mjs $g > out_b2rap_$g.txt 2>&1; echo "b2-rapido $g $?" >> resultados.txt
timeout 580 node --max-old-space-size=5000 b2-obtener.mjs $g > out_b2obt_$g.txt 2>&1; echo "b2-obtener $g $?" >> resultados.txt
for q in todo otros exclusivos nombres; do timeout 580 node --expose-gc --max-old-space-size=3500 b2-encuentros.mjs $g $q > out_b2enc_${g}_$q.txt 2>&1; echo "b2-encuentros $g $q $?" >> resultados.txt; done
timeout 580 node --expose-gc --max-old-space-size=3500 b2-cierre.mjs $g $((RANDOM)) > out_b2cie_$g.txt 2>&1; echo "b2-cierre $g $?" >> resultados.txt
timeout 1200 node --expose-gc --max-old-space-size=3500 barrido.mjs /home/claude/roms/ds/nb/$g.nds 25 $((RANDOM%25)) > out_barrido_$g.txt 2>&1; echo "barrido $g $?" >> resultados.txt
for q in 1 2 3; do timeout 900 node --expose-gc --max-old-space-size=3500 fuzz.mjs $g 2 $((RANDOM)) > out_fuzz_$g$q.txt 2>&1; echo "fuzz $g $q $?" >> resultados.txt; done; done
PYTHONPATH=shim timeout 580 python3 b2-ui.py > out_b2ui.txt 2>&1; echo "b2-ui $?" >> resultados.txt; PYTHONPATH=shim timeout 580 python3 b2-ui2.py > out_b2ui2.txt 2>&1; echo "b2-ui2 $?" >> resultados.txt
PYTHONPATH=shim timeout 580 python3 b2-ui3.py > out_b2ui3.txt 2>&1; echo "b2-ui3 $?" >> resultados.txt; PYTHONPATH=shim timeout 580 python3 b2-ui4.py > out_b2ui4.txt 2>&1; echo "b2-ui4 $?" >> resultados.txt; for g in negro2 blanco2; do PYTHONPATH=shim timeout 580 python3 b2-metro-ui.py $g > out_b2metui_$g.txt 2>&1; echo "b2-metro-ui $g $?" >> resultados.txt; done; PYTHONPATH=shim timeout 580 python3 b2-rapido-ui.py > out_b2rapui.txt 2>&1; echo "b2-rapido-ui $?" >> resultados.txt
for f in "cr/Pokemon - Edicion Cristal (Spain).gbc" gs/oro.gbc gs/plata.gbc fr/pkrofu.gba vh em/ind-pes.gba rs/rubi.gba rs/zafiro.gba pt/platino_nointro.nds dp/perla.nds ds/hgss.nds ds/ss.nds ds/nb/negro.nds ds/nb/blanco.nds ds/nb/negro2.nds ds/nb/blanco2.nds; do n=$(basename "$f" | tr ' ' '_'); timeout 580 node --expose-gc --max-old-space-size=3500 azar202.mjs "$f" $((RANDOM)) > "out_azar202_$n.txt" 2>&1; echo "azar202 $n $?" >> resultados.txt; done
PYTHONPATH=shim timeout 400 python3 ui202.py > out_ui202.txt 2>&1; echo "ui202 $?" >> resultados.txt
for f in "cr/Pokemon - Edicion Cristal (Spain).gbc" gs/oro.gbc gs/plata.gbc fr/pkrofu.gba vh em/ind-pes.gba rs/rubi.gba rs/zafiro.gba pt/platino_nointro.nds dp/diamante.nds dp/perla.nds ds/hgss.nds ds/ss.nds ds/nb/negro.nds ds/nb/blanco.nds ds/nb/negro2.nds ds/nb/blanco2.nds; do n=$(basename "$f" | tr ' ' '_'); timeout 580 node --expose-gc --max-old-space-size=3500 vario203.mjs "$f" > "out_vario203_$n.txt" 2>&1; echo "vario203 $n $?" >> resultados.txt; done
for j in cristal esmeralda negro; do PYTHONPATH=shim timeout 400 python3 ui203.py $j > out_ui203_$j.txt 2>&1; echo "ui203 $j $?" >> resultados.txt; done
# v2.03: el código que queda en la ROM, ejecutado miles de veces
for f in "cr/Pokemon - Edicion Cristal (Spain).gbc" gs/oro.gbc; do node --expose-gc vario203.mjs "$f" 8 /tmp/_v2.gbc > /dev/null 2>&1; timeout 500 python3 vario2sim.py /tmp/_v2.gbc 8 20000 > out_vario2.txt 2>&1; echo "vario2sim $(basename "$f" | tr ' ' '_') $?" >> resultados.txt; done
for q in "fr/pkrofu.gba frlab2" "vh vhhab" "em/ind-pes.gba emruta101" "rs/rubi.gba rsruta101" "rs/zafiro.gba zafcamion"; do set -- $q; node --expose-gc --max-old-space-size=3500 vario203.mjs $1 16 /tmp/_v3.gba > /dev/null 2>&1; timeout 500 python3 vario3uni.py /tmp/_v3.gba ../laboratorio/gba/$2.st 16 > out_vario3.txt 2>&1; echo "vario3uni $2 $?" >> resultados.txt; done
# v2.04: que ningún juego enseñe opciones de otro
for g in am cr or pl rf vh es ru za pt di pe hg ss ng bl n2 b2; do timeout 300 python3 mezcla204.py $g > out_mezcla_$g.txt 2>&1; echo "mezcla204 $g $?" >> resultados.txt; done
for f in em/ind-pes.gba fr/pkrofu.gba vh rs/rubi.gba rs/zafiro.gba; do node --expose-gc suyas204.mjs $f > out_suyas.txt 2>&1; echo "suyas204 $(basename $f) $?" >> resultados.txt; done
# v2.05: llenar cajas de Huevos (las partidas están fuera del repositorio)
for g in negro blanco negro-usuario negro2 blanco2 platino-usuario diamante perla heartgold soulsilver; do node organizar206.mjs /home/claude/partidas/$g.sav $RANDOM > out_org_$g.txt 2>&1; echo "organizar206 $g $?" >> resultados.txt; node huevos205.mjs /home/claude/partidas/$g.sav $RANDOM > out_hue_$g.txt 2>&1; echo "huevos205 $g $?" >> resultados.txt; done
PYTHONPATH=shim timeout 400 python3 ui205.py /home/claude/partidas/negro-usuario.sav /tmp/_u205.sav > out_ui205.txt 2>&1; echo "ui205 oficial $?" >> resultados.txt
PYTHONPATH=shim timeout 400 python3 ui205.py /home/claude/partidas/negro.sav /tmp/_u205.sav /home/claude/roms/ds/nb/negro.nds > out_ui205r.txt 2>&1; echo "ui205 rom $?" >> resultados.txt
# v2.06: editor de partidas en Negro 2 y Blanco 2, organizar, y datos oficiales frente a las ROM
PYTHONPATH=shim timeout 400 python3 ui205.py /home/claude/partidas/negro2.sav /tmp/_u205.sav > out_ui205n2.txt 2>&1; echo "ui205 negro2 $?" >> resultados.txt
PYTHONPATH=shim timeout 400 python3 ui205.py /home/claude/partidas/blanco2.sav /tmp/_u205.sav /home/claude/roms/ds/nb/blanco2.nds > out_ui205b2.txt 2>&1; echo "ui205 rom blanco2 $?" >> resultados.txt
for q in "negro2 blanco" "negro-usuario blanco2"; do set -- $q; PYTHONPATH=shim timeout 400 python3 ui206.py /home/claude/partidas/$1.sav /tmp/_u206.sav /home/claude/partidas/$2.sav > out_ui206_$1.txt 2>&1; echo "ui206 $1 $?" >> resultados.txt; done
for f in "am/Pokemon - Edicion Amarilla - Edicion Especial Pikachu (Spain) (GBC,SGB Enhanced).gb" "cr/Pokemon - Edicion Cristal (Spain).gbc" gs/oro.gbc rs/rubi.gba em/ind-pes.gba fr/pkrofu.gba pt/platino_nointro.nds dp/diamante.nds ds/hgss.nds ds/nb/negro.nds ds/nb/negro2.nds; do for q in esp206 pp206; do timeout 300 node --expose-gc --max-old-space-size=3500 $q.mjs "$f" > out_$q.txt 2>&1; echo "$q $(basename "$f") $?" >> resultados.txt; done; done
# v2.07: partidas de Diamante, Perla y Platino
for q in "platino-usuario diamante" "diamante platino-usuario" "perla negro"; do set -- $q; PYTHONPATH=shim timeout 400 python3 ui206.py /home/claude/partidas/$1.sav /tmp/_u206.sav /home/claude/partidas/$2.sav > out_ui206_$1.txt 2>&1; echo "ui206 $1 $?" >> resultados.txt; done
PYTHONPATH=shim timeout 400 python3 ui205.py /home/claude/partidas/platino-usuario.sav /tmp/_u205.sav /home/claude/roms/pt/platino_nointro.nds > out_ui205pt.txt 2>&1; echo "ui205 rom platino $?" >> resultados.txt
PYTHONPATH=shim timeout 400 python3 ui205.py /home/claude/partidas/perla.sav /tmp/_u205.sav > out_ui205pe.txt 2>&1; echo "ui205 perla $?" >> resultados.txt
for g in fr/pkrofu.gba vh; do timeout 300 node ekans207.mjs $g > out_ekans.txt 2>&1; echo "ekans207 $g $?" >> resultados.txt; done
for g in heartgold soulsilver; do node hgss209.mjs /home/claude/partidas/$g.sav $RANDOM > out_hgss209_$g.txt 2>&1; echo "hgss209 $g $?" >> resultados.txt; done
PYTHONPATH=shim timeout 400 python3 ui205.py /home/claude/partidas/heartgold.sav /tmp/_u205.sav /home/claude/roms/ds/hgss.nds > out_ui205hg.txt 2>&1; echo "ui205 rom heartgold $?" >> resultados.txt
PYTHONPATH=shim timeout 400 python3 ui205.py /home/claude/partidas/soulsilver.sav /tmp/_u205.sav > out_ui205ss.txt 2>&1; echo "ui205 soulsilver $?" >> resultados.txt
for q in "heartgold platino-usuario" "soulsilver negro"; do set -- $q; PYTHONPATH=shim timeout 400 python3 ui206.py /home/claude/partidas/$1.sav /tmp/_u206.sav /home/claude/partidas/$2.sav > out_ui206_$1.txt 2>&1; echo "ui206 $1 $?" >> resultados.txt; done
PYTHONPATH=shim timeout 300 python3 ui209.py /home/claude/partidas/soulsilver.sav /tmp/_u209.sav /home/claude/partidas/platino-usuario.sav > out_ui209.txt 2>&1; echo "ui209 $?" >> resultados.txt
# v2.10: partidas de Rubí, Zafiro y Esmeralda
for q in "esmeralda em/ind-pes.gba" "rubi rs/rubi.gba" "zafiro rs/zafiro.gba"; do set -- $q; node rse210.mjs /home/claude/partidas/$1.sav /home/claude/roms/$2 $RANDOM > out_rse210_$1.txt 2>&1; echo "rse210 $1 $?" >> resultados.txt; node organizar206.mjs /home/claude/partidas/$1.sav $RANDOM > out_org_$1.txt 2>&1; echo "organizar206 $1 $?" >> resultados.txt; done
for q in "esmeralda em/ind-pes.gba" "rubi rs/rubi.gba" "zafiro"; do set -- $q; PYTHONPATH=shim timeout 400 python3 ui210.py /home/claude/partidas/$1.sav /tmp/_u210.sav ${2:+/home/claude/roms/$2} > out_ui210_$1.txt 2>&1; echo "ui210 $1 $?" >> resultados.txt; done
PYTHONPATH=shim timeout 400 python3 ui206.py /home/claude/partidas/platino-usuario.sav /tmp/_u206.sav /home/claude/partidas/esmeralda.sav > out_ui206_e.txt 2>&1; echo "ui206 platino-esmeralda $?" >> resultados.txt
PYTHONPATH=shim timeout 400 python3 cambio210.py > out_cambio210.txt 2>&1; echo "cambio210 $?" >> resultados.txt
echo FIN >> resultados.txt
