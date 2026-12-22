import json,sys,io
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'pipeline'))
from fontlab.compile import compile_variable
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.boundsPen import BoundsPen
import base64
for i in ['neutra','humanista']:
    ref=json.load(open(f'{i}-ref.json'))
    for n in ['hoy','mas600','mas567']:
        r=compile_variable(json.load(open(f'{i}-{n}.json')))
        ttf=next(v for k,v in r.items() if isinstance(v,bytes) and v[:4]!=b'wOF2'); w=next((len(v) for v in r.values() if isinstance(v,bytes) and v[:4]==b'wOF2'),None)
        out=[]
        for loc in ('550','700'):
            f=instantiateVariableFont(TTFont(io.BytesIO(ttf)),{'wght':float(loc)}); gs=f.getGlyphSet(); a=b=0; j=None
            for g,m in ref[loc].items():
                if g not in gs or m['yMax'] is None: continue
                p=BoundsPen(gs); gs[g].draw(p)
                if not p.bounds: continue
                d=max(abs(p.bounds[0]-m['xMin']),abs(p.bounds[1]-m['yMin']),abs(p.bounds[2]-m['xMax']),abs(p.bounds[3]-m['yMax'])); da=abs(f['hmtx'][g][0]-m['adv'])
                a+=d>=5; b+=da>=3
                if g=='j': j=(round(m['adv']),f['hmtx'][g][0])
            out.append(f'{loc}: caja≥5u {a}, avance≥3u {b}, j motor/archivo {j}')
        print(i,n,f'woff2 {w and round(w/1024,1)} KB, ttf {round(len(ttf)/1024,1)} KB |',' | '.join(out))
