const R=`${import.meta.dir}/../../packages`
const E=await import(`${R}/engine/src/index.ts`) as any
const {STARTS}=await import(`${R}/lettering/src/starts.ts`) as any
const build=(p:any,w:number)=>E.buildMaster(p,{id:'x',name:'x',location:{wght:w},params:E.paramsAt(p,{wght:w})})
const dev=(p:any,stops:number[],w:number)=>{const i=Math.min(stops.length-2,stops.filter(s=>s<=w).length-1),a=stops[i],b=stops[i+1],t=(w-a)/(b-a),A=build(p,a),B=build(p,b),M=build(p,w);let n=0,adv=0,max=0,who=''
 A.forEach((g:any,gi:number)=>{const y=B[gi],m=M[gi];let d=0;g.contours.forEach((c:any,ci:number)=>c.forEach((s:any,si:number)=>{const u=y.contours[ci][si],v=m.contours[ci][si];d=Math.max(d,Math.hypot(s.p1.x+(u.p1.x-s.p1.x)*t-v.p1.x,s.p1.y+(u.p1.y-s.p1.y)*t-v.p1.y))}));if(d>=5)n++;if(Math.abs(g.advance+(y.advance-g.advance)*t-m.advance)>=3)adv++;if(d>max){max=d;who=g.name}});return `${n} glifos ≥5u, ${adv} avances ≥3u, peor ${who} ${max.toFixed(1)}u`}
for(const id of ['neutra','humanista','egipcia']){const p=STARTS.find((s:any)=>s.id===id).make('x','x')
 for(const [n,st] of [['maestros actuales 300·400·800',[300,400,800]],['+600',[300,400,600,800]],['+500·600·700',[300,400,500,600,700,800]]] as any)console.log(id,n,'| 550:',dev(p,st,550),'| 700:',dev(p,st,700))}
