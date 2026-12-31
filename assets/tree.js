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
 defs(rows){return '<defs>'+uniq(rows.filter(r=>!r.summary).map(r=>r.fl)).map(k=>`<image id="flag-${k}" width="26" height="26" xlink:href="${D.flags[k]}"/>`).join('')+'</defs>'},
 mark(){return ''},
 region(r){return r.vill||r.f2},
 extra(r){return r.l},
 desc(r){return [r.surname,r.h,r.clan,r.vill,r.av,r.soc,r.an,r.ethnic,r.f2].filter(Boolean).join(' · ')},
 badge(h,x,y,w,s,size=16){
  let n=N[h];return this.rect(x,y-16,w,32,n.light,8,n.color,1.15,'plate')+this.text(x+w/2,y+5.6,s,size,n.dark,1,'middle',w-8)
 },
 node(h,s){return this.action('node',h,h,s,h+' · '+age(h)+' · '+N[h].cnt+' тест.','sn')}
};
function horizontalTree(A,v){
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
 <div class="colorbar">${btn('palette','','Цвета ветвей','bare')}${group.map(([h,l])=>`<button data-pin="${h}" style="color:${N[h].dark};background:${N[h].light}" title="${h}"><i style="background:${N[h].color}"></i>${l}</button>`).join('')}<span>${vertical?'+N · скрытые узлы':'Лет назад · пунктир без датировки'}${''}</span></div>`;
 currentScene=null;if(!A.rootNode)return;
 let v=$('viewport'),s=vertical?(classic?classicTree:verticalTree)(A,v):horizontalTree(A,v);s.defs=vt.defs(A.order);s.count=A.order.length;currentScene=s;ProjectPanel.adapt(s,v);
 v.innerHTML=(s.H0?makeSVG(s.W,s.H0,s.axis,zoom,'stickyTime'):'')+makeSVG(s.W,s.H,s.defs+s.body,zoom,'treeCanvas');
 if(vertical)v.scrollLeft=Math.max(0,(s.W*zoom-v.clientWidth)/2);
 if(s.H0)resizeHeaders(v.querySelector('.stickyTime'),s);
 gestureControls(v);routeList=[];routeCache=v.querySelectorAll('[data-ink]');
 if(highlight)paintRoute(highlight);
 main.insertAdjacentHTML?.('beforeend',(GeoPicker.selectedVillage()?Kin.view(active,true):'')+ProjectPanel.below(active))
}
let routeList=[],routeCache;
function paintRoute(h,j=0){
 for(let el of routeList)el.classList.remove('lit');routeList=[];
 if(!h)return;
 let path=new Set(seq(h));
 for(let el of routeCache||[]){
  let k=el.dataset.ink;if(!path.has(k)&&(j||!(N[k]._route??=seq(k)).includes(h)))continue;
  if(j&&(+el.dataset.end&&+el.dataset.end!==j||el.dataset.person&&+el.dataset.person!==j))continue;
  el.classList.add('lit');routeList.push(el)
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

