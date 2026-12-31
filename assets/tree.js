/* Time tree. The same vector layout drives the screen, SVG and PNG. */
let wideAxis=true,currentScene=null;
const vt={
 ink:'#14383e',muted:'#4b676d',grid:'#dbe7e7',white:'#ffffff',
 text(x,y,s,size=14,fill='#14383e',b=0,anchor='start',max=9999){
  let str=String(s??'');if(max<9999){let c=this.ctx??=document.createElement('canvas').getContext('2d');c.font=(b?'bold ':'')+size+'px Arial';if(c.measureText(str).width>max){let a=0,z=str.length;while(a<z){let m=Math.ceil((a+z)/2);if(c.measureText(str.slice(0,m)+'…').width>max)z=m-1;else a=m}str=str.slice(0,a)+'…'}}
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${b?700:400}" text-anchor="${anchor}" fill="${fill}">${e(str)}</text>`
 },
 rect(x,y,w,h,fill,rad=0,stroke='none',sw=1,cl=''){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rad}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" class="${cl}"/>`},
 line(d,c,w=1,a='',dash=false){return `<path ${a} fill="none" stroke="${c}" stroke-width="${w}" d="${d}" ${dash?'stroke-dasharray="4 4"':''}/>`},
 icon(r,x,y){return `<use x="${x}" y="${y}" href="#flag-${r.fl}" xlink:href="#flag-${r.fl}"/>`},
 action(act,id,h,content,caption,role=''){
  return `<g data-${act}="${id}" data-ink="${h}" role="button" class="act ${role}" tabindex="0" aria-label="${e(caption)}"><title>${e(caption)}</title>${content}</g>`
 },
 edge(h,d,j=0,dash=false){let n=N[h];return this.line(d,n.color,j?1.5:2,`class="wire" data-ink="${h}" data-end="${j}"`,dash)},
 defs(rows,sz=26){return '<defs>'+uniq(rows.filter(r=>!r.summary).map(r=>r.fl)).map(k=>`<image id="flag-${k}" width="${sz}" height="${sz}" xlink:href="${D.flags[k]}"/>`).join('')+'</defs>'},
 mark(){return ''},
 region(r){return r.vill||r.f2},
 extra(r){return r.l},
 desc(r){return [r.surname,r.h,r.clan,r.vill,r.av,r.soc,r.an,r.ethnic,r.f2].filter(Boolean).join(' · ')},
 badge(h,x,y,w,s,size=16){
  let n=N[h];return this.rect(x,y-16,w,32,n.light,8,n.color,1.15,'plate')+this.text(x+w/2,y+5.6,s,size,n.dark,1,'middle',w-8)
 },
 node(h,s){return this.action('node',h,h,s,h+' · '+age(h)+' · '+N[h].cnt+' тест.','sn')}
};
/* Two horizontal layouts share the same branch, filters, folds and zoom. */
const horizontalPreference='ddna:'+D.profileKey+':horizontal-view';
let tableMode=true,chosenLeaf=0;
try{tableMode=localStorage.getItem(horizontalPreference)!=='compact'}catch{}
function horizontalTree(A,v){
 return (tableMode?detailTree:compactTree)(A,v)
}
function compactTree(A,v){
 const z=vt,small=!v.exportScale&&v.clientWidth<680,rh=small?34:24,fs=small?15:14;
 const H=A.order.length*rh+14,Y=i=>7+(i+.5)*rh;
 const cut=small?Math.max(288,Math.round(v.clientWidth*.91)):Math.round(Math.max(345,Math.min(990,v.clientWidth*.535)));
 const start=21,end=cut-12,span=end-start,ref=2026;
 const oldest=Math.max(1,...A.levels.map(a=>N[a.h].age||0));
 const split=wideAxis&&oldest>9000,top=split?Math.ceil(oldest/5000)*5000:oldest;
 const X=t=>Math.round((end-span*(split?(t<=2000?.46*t/2000:t<=8000?.46+.27*(t-2000)/6000:.73+.27*(t-8000)/(top-8000)):t/top))*10)/10;
 const PX=h=>{if(!h)return end;while(h&&N[h].age==null)h=N[h].p;return h?X(Math.min(top,N[h].age)):start};
 const dot=(x,y,r,c,stroke='none',sw=1,cl='')=>'<circle class="'+cl+'" cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
 const measure=(s,size,bold=false)=>{const ctx=z.ctx??=document.createElement('canvas').getContext('2d');ctx.font=(bold?'bold ':'')+size+'px Arial';return Math.ceil(ctx.measureText(s).width)};
 const buckets=[['#dc7209',D.admin?'Big Y':'Y-111'],['#117e58','Y-37 / Y-67'],['#bd3945',D.admin?'Другие с STR':'Y-12'],['#5d757e','Без STR']];
 const idOf=r=>{
  const count=(r.str||[]).filter(Boolean).length;
  const panel=({11:12,20:25,30:37,58:67,102:111})[count];
  const type=D.admin&&r.big?0:!D.admin&&panel===111?0:[37,67].includes(panel)?1:count?2:3;
  const test=panel?panel+' STR':count?count+' полей STR':'';
  return [type,D.admin&&r.big?['Big Y',test].filter(Boolean).join(' · '):test]
 };
 const subset=A.order.flatMap(r=>r.summary?[]:[r]);
 const counts=[0,0,0,0];for(const r of subset)counts[idOf(r)[0]]++;
 if(!D.admin&&subset.some(r=>{let [i,t]=idOf(r);return i===2&&t!=='12 STR'}))buckets[2][1]='Другие с STR';
 const legend=buckets.map(([color,name],i)=>[color,name+' · '+counts[i]]).filter(([,label],i)=>counts[i]);
 const chosen=subset.find(r=>r.j===chosenLeaf);
 if(chosen)legend.push(['#ffd53d','Выбранный образец']);
 let W=Math.max(cut+580,Math.floor(v.clientWidth)-4),plot='',nodes='',rows='',axis='',lx=18;
 if(v.exportScale)for(const [color,label]of legend){
  axis+=dot(lx,16,5.2,color)+z.text(lx+11,21,label,14,'#39575d');lx+=measure(label,14)+38
 }
 W=Math.max(W,lx+8);
 const dy=v.exportScale?30:0,H0=dy+36;
 const ticks=[];
 function tick(t,caption,force=false){
  if(t>top||t<0)return;
  const x=X(t),w=measure(caption,13);
  if(!force&&(x-w/2<3||ticks.some(([l,r])=>x-w/2<r+10&&x+w/2>l-10)))return;
  ticks.push([x-w/2,x+w/2]);
  axis+=z.text(x,dy+21,caption,13,'#386d70',0,'middle')+z.line('M'+x+' '+(dy+27)+'V'+H0,'#83a3a2',1);
  plot+=z.line('M'+x+' 0V'+H,'#d7e3e3',1)
 }
 tick(0,'2026',true);
 if(split){
  for(const yr of [1500,1000,500,1])tick(ref-yr,yr===1?'1 н. э.':String(yr));
  for(const yr of [2000,4000,6000,10000,20000,40000,60000,100000,200000,400000])tick(ref+yr-1,number(yr)+' до н. э.');
  for(const t of [2000,8000])axis+=z.line('M'+(X(t)-4)+' '+(H0-2)+'L'+X(t)+' '+(H0-9)+'M'+X(t)+' '+(H0-2)+'L'+(X(t)+4)+' '+(H0-9),'#678887',1.25)
 }else{
  const step=[1,2,5,10,20,25,50,100,200,250,500,1000,2000,5000,10000,20000,50000,100000,200000].find(n=>top/n<=span/(top>2025?97:57))||500000;
  for(let yr=Math.floor(2025/step)*step;yr>=ref-top;yr-=step)tick(ref-yr,yr>0?String(yr):number(1-yr)+' до н. э.')
 }
 axis+=z.text(end+36,dy+21,small?'Год · '+A.startNode:'Год  /  '+A.startNode+'   ·   '+(split?'Переменный масштаб':'Единая шкала')+'   ·   '+A.order.length+' строк',13,'#45666a',1);
 function wire(h,d,j=0,dash=false){return z.line(d,'#577276',1.25,'class="wire" data-ink="'+h+'" data-end="'+j+'"',dash)}
 plot+=wire(A.startNode,'M0 '+Y(A.rootNode.mid)+'H'+PX(A.startNode));
 for(const [a,i,b,j,id]of A.edges)plot+=wire(b||a,'M'+PX(a)+' '+Y(i)+'L'+PX(b)+' '+Y(j),id,N[a].age==null||b&&N[b].age==null);
 for(const a of A.levels){
  const h=a.h,n=N[h],x=PX(h),y=Y(a.mid);
  if(a.lo===a.hi&&h!==A.startNode&&!a.rows.length)continue;
  const r=a.lo===a.hi?3:4.7;
  nodes+=z.node(h,dot(x,y,small?14:9,'transparent')+dot(x,y,r+1.4,'#dae5e7')+dot(x,y,r-1,'#93a9b0','#829da4',.65,'plate'))
 }
 const hit=(key,kind,label,body)=>'<g data-geodetail="'+key+'" class="vilLink" role="button" aria-label="'+e(kind+' '+label)+'" tabindex="0"><title>'+e(label)+'</title>'+body+'</g>';
 for(const [i,r] of A.order.entries()){
  const y=Y(i),h=r.h;
  if(r.summary){
   const label='＋  '+h+'  ·  '+r.n+'  ·  '+r.test;
   rows+=z.action(r.locked?'fold':'info',h,h,z.rect(end+1,y-rh/2+1,W-end-8,rh-2,'#e6f4f0',4)+z.text(end+10,y+5,label,fs,'#105b50',1),label,'summary');continue
  }
  const [type,test]=idOf(r),[tone]=buckets[type],picked=r===chosen;
  const ink=picked?'#1f2c2d':type===3?'#273b3d':tone;
  const bold=picked||type!==3;
  let x=end+32,fields='',idx=0;
  function part(value,kind='',key='',boldText=bold){
   if(!value||value==='—')return;
   if(idx++&&!/^[›→] /.test(value)){fields+=z.text(x,y+5,'·',fs,ink,1);x+=11}
   const size=measure(value,fs,true)+4;
   let text=z.text(x,y+5,value,fs,ink,boldText);
   if(kind){
    text=z.rect(x-3,y-rh/2+1,size+5,rh-2,'transparent')+text;
    if(kind==='node')text=z.node(key,text);
    else if(kind==='info')text=z.action('info',key,key,text,age(key));
    else text=hit(key,kind,value,text)
   }
   fields+=text;x+=size+4
  }
  if(D.admin)part(r.k,'','',true);
  part(test);part(D.admin?r.n:r.surname||'Без фамилии','','',true);
  part(r.clan);
  for(const [j,key]of r.loc.v.entries())part((j===1&&r.move?'→ ':'')+geoName(key),'Село',key);
  if(!r.loc.v.length)part(r.vill||r.f2);
  for(const [j,key]of r.loc.s.entries())part((j&&GEO_INDEX.parents[r.loc.s[j-1]]===key?'› ':'')+geoName(key),'Общество',key);
  part(r.ethnic);part(h+z.mark(r),'node',h,true);part(N[h].age!=null?'≈ '+age(h):'Без даты','info',h,false);
  W=Math.max(W,x+14);
  let fill=z.rect(end+7,y-rh/2+1,x-end-5,rh-2,picked?'#ffda36':'transparent',3,'none',1,'rowfill');
  let mark=dot(end,y,small?14:9,'transparent')+dot(end,y,picked?7:type===3?3.2:5.1,picked?'#ffda36':tone,picked?'#293f3c':'#ffffff',picked?1.2:.6,'leafDot');
  rows+=z.action('person',r.j,h,fill+mark+z.icon(r,end+10,y-9)+fields,z.desc(r),'person'+(picked?' chosenLeaf':''))
 }
 axis=z.rect(0,0,W,H0,'#ffffff')+axis+z.line('M0 '+(H0-1)+'H'+W,'#d6e0e1');
 return {W,cut,H,H0,axis,body:plot+nodes+rows,compact:true,legend,flagSize:18}
}
function compactHeader(v,s){
 v.classList.add('chronogram');
 if(!document.getElementById('chronoStyle')){
  const css=document.createElement('style');css.id='chronoStyle';
  css.textContent='.chronogram .treeCanvas .wire.lit{stroke-width:2.6}.chronogram .treeCanvas .lit .rowfill{fill:#fff0a5;stroke:none}.chronogram .treeCanvas .chosenLeaf .rowfill{fill:#ffda36!important;stroke:none}.chronogram .treeCanvas .sn:hover .plate{fill:#197b6c}.chronogram .treeCanvas .sn:hover text,.chronogram .treeCanvas .vilLink:hover text{text-decoration:underline}';
  document.head.append(css)
 }
 const items=s.legend.map(([c,t])=>'<span style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap"><i style="background:'+c+';width:10px;height:10px;border-radius:50%"></i>'+e(t)+'</span>').join('');
 v.querySelector('.stickyTime').insertAdjacentHTML('beforebegin','<div class="chronoKey" style="position:sticky;top:0;left:0;z-index:5;display:flex;flex-wrap:wrap;gap:5px 18px;font:13px/1.35 Arial,sans-serif;color:#325359;align-items:center;padding:9px 14px;background:white;border-bottom:1px solid #e4ebea">'+items+'</div>');
 const key=v.querySelector('.chronoKey');
 const place=()=>{v.querySelector('.stickyTime').style.top=key.offsetHeight+'px'};
 place();
 if(typeof ResizeObserver!=='undefined'){const ob=new ResizeObserver(()=>{if(!v.isConnected)ob.disconnect();else place()});ob.observe(key)}
 if(v.clientWidth<860)v.scrollLeft=Math.max(0,s.cut*zoom-Math.max(92,v.clientWidth*.36));
 v.addEventListener('click',ev=>{
  const p=ev.target.closest('[data-person]');
  if(!p||ev.defaultPrevented||ev.target.closest('[data-node],[data-info],[data-geodetail]'))return;
  chosenLeaf=+p.dataset.person;
  const l=v.scrollLeft,t=v.scrollTop;
  tree();$('viewport').scrollLeft=l;$('viewport').scrollTop=t;
 })
}
function chooseHorizontal(next,keyboard){
 if(vertical||!['detail','compact'].includes(next)||tableMode===(next==='detail'))return;
 const view=$('viewport'),prev=currentScene;
 // Keep the first visible participant and the seam between the tree and its labels.
 const fraction=prev?view.scrollTop/(prev.H*zoom):0;
 const seam=prev?prev.cut*zoom-view.scrollLeft:0;
 const atRoot=view?.scrollLeft===0;
 tableMode=next==='detail';
 try{localStorage.setItem(horizontalPreference,next)}catch{}
 tree();
 const fresh=$('viewport');
 if(prev&&currentScene){
  fresh.scrollTop=fraction*currentScene.H*zoom;
  fresh.scrollLeft=atRoot?0:Math.max(0,currentScene.cut*zoom-seam)
 }
 if(keyboard)main.querySelector('[data-rowstyle="'+next+'"]')?.focus({preventScroll:true})
}

function detailTree(A,v){
 const branch=A.startNode;
 const z=vt,{cells:cols,W,cut}=columnGrid(v.clientWidth),rh=54,H=rh*A.order.length+12;
 let start=45,end=cut-15,m=36;
 let oldest=Math.max(1,...A.levels.map(l=>N[l.h].age||0),seq(branch).reverse().map(h=>N[h].age).find(Boolean)||0);
 let step=[10,20,50,100,200,250,500,1000,1500,2000,2500,4000,5000,7500,10000,15000,20000,25000,30000,50000].find(n=>Math.ceil(oldest/n)<=Math.max(3,Math.floor((end-start)/78)))||100000;
 let topAge=Math.ceil(oldest/step)*step,detail=wideAxis&&oldest>8000,pivot=8000;
 const X=t=>end-(end-start)*(detail?(t<=pivot?.7*t/pivot:.7+.3*(t-pivot)/(topAge-pivot)):t/topAge);
 const PX=h=>{if(!h)return end;while(h&&N[h].age==null)h=N[h].p;return h?X(N[h].age):start},Y=i=>(i+.5)*rh+5;
 const ticks=detail?[topAge,8000,6000,4000,2000,0]:Array.from({length:1+topAge/step},(_,i)=>i*step);
 let axis=z.rect(0,0,W,48,'#f3f8f8')+z.text(13,15,detail?'ДВЕ ШКАЛЫ  /  ЛЕТ НАЗАД':'ЛЕТ НАЗАД',11,z.muted,1),plot='',points='',names='';
 for(let t of ticks){axis+=z.text(X(t),36,number(t),13,z.muted,1,'middle');plot+=z.line('M'+X(t)+' 0V'+H,t===pivot&&detail?'#d69857':z.grid)}
 const nx=cols.name.x,nw=cols.name.w,endName=cols.place.x,regionW=cols.place.w,badgeX=cols.snp.x,ageX=cols.age.x+cols.age.w-3;
 const labels={clan:'ТУХУМ',family:'ФАМИЛИЯ',name:'СЕЛО',place:'ОБЩЕСТВО',snp:'СУБКЛАД',age:'ЛЕТ',eth:'ЭТНОНИМ'};
 for(let k of diagramOrder)axis+=z.text(k==='age'?ageX:cols[k].x,30,labels[k],12,z.muted,1,k==='age'?'end':'start',cols[k].w);
 plot+=z.edge(branch,`M0 ${Y(A.rootNode.mid)}H${PX(branch)}`);
 for(let [a,i,b,j,id]of A.edges)plot+=z.edge(b||a,`M${PX(a)} ${Y(i)}L${PX(b)} ${Y(j)}`,id,N[a].age==null||b&&N[b].age==null);
 let cells=[],wires=A.edges.map(([a,i,b,j])=>[Math.min(PX(a),PX(b)),Y(i),Math.max(PX(a),PX(b)),Y(j)]);
 for(let a of A.levels){
  let h=a.h,n=N[h],x=PX(h),y=Y(a.mid),r=a.lo===a.hi?4.1:6.4;cells.push([x-r,y-r,x+r,y+r]);
  points+=z.node(h,`<circle cx="${x}" cy="${y}" r="8" fill="transparent"/><circle class="plate" cx="${x}" cy="${y}" r="${r}" fill="${n.age==null?'white':n.color}" stroke="${n.age==null?n.color:'white'}" stroke-width="1.25"/>`)
 }
 function weight(a){return a.h===branch?1000000:a.count*3+(a.rows.length?8:0)}
 for(let a of A.levels.slice().sort((x,y)=>weight(y)-weight(x))){
  let h=a.h,n=N[h],x=PX(h),y=Y(a.mid),w=Math.max(86,h.length*10.4+40),ht=28;
  if(a.lo===a.hi&&h!==branch&&!D.keysColor[h]&&!a.rows.length&&A.order.length>3)continue;
  for(let [l,t]of [[x+11,y-14],[x-w-10,y-14],[x-w-10,y-34],[x-w-10,y+6],[x+10,y-34],[x+10,y+6],[x-w/2,y-39],[x-w/2,y+11]]){
   let hits=([u,v,s,t1])=>l<s+2&&l+w>u-2&&t<t1+2&&t+ht>v-2;
   if(l<3||l+w>end-1||t<0||t+ht>H||cells.some(hits)||wires.some(hits))continue;
   names+=z.node(h,z.rect(l,t,w,ht,n.light,7,n.color,1.2,'plate')+z.text(l+w/2+10,t+19,h,14,n.dark,1,'middle',w-24))+toggleMark(h,l+2,t+3,22,A.closed);cells.push([l,t,l+w,t+ht]);break
  }
 }
 let rows=A.order.map((r,i)=>{
  let y=Y(i),n=N[r.h],c=i%2?'#f6f9fa':'#fff';
  if(r.summary){
   let body=z.rect(cut,y-24,W-cut-6,48,n.light,6,n.color,1,'rowfill')+z.text(cols.family.x,y+5,'Свёрнуто · '+r.total,14,n.dark,1,'start',cols.family.w)+z.text(endName,y+5,'Нажмите для раскрытия',12,z.muted,0,'start',regionW);
   return z.action(r.locked?'fold':'info',r.h,r.h,body,z.desc(r),'summary')+toggleMark(r.h,cut+10,y-12,24,A.closed)+z.node(r.h,z.badge(r.h,badgeX,y,146,r.h,16))+z.action('info',r.h,r.h,z.text(ageX,y+5,number(n.age),15,n.dark,1,'end'),age(r.h))
  }
  let row=z.rect(cut,y-26,W-cut,52,c,0,'none',1,'rowfill')+z.rect(cut,y-23,3,46,n.color,1)+z.icon(r,cut+10,y-13);
  const cell=(x,w,ru,av,bold)=>z.text(x,y+(av?-3:5),ru||'—',14,z.ink,bold,'start',w)+(av?z.text(x,y+15,av,12,z.muted,0,'start',w):'');
  const c0=cols.clan;
  const [firstClan,...subClan]=(r.clan||'—').split(', ');
  row+=z.text(c0.x,y+(subClan.length?-3:5),firstClan,13.5,z.ink,0,'start',c0.w);
  if(subClan.length)row+=z.text(c0.x,y+15,subClan.join(', '),12.8,z.muted,0,'start',c0.w);
  row+=cell(cols.family.x,cols.family.w,r.surname,'',1)+villageCell(r,nx,y,nw)+societyCell(r,z.rect(endName,y-9,6,18,Community.color(r.loc.s[0]),3)+cell(endName+12,regionW-12,r.soc,r.an,0));
  row+=z.text(cols.eth.x,y+5,r.ethnic||'—',14,z.ink,0,'start',cols.eth.w);
  return z.action('person',r.j,r.h,row,z.desc(r),'person')+z.node(r.h,z.badge(r.h,badgeX,y,146,r.h+z.mark(r),16))+z.action('info',r.h,r.h,z.rect(cols.age.x-1,y-22,cols.age.w+2,44,'transparent')+z.text(ageX,y+5,number(n.age),15,n.dark,1,'end'),r.h+' · '+age(r.h))
 }).join('');
 return {W,cut,H,H0:48,axis,body:plot+points+names+rows}
}
function verticalTree(A,v){
 const z=vt,cw=266,gap=20,step=134;
 function measure(a){
  a.items=a.children.map(c=>{let k=0;
   while(!showAllV&&c.children.length===1&&!c.rows.length&&!D.keysColor[c.h]){k++;c=c.children[0]}
   c.skip=k;return measure(c)
  });
  if(a.rows.length){let width=A.order.length<=16&&a.rows.length<=4?1:24;
   for(let j=0;j<a.rows.length;j+=width)a.items.push({people:a.rows.slice(j,j+width),w:cw})}
  a.w=Math.max(cw,a.items.reduce((z,c)=>z+c.w,0)+gap*(a.items.length-1));return a
 }
 measure(A.rootNode);let W=Math.max(Math.round((v.clientWidth-3)/(v.exportScale||zoom)),A.rootNode.w+68),H=128,lines='',cards='';
 function card(a,x,y){
  let h=a.h,n=N[h],left=x-cw/2;
  let body=z.rect(left,y,cw,82,n.light,13,n.color,2,'plate')+z.rect(left+15,y+16,5,49,n.color,2)+z.text(left+31,y+34,h,21,n.dark,1,'start',188)+z.text(left+31,y+60,age(h)+' · '+a.count+' тест.'+(a.skip?' · +'+a.skip:''),14,n.dark,0,'start',227);
  cards+=z.node(h,body)+toggleMark(h,left+228,y+45,23,A.closed)+z.action('info',h,h,z.rect(left+227,y+13,26,26,'#fff',13,n.color)+z.text(left+240,y+32,'i',17,n.dark,1,'middle'),'Возраст '+h);
  H=Math.max(H,y+100);let cursor=x-a.w/2;
  for(let c of a.items){
   let cx=cursor+c.w/2,cy=y+step;
   lines+=z.edge(c.h||h,`M${x} ${y+82}V${cy-27}H${cx}V${cy}`,0,n.age==null||c.h&&N[c.h].age==null);
   if(!c.people)card(c,cx,cy);
   else for(let r of c.people){
    if(r.summary){cards+=summaryRow(r,cursor,cy,cw,84);cy+=92;H=Math.max(H,cy+18);continue}
    let content=z.rect(cursor,cy,cw,104,'white',10,n.color,1.3,'rowfill')+z.icon(r,cursor+11,cy+14)+z.text(cursor+46,cy+25,iname(r)+z.mark(r),15,z.ink,1,'start',209)+z.text(cursor+46,cy+45,r.h,13,n.dark,r.big,'start',210)+z.text(cursor+13,cy+65,r.clan||'—',13,z.ink,1,'start',242)+villageRow(r,cursor+13,cy+87,119,13)+societyCell(r,z.rect(cursor+135,cy+77,5,13,Community.color(r.loc.s[0]),2)+z.text(cursor+145,cy+87,r.soc||r.f2,12,z.muted,0,'start',110));
    cards+=z.action('person',r.j,r.h,content,z.desc(r),'person');cy+=112;H=Math.max(H,cy+18)
   }
   cursor+=c.w+gap
  }
 }
 card(A.rootNode,W/2,25);return {W:Math.ceil(W),H:Math.ceil(H),axis:'',H0:0,body:lines+cards}
}
function makeSVG(w,h,inner,k=1,cl=''){
 return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" class="${cl}" font-family="Arial,sans-serif" width="${Math.round(w*k)}" height="${Math.round(h*k)}" viewBox="0 0 ${w} ${h}">${inner}</svg>`
}
function tree(){
 let A=assemble(),group=Object.entries(D.keysColor).filter(([h])=>N[h].cnt&&active.some(r=>r.path.includes(h))&&(h.split('-')[0].length===1||h===branch));
 main.innerHTML=ProjectPanel.headline(branch,active)+toolbarView()+ProjectPanel.nav()+`<div id="viewport">${A.rootNode?'':empty()}</div>
 <div class="colorbar">${btn('palette','','Цвета ветвей','bare')}${group.map(([h,l])=>`<button data-pin="${h}" style="color:${N[h].dark};background:${N[h].light}" title="${h}"><i style="background:${N[h].color}"></i>${l}</button>`).join('')}<span>${vertical?'+N · скрытые узлы':tableMode?'Лет назад · пунктир без датировки':'Годы · пунктир без датировки · цвет строк по легенде'}${''}</span></div>`;
 currentScene=null;if(!A.rootNode)return;
 let v=$('viewport'),s=vertical?(classic?classicTree:verticalTree)(A,v):horizontalTree(A,v);s.defs=vt.defs(A.order,s.flagSize);s.count=A.order.length;currentScene=s;ProjectPanel.adapt(s,v);
 v.innerHTML=(s.H0?makeSVG(s.W,s.H0,s.axis,zoom,'stickyTime'):'')+makeSVG(s.W,s.H,s.defs+s.body,zoom,'treeCanvas');
 if(vertical)v.scrollLeft=Math.max(0,(s.W*zoom-v.clientWidth)/2);
 if(s.compact)compactHeader(v,s);
 else if(s.H0){
  resizeHeaders(v.querySelector('.stickyTime'),s);
  if(!vertical&&v.clientWidth<680)v.scrollLeft=Math.max(0,s.cut*zoom-v.clientWidth*.29)
 }
 gestureControls(v);routeList=[];routeCache=v.querySelectorAll('[data-ink]');
 if(highlight)paintRoute(highlight);
 main.insertAdjacentHTML?.('beforeend',(GeoPicker.selectedVillage()?Kin.view(active,true):'')+ProjectPanel.below(active))
}
let routeList=[],routeCache;
function paintRoute(h,j=0){
 for(let el of routeList){el.classList.remove('lit');if(el.classList.contains('wire'))el.style.stroke=''}routeList=[];
 if(!h)return;
 let path=new Set(seq(h));
 for(let el of routeCache||[]){
  let k=el.dataset.ink;if(!path.has(k)&&(j||!(N[k]._route??=seq(k)).includes(h)))continue;
  if(j&&(+el.dataset.end&&+el.dataset.end!==j||el.dataset.person&&+el.dataset.person!==j))continue;
  el.classList.add('lit');if(currentScene?.compact&&el.classList.contains('wire'))el.style.stroke=N[h].color;routeList.push(el)
 }
}
function hoverRoute(x){
 if(tab!=='tree'||dlg.open)return;
 let el=x.target.closest('.treeCanvas .act');if(!el)return;
 if(el.contains(x.relatedTarget))return;
 if(['pointerout','focusout'].includes(x.type)){paintRoute(highlight);return}
 paintRoute(el.dataset.ink,+el.dataset.person||0)
}
for(let t of ['pointerover','pointerout','focusin','focusout'])document.addEventListener(t,hoverRoute);
document.addEventListener('keydown',x=>{if(x.target.matches('.treeCanvas [role=button]')&&(x.key===' '||x.key==='Enter'&&!x.target.dataset.node)){x.preventDefault();x.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
function showColors(){
 sheet('Цвета ветвей',`<p>Цвет показывает положение в древе. У каждой ветви свой оттенок. Наведите указатель на участника, чтобы проследить его путь до предкового узла. На сенсорном экране выберите «Клик · подсветить» и коснитесь метки SNP.</p>
 <p class="muted">Цветовая схема основана на снимках проекта и принципе подгрупп ${link('https://blog.familytreedna.com/group-time-tree/','FamilyTreeDNA')}. Она не кодирует качество теста или степень родства. Даты относятся к ветвям и имеют интервалы неопределённости.</p>
 <input type="search" id="findColor" placeholder="Поиск по SNP" aria-label="Поиск цвета SNP"><div id="colorList"></div>`);
 let input=$('findColor');function fill(){$('colorList').innerHTML=keys.filter(h=>N[h].cnt&&norm(h+' '+N[h].line).includes(norm(input.value))).sort(sorted).map(h=>btn('info',h,`<i style="background:${N[h].color}"></i><b>${h}</b> · ${N[h].line}<div class="spacer"></div>${N[h].color}`,'pathrow')).join('')}
 fill();input.oninput=fill
}

