const R=`${import.meta.dir}/../../packages`
const E=await import(`${R}/engine/src/index.ts`) as any
const {STARTS}=await import(`${R}/lettering/src/starts.ts`) as any
for(const id of ['neutra','humanista']){const p=STARTS.find((s:any)=>s.id===id).make('x','Prueba')
 const mk=(w:number)=>({id:`w${w}`,name:`W${w}`,location:{wght:w},params:E.paramsAt(p,{wght:w})})
 const sorted=(ws:number[])=>[...p.masters,...ws.map(mk)].sort((a:any,b:any)=>a.location.wght-b.location.wght)
 for(const [n,ws] of [['hoy',[]],['mas600',[600]],['mas567',[500,600,700]]] as any) await Bun.write(`${id}-${n}.json`,JSON.stringify(E.projectToIR({...p,masters:sorted(ws)})))
 const ref=Object.fromEntries([550,700].map(w=>[w,Object.fromEntries(E.buildMaster(p,mk(w)).map((g:any)=>[g.name,{adv:g.advance,yMax:g.contours.length?g.yMax:null,xMin:g.contours.length?g.xMin:null,xMax:g.contours.length?g.xMax:null,yMin:g.contours.length?g.yMin:null}]))]))
 await Bun.write(`${id}-ref.json`,JSON.stringify(ref))}
