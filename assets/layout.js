/* The layout distinguishes terminal samples, collapsed branches and published counters. */
let classic=false,folded=new Set(),showPublic=false;
function assemble(rowsIn=active,startNode=branch,closed=folded,refs=true){
 const ids=new Set(rowsIn.map(r=>r.j)),kept=new Set(rowsIn.flatMap(r=>r.path)),order=[],levels=[],edges=[];
 function sub(h){
  const u=N[h],start=order.length,locked=closed.has(h),direct=u.ids.filter(j=>ids.has(j)).map(j=>B.get(j)).sort((x,y)=>(x.position||1e9)-(y.position||1e9));
  const children=locked?[]:u.ch.filter(c=>kept.has(c)).map(sub),rows=locked?[]:[...direct],pts=children.map(c=>[c.h,c.mid,0]);
  const count=locked?rowsIn.filter(r=>r.path.includes(h)).length:direct.length+children.reduce((s,c)=>s+c.count,0);
  if(locked){
    rows.push({summary:true,h,j:0,locked,total:count,n:'Свёрнуто · '+count,test:'Раскрыть',f2:h,l:'',fl:'xx'});
  }
  for(const r of rows){pts.push([null,order.length,r.j]);order.push(r)}
  let lo=pts[0][1],hi=pts.at(-1)[1],mid=(lo+hi)/2;
  if(lo!==hi)edges.push([h,lo,h,hi,0]);
  for(let[k,y,j]of pts)edges.push([h,y,k,y,j]);
  const v={h,mid,lo,hi,rows,children,count,start,locked};levels.push(v);return v
 }
 let rootNode=kept.has(startNode)||rowsIn.length?sub(startNode):null;
 return {rootNode,order,levels,edges,startNode,closed}
}
function toggleMark(h,x,y,sz=22,closed=folded){
 let z=vt,n=N[h],shut=closed.has(h);
 return z.action('fold',h,h,z.rect(x,y,sz,sz,shut?n.color:'#fff',sz*.29,n.color,1,'plate')+z.text(x+sz/2,y+sz*.74,shut?'+':'−',sz*.77,shut?'#fff':n.dark,1,'middle'),(shut?'Раскрыть ':'Свернуть ')+h,'fold')
}
function summaryRow(r,x,y,w,height,slim=false){
 const h=r.h,n=N[h],z=vt;
 let t=z.rect(x,y,w,height,r.locked?n.light:'#f0f5f4',5,n.color,.85,'rowfill');
 t+=z.text(x+9,y+(slim?15:21),r.n,slim?12:14,n.dark,1,'start',w-16)+z.text(x+9,y+(slim?30:40),r.test,slim?11:13,z.muted,0,'start',w-15);
 if(height>50)t+=z.text(x+9,y+62,r.f2,12,z.muted,0,'start',w-15);
 return z.action(r.locked?'fold':'info',h,h,t,[h,r.n,r.test,r.f2].join(' · '),'summary')
}
function classicTree(A,v){
 const z=vt,cw=188,gap=9,step=72;let H=98,lines='',cards='';
 function measure(a){
  a.items=a.children.map(c=>{let k=0;
   while(!showAllV&&c.children.length===1&&!c.rows.length&&!D.keysColor[c.h]){k++;c=c.children[0]}
   c.skip=k;return measure(c)
  });
  const pack=a.rows.length>18?32:18;
  for(let j=0;j<a.rows.length;j+=pack)a.items.push({people:a.rows.slice(j,j+pack),w:cw});
  a.w=Math.max(cw,a.items.reduce((z,c)=>z+c.w,0)+gap*(a.items.length-1));return a
 }
 measure(A.rootNode);const W=Math.ceil(Math.max(v.clientWidth-4,A.rootNode.w+44));
 function draw(a,x,y){
  let h=a.h,n=N[h],left=x-cw/2;
  let b=z.rect(left,y,cw,44,n.light,5,n.color,1.3,'plate')+z.text(x,y+17,h,14,n.dark,1,'middle',131)+z.text(x,y+34,age(h)+' · '+a.count+' тест.'+(a.skip?' · +'+a.skip:''),11,n.dark,0,'middle',135);
  cards+=z.node(h,b)+toggleMark(h,left+4,y+11,22,A.closed)+z.action('info',h,h,z.rect(left+162,y+11,21,21,'#fff',10,n.color)+z.text(left+172.5,y+26,'i',14,n.dark,1,'middle'),'О ветви '+h);
  H=Math.max(H,y+60);let cursor=x-a.w/2;
  for(let c of a.items){
   let cx=cursor+c.w/2,cy=y+step;
   lines+=z.edge(c.h||h,`M${x} ${y+44}V${cy-14}H${cx}V${cy}`,0,n.age==null||c.h&&N[c.h].age==null);
   if(!c.people)draw(c,cx,cy);
   else for(const r of c.people){
    if(r.summary)cards+=summaryRow(r,cursor,cy,cw,40,true);
    else{
     let b=z.rect(cursor,cy,cw,70,'#fff',4,'#cbded8',1,'rowfill')+z.rect(cursor,cy,3,70,n.color,1)+z.icon(r,cursor+7,cy+7);
     b+=z.text(cursor+37,cy+15,iname(r)+z.mark(r),12,z.ink,1,'start',146)+z.text(cursor+37,cy+30,r.h,11,n.dark,r.big,'start',146)+societyCell(r,z.rect(cursor+9,cy+37,5,10,Community.color(r.loc.s[0]),2)+z.text(cursor+18,cy+46,[r.clan,r.soc].filter(Boolean).join(' · ')||'—',11,z.muted,0,'start',162))+villageRow(r,cursor+9,cy+62,171,11.5);
     cards+=z.action('person',r.j,r.h,b,z.desc(r),'person')
    }
    cy+=r.summary?44:74;H=Math.max(H,cy+13)
   }
   cursor+=c.w+gap
  }
 }
 draw(A.rootNode,W/2,17);return {W,H:Math.ceil(H),axis:'',H0:0,body:lines+cards}
}
