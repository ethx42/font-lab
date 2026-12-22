const R=`${import.meta.dir}/../../packages`
const E=await import(`${R}/engine/src/index.ts`) as any
const {STARTS}=await import(`${R}/lettering/src/starts.ts`) as any
const {frameOf}=await import(`${R}/engine/src/drawing.ts`) as any
const r=(x:number,d=2)=>+x.toFixed(d)
// ---------- 1 confusion, today and with structural repairs
const base=E.newProject('x','Lab')
const dm=E.defaultMaster(base), q=dm.params
const conf=(p:any,mid:string,viewing:string)=>{const m=p.masters.find((x:any)=>x.id===mid);const b=E.buildForChecks({...p,masters:[m]})[0];const t=performance.now();const c=E.confusionMatrix(E.fontForMaster(p,b),{sizes:[12],viewing,top:2000}).sizes[0];return{ms:performance.now()-t,get:(a:string,z:string)=>{const h=c.top.find((x:any)=>(x.a===a&&x.b===z)||(x.a===z&&x.b===a));return h?r(h.score):null},over:c.top.filter((x:any)=>x.score>=.9).length,top:[...c.top].sort((x:any,y:any)=>y.score-x.score).slice(0,6).map((x:any)=>`${x.a}/${x.b} ${r(x.score)}`)}}
const S=(d:string[],side=60)=>({drawing:{kind:'strokes',strokes:d.map(d=>({d})),ref:frameOf(q),lsb:side,rsb:side}})
const A=q.ascender,C=q.capHeight,h=q.weight/2
const lTail=S([`M 0 ${A} L 0 150 C 0 70 40 ${h} 110 ${h} L 150 ${h}`],70)
const Ibars=S([`M 130 0 L 130 ${C}`,`M 0 ${C-h} L 260 ${C-h}`,`M 0 ${h} L 260 ${h}`],50)
const g0=E.buildForChecks({...base,masters:[dm]})[0].glyphs.find((g:any)=>g.name==='zero')
const pairs=[['I','l'],['I','1'],['l','1'],['O','0'],['0','8'],['5','S'],['6','8'],['8','B'],['O','Q']]
for(const [name,p] of [['hoy',base],['l con cola + I con barras',{...base,glyphEdits:{l:lTail,I:Ibars}}]] as any)
 for(const mid of ['regular','bold']) for(const v of ['reading','glance']){const c=conf(p,mid,v);console.log(name,mid,v,Math.round(c.ms)+'ms','≥.90:',c.over,pairs.map(([a,b])=>`${a}${b} ${c.get(a,b)}`).join(' '),'| top',c.top.join(', '))}
const chk=(p:any)=>E.runChecks(p).filter((c:any)=>c.severity!=='info').map((c:any)=>c.id)
console.log('checks hoy',chk(base),'| reparada',chk({...base,glyphEdits:{l:lTail,I:Ibars}}))
// ---------- 2 engine vs linear blend at midpoints, every start
console.log('\nINTERPOLACION: motor en el punto medio vs mezcla lineal de maestros')
for(const s of STARTS.filter((s:any)=>!['lienzo','espina'].includes(s.id))){
 let p; try{p=s.make('x','x')}catch(e){console.log(s.id,'ERR');continue}
 const ax=p.axes[0]; if(!ax){continue}
 const on=p.masters.filter((m:any)=>p.axes.slice(1).every((a:any)=>m.location[a.tag]===a.default)).sort((a:any,b:any)=>a.location[ax.tag]-b.location[ax.tag])
 const rows:any[]=[]
 for(let i=0;i+1<on.length;i++){const[a,b]=[on[i],on[i+1]],loc={...a.location,[ax.tag]:(a.location[ax.tag]+b.location[ax.tag])/2}
  const ga=E.buildMaster(p,a),gb=E.buildMaster(p,b),gm=E.buildMaster(p,{id:'mid',name:'mid',location:loc,params:E.paramsAt(p,loc)})
  const B=new Map(gb.map((g:any)=>[g.name,g])),M=new Map(gm.map((g:any)=>[g.name,g]))
  for(const g of ga){const y:any=B.get(g.name),m:any=M.get(g.name);if(!y||!m)continue;let d=0
   g.contours.forEach((c:any,ci:number)=>c.forEach((sg:any,si:number)=>{const u=y.contours[ci]?.[si],v=m.contours[ci]?.[si];if(!u||!v||u.kind!==sg.kind||v.kind!==sg.kind){d=Math.max(d,999);return}
    for(const k of ['p0','p1'])d=Math.max(d,Math.hypot((sg[k].x+u[k].x)/2-v[k].x,(sg[k].y+u[k].y)/2-v[k].y))}))
   rows.push({n:g.name,seg:Math.round(loc[ax.tag]),d,adv:Math.abs((g.advance+y.advance)/2-m.advance)})}}
 const bad=rows.filter(x=>x.d>=5),adv=rows.filter(x=>x.adv>=3)
 const top=[...rows].sort((a,b)=>b.d-a.d).slice(0,4).map(x=>`${x.n}@${x.seg} ${r(x.d,1)}u adv ${r(x.adv,1)}`)
 console.log(s.id.padEnd(11),ax.tag,'glifos·tramo',rows.length,'≥5u:',bad.length,'avance≥3u:',adv.length,'| peor:',top.join('; '))
}
