#!/bin/bash
# Opens the reserved fonts, once: extraction, three engines, numbers and sheets under neutral names.
# reservadas.sh <study folder> <worktree today> <worktree l1> <blind folder>
set -e
E=$(cd "$1" && pwd); F="jost zillaslab plaster jersey10 literata"; R=$PWD
[ -e "$E/datos/jost.control.json" ] && { echo "already open"; exit 1; }
for f in $F; do
  ax=$(uv run --quiet --project pipeline python -I -c "import sys; from fontTools.ttLib import TTFont; t=TTFont(sys.argv[1]); print('wght=400' if 'fvar' in t and any(a.axisTag=='wght' for a in t['fvar'].axes) else '')" "$E/fuentes/$f/font.ttf")
  uv run --quiet --project pipeline python -I scripts/limites/extraer.py "$E/fuentes/$f/font.ttf" "$E/datos/$f.control.json" noHO $ax
  uv run --quiet --project pipeline python -I scripts/limites/extraer.py "$E/fuentes/$f/font.ttf" "$E/datos/$f.oculto.json" abcdefghijklmpqrstuvwxyzABCDEFGIJKLMNPQRSTUVWXYZ $ax
done
one() { for f in $F; do (cd "$1" && bun scripts/limites/comparar.ts "$E" "$2" $f >/dev/null 2>"$E/tmp/$f.$2.err" || echo "$f $2 BROKEN"); done; }
one "$2" fase0 & one "$3" l1 & one "$R" l2 & wait
mkdir -p "$4"
python3 - "$E" "$4" <<'P'
import json,random,shutil,sys,os
E,C=sys.argv[1:]; F='jost zillaslab plaster jersey10 literata'.split(); R=random.SystemRandom(); key={}; order=F[:]; R.shuffle(order)
for f in F:
    d={}
    for t in('fase0','l1','l2'):
        p=f'{E}/datos/{f}.{t}.json'
        if os.path.exists(p): d[t]=json.load(open(p))['rows']
    m=lambda t:(sum(r['edge'] for r in d[t])/len(d[t]),sum(r['toSans']<r['toOwn'] for r in d[t]),sum(r['how']=='perillas' for r in d[t]))
    dif=lambda a,b:sum(x['edge']!=y['edge'] for x,y in zip(d[a],d[b]))
    print(f,{t:'edge %.1f sans %d perillas %d'%m(t) for t in d},'cambian L1',dif('fase0','l1'),'L2',dif('l1','l2'))
for c,f in zip('ABCDE',order):
    v=['fase0','l2']; R.shuffle(v)
    for i,t in enumerate(v):
        key[f'{c}{i+1}']=[f,t]
        for k in('min','may'): shutil.copy(f'{E}/laminas/{f}-{k}.{t}.png',f'{C}/{c}{i+1}-{k}.png')
json.dump(key,open(f'{E}/tmp/clave-reservadas.json','w'))
P
