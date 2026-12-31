/* A pin belongs to a locality. A migration is not permission to transfer
   its society to every endpoint. Only assigned places contribute to the key. */
const Community=(()=>{
 let enabled=true,side='soc',needle='',order='count',scope='all';
 const rules=GEO_INDEX;
 const plural=(n,x,y,z)=>n%100>=11&&n%100<=14?z:n%10===1?x:n%10>=2&&n%10<=4?y:z;
 const villages=n=>plural(n,'село','села','сёл');
 const samples=n=>plural(n,'образец','образца','образцов');
 const societies=n=>plural(n,'общество','общества','обществ');
 const subclades=n=>plural(n,'субклад','субклада','субкладов');
 const points=n=>n+' '+plural(n,'точка','точки','точек');

 const sel=()=>GeoPicker.selectedSociety();
 const custom=k=>D.societies?.[k];
 const color=k=>custom(k)?.color||rules.palette[k]||'#657483';
 const label=k=>GeoPicker.opts[k]?.ru||'Общество не указано';
 const type=k=>custom(k)?'manual':rules.sourceClass[k]||'manual';
 const typeLabel=k=>({main:'Основной список',local:'Местное название после села',verified:'Дополнено по анкетам',manual:'Владелец'})[type(k)];
 const ordered=arr=>[...new Set(arr.filter(x=>GeoPicker.opts[x]))];
 const related=r=>r.loc.s;
 const primary=r=>r.loc.s.slice(0,1);
 const fallback=new Map(),index=new Map();
 function build(){
  fallback.clear();index.clear();
  for(let id of Object.keys(rules.v)){
   const here=R.filter(r=>r.loc.v.includes(id));
   let records=here.filter(r=>r.socPlaces.includes(id)&&r.loc.s.length);
   const one=records.filter(r=>r.loc.v.length===1);
   if(one.length)records=one;
   const manual=D.villageSoc?.[id];
   const home=GeoPicker.direct(rules.home[id]||[]);
   const raw=ordered(manual||[...home,...records.flatMap(r=>r.socManual?r.loc.s:home.length?[]:primary(r))]);
   const options=GeoPicker.direct(raw,rules.parents);
   fallback.set(id,options.length?options:['']);
   const rel=manual||[...home,...records.flatMap(r=>!r.socManual&&home.length&&r.loc.v.length>1?home:related(r))];
   index.set(id,ordered(GeoPicker.expand(rel)))
  }
 }
 const ids=id=>fallback.get(id)||[''];
 const groups=id=>index.get(id)||[];
 const roster=k=>Object.keys(rules.v).filter(id=>groups(id).includes(k)).sort((a,b)=>sorted(label(a),label(b)));
 const sites=(k,rows)=>geoIds('v',rows.filter(r=>r.loc.s.includes(k))).filter(id=>index.get(id)?.includes(k));
 function pin(a){
  const v=a.p.code,chosen=sel();
  if(chosen&&index.get(v)?.includes(chosen)){const kids=ids(v).filter(k=>GeoPicker.chain(k).slice(1).includes(chosen));return kids.length?kids:[chosen]}
  return ids(v)
 }
 function focusPins(a){
  const id=sel();if(!id||!enabled||GeoPicker.selectedVillage()||mapPair||migrationLines)return a;
  const local=a.filter(u=>index.get(u.p.code)?.includes(id));
  return local
 }
 function bounds(keys){
  const k=sel();if(!k||!enabled||GeoPicker.selectedVillage()||mapPair||migrationLines)return keys;
  const local=keys.filter(u=>index.get(place(u)?.code)?.includes(k));return local.length?local:keys
 }
 function sectors(t,items,x,y,r){
  const keys=[...new Set(items.flatMap(pin).map(color))];
  for(let i=0;i<keys.length;i++){
   const a=-Math.PI*.5+i*2*Math.PI/keys.length;
   t.beginPath();t.moveTo(x,y);t.arc(x,y,r,a,a+2*Math.PI/keys.length);t.closePath();t.fillStyle=keys[i];t.fill()
  }
  t.beginPath();t.arc(x,y,r,0,Math.PI*2);t.lineWidth=1.8;t.strokeStyle='#fff';t.stroke();
  if(keys.length>1&&r>10){t.beginPath();t.arc(x,y,r*.65,0,Math.PI*2);t.fillStyle='#192e35d4';t.fill()}
 }
 const all=()=>Object.keys(GeoPicker.opts).filter(k=>k[0]==='s');
 const dot=k=>'<i aria-hidden="true" class="socDot" style="background:'+color(k)+'"></i>';
 const bilingual=k=>'<span class="socTitle"><strong>'+e(label(k))+'</strong>'+(GeoPicker.opts[k]?.av&&label(k)!==GeoPicker.opts[k].av?'<small>'+e(GeoPicker.opts[k].av)+'</small>':'')+'</span>';
 const pill=k=>btn('geodetail',k,dot(k)+e(label(k)),'socChip');
 const canSee=(k,q)=>!q||GeoPicker.opts[k]?.all.includes(q)||GeoPicker.fold(label(k)).includes(q)||GeoPicker.opts[k]?.all.replaceAll(' ','').includes(q.replaceAll(' ',''));
 function stats(k,rows){
  const records=geoRows(k,rows),v=sites(k,records),mapped=v.filter(i=>D.villages[i]?.lat!=null);
  return {k,v,mapped,records,count:records.length}
 }
 function filter(k,where='map',isolated=false){
  closeSheet();mapPair=false;pinFilter=-1;mapFocus="";
  if(isolated){mode='all';branch=base;query=q.value='';GeoPicker.clear()}
  if(k&&where==='map'){enabled=true;side='soc'}
  if(!k)GeoPicker.set('v','');GeoPicker.set('s',k);needle='';tab=where;folded.clear();highlight='';
  if(D.admin)geoUpdate();else refreshGeo();
  window.scrollTo?.(0,0)
 }
 function mapRowsView(){
  const rows=R.filter(r=>GeoPicker.match(r,'s')&&(D.admin?geoContext(r):matchesMain(r)));
  const ar=all().map(k=>stats(k,rows)).filter(x=>x.count>0);
  ar.sort((a,b)=>Number(b.k===sel())-Number(a.k===sel())||b.count-a.count||sorted(label(a.k),label(b.k)));
  return ar
 }
 const colorKey=()=>btn('colorkey','all','<i aria-hidden="true"></i> Цвета обществ','shade-key');
 function legend(){
  const ar=mapRowsView(),picked=sel();
  return '<div class="geoSwitch"><button data-side="soc" aria-pressed="'+(side==='soc')+'">Общества <b>'+ar.length+'</b></button><button data-side="places" aria-pressed="'+(side==='places')+'">Сёла и связи</button></div>'+
   (side!=='soc'?'':'<section class="atlasIndex"><div class="indexTitle"><h2>Карта обществ</h2>'+btn('isolate','',picked?'Сбросить':'Все',picked?'quiet':'bare')+'</div>'+
    '<input id="socLookup" type="search" autocomplete="off" aria-label="Найти общество или село на карте" placeholder="Общество или село…" value="'+e(needle)+'">'+
    colorKey()+'<div class="socHint">'+(enabled?'Секторы показывают несколько обществ. Серый цвет — нет привязки.':'Цвет точек показывает точность координат.')+'</div>'+
    '<div class="legendList">'+ar.map(({k,v,mapped,count})=>'<div class="legendEntry" data-legendrow="'+k+'" '+(picked===k?'aria-current="true"':'')+'><button data-isolate="'+k+'" title="Показать на карте">'+dot(k)+bilingual(k)+'<span class="legCount"><b>'+mapped.length+'</b><small>'+villages(mapped.length)+'</small></span></button><button data-geodetail="'+k+'" aria-label="Сведения · '+e(label(k))+'" title="Открыть карточку">›</button></div>').join('')+'<p class="socHint" id="noLegend" hidden>Нет подходящих обществ</p></div>'+
    '<div class="indexFoot"><span>'+points(uniq(mapPins.map(a=>a.key)).length)+' · '+mapRows.length+' '+samples(mapRows.length)+'</span>'+btn('unplaced','','Уточнить места','bare')+'</div></section>')
 }
 function matchLegend(){
  const query=GeoPicker.fold(needle);let n=0;
  for(const row of document.querySelectorAll('[data-legendrow]')){
   const k=row.dataset.legendrow;row.hidden=!canSee(k,query)&&!sites(k,R).some(i=>canSee(i,query));if(!row.hidden)n++
  }
  if($('noLegend'))$('noLegend').hidden=n!==0
 }
 function install(){
  const aside=document.querySelector('main.map .locations');if(aside)aside.classList.toggle('socMode',side==='soc');if(needle)matchLegend()
 }
 function unplaced(){
  const v=geoIds('v',R),miss=v.filter(k=>!ids(k)[0]),many=v.filter(k=>ids(k).length>1);
  const links=arr=>arr.map(k=>btn('geodetail',k,e(geoName(k)),'chip')).join(' ');
  const unknown=R.filter(r=>!r.loc.s.length);
  sheet('Проверка привязок','<p>В проекте '+R.length+' образцов. Общество указано у '+(R.length-unknown.length)+'. Без привязки осталось '+unknown.length+', из них без села '+unknown.filter(r=>!r.loc.v.length).length+'.</p><h3>Сёла без привязки · '+miss.length+'</h3><div class="line">'+links(miss)+'</div><p>Общество предка при переселении не переносится автоматически на второе село.</p><h3>Несколько вариантов · '+many.length+'</h3><div class="line">'+links(many)+'</div><h3>Без координат · '+v.filter(k=>D.villages[k]?.lat==null).length+'</h3>'+links(v.filter(k=>D.villages[k]?.lat==null))+'<h3>Образцы без общества</h3>'+unknown.map(r=>btn('person',r.j,e(iname(r))+' · '+e(r.vill||'Село не указано')+' · '+e(r.h),'pathrow')).join(''))
 }
 function parentText(k){
  const par=rules.parents[k],kids=all().filter(i=>rules.parents[i]===k);
  if(!par&&!kids.length)return '';
  return '<div class="socParent">'+[par?'Входит в '+GeoPicker.chain(k).slice(1).map(pill).join(' › '):'',kids.length?'Включает '+kids.map(pill).join(' '):''].filter(Boolean).join('<br>')+'</div>'
 }
 function card(k){
  const x=stats(k,active);
  const waiting=roster(k).filter(id=>!geoRows(id,R).length);
  const list=x.v.map(id=>btn('geodetail',id,e(geoName(id))+' · '+geoRows(id,x.records).length,'socVillage')).join('');
  return '<article class="socTile" style="--soc:'+color(k)+'"><button class="socHeading" data-geodetail="'+k+'">'+dot(k)+bilingual(k)+'<span>↗</span></button>'+
   '<div class="socTotals"><span><strong>'+x.count+'</strong> '+samples(x.count)+'</span><span><strong>'+roster(k).length+'</strong> '+villages(roster(k).length)+'</span><span><strong>'+new Set(x.records.map(r=>r.h)).size+'</strong> '+subclades(new Set(x.records.map(r=>r.h)).size)+'</span></div>'+
   '<div class="socNames">'+parentText(k)+(list||'')+(waiting.length?'<details class="ls-roster"><summary>Без тестов · '+waiting.length+'</summary>'+waiting.map(id=>btn('geodetail',id,e(geoName(id)),'socVillage')).join('')+'</details>':'')+'</div><div class="socTools">'+
   (x.mapped.length?btn('socmap',k,'На карте','primary'):'')+(x.count?btn('soctree',k,'На древе','quiet'):'')+btn('geodetail',k,'Статистика','bare')+'</div></article>'
 }
 function directory(){
  const total=all().filter(k=>active.length===R.length||active.some(r=>r.loc.s.includes(k)));
  const members=active.filter(r=>r.loc.s.length);
  main.innerHTML='<section class="socPage"><div class="socTop"><div><div class="eyebrow">DAGESTAN DNA · ГЕОГРАФИЯ</div><h1>Общества</h1><p>'+total.length+' '+societies(total.length)+' · Привязка у '+members.length+' из '+active.length+'</p></div><div class="line">'+colorKey()+btn('unplaced','','Требуют уточнения','quiet')+btn('socmap','','Карта обществ','primary')+'</div></div>'+
   '<div class="socFilter"><input id="socQ" type="search" aria-label="Поиск по обществу или селу" placeholder="Поиск по обществу или селу" value="'+e(dirSearch)+'"><select id="socKind" aria-label="Категория"><option value="all">Все общества</option>'+[...new Set(total.map(type))].map(t=>'<option value="'+t+'" '+(scope===t?'selected':'')+'>'+typeLabel(total.find(k=>type(k)===t))+'</option>').join('')+'</select><select id="socSort" aria-label="Порядок обществ">'+[['count','По числу образцов'],['name','По алфавиту'],['v','По числу сёл']].map(([t,label])=>'<option value="'+t+'" '+(order===t?'selected':'')+'>'+label+'</option>').join('')+'</select></div>'+
   '<div class="socMeta" id="socMeta"></div><div id="socCatalog"></div></section>';
  function show(){
   const q=GeoPicker.fold(dirSearch);
   const opts=total.filter(k=>(scope==='all'||type(k)===scope)&&(canSee(k,q)||roster(k).some(v=>canSee(v,q))));
   opts.sort((a,b)=>(order==='count'?geoRows(b).length-geoRows(a).length:order==='v'?roster(b).length-roster(a).length:0)||sorted(label(a),label(b)));
   $('socMeta').textContent='Найдено · '+opts.length+'   ·   Образец может входить в несколько объединений.';
   $('socCatalog').innerHTML=opts.map(card).join('')||'<p>Совпадений нет. Измените поиск или категорию.</p>'
  }
  $('socQ').oninput=x=>{dirSearch=x.target.value;show()};$('socKind').onchange=x=>{scope=x.target.value;show()};$('socSort').onchange=x=>{order=x.target.value;show()};show()
 }
 document.addEventListener('input',ev=>{if(ev.target.id==='socLookup'){needle=ev.target.value;matchLegend()}});
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-side],[data-isolate],[data-socmap],[data-soctree],[data-unplaced]');if(!b)return;
  ev.stopImmediatePropagation();const d=b.dataset;
  if(d.side){side=d.side;if(side==='soc')enabled=true;return mapPage()}
  if('unplaced' in d)return unplaced();
  if('isolate' in d)return filter(d.isolate);
  if('socmap' in d){enabled=true;side='soc';return filter(d.socmap)}
  if('soctree' in d)return filter(d.soctree,'tree')
 },true);
 build();
 return {groups,roster,openMap:k=>filter(k),ids,label,color,legend,pin,sectors,toggle(){enabled=!enabled;side=enabled?'soc':'places'},enabled:()=>enabled,build,install,bounds,focusPins,directory,parentText,pill,typeLabel,sites,dot}
})();


/* One row = one project result. Siblings form a partition even for
   samples whose terminal call is an internal SNP of another sample. */
const LineStats=(()=>{
 const tau=2*Math.PI,bands=GEO_INDEX.bands;
 let style='rings',depth=3,exact=false,session=null;
 const colors={J:'#087857',R:'#8e4787',G:'#197bb1',E:'#b56623',H:'#9f3855',I:'#4c6886',Q:'#277e79',L:'#7a5aad',T:'#b14531',N:'#677923',CT:'#64746a'};
 function major(r){
  return r.path.find(id=>bands[id]&&bands[id]!=='CT'&&!/\d/.test(bands[id]))||r.h
 }
 const fmt=(n,d)=>(d?100*n/d:0).toLocaleString('ru-RU',{maximumFractionDigits:1})+'%';
 function partition(rows){
  const tree=[],make=(a,h,name,color,up,stop=false)=>{
   const node={a,h,name,color,id:tree.length,up,children:[],stop};tree.push(node);return node
  };
  const top=make(rows,'','Вся выборка','#25493c',null);
  function split(node){
   if(node.stop)return;
   const by=node===top?(exact?r=>r.h:major):r=>r.path[r.path.indexOf(node.h)+1]||'';
   const bins=group(node.a,by).sort((x,y)=>y[1].length-x[1].length||sorted(x[0],y[0]));
   if(node!==top&&bins.length===1&&!bins[0][0])return;
   bins.forEach(([h,a],idx)=>{
    const stop=!h,root=node===top;
    if(!root&&!stop){
     // Compress invariant stretches, but retain common named levels J1/J2, G2, R1a/b, etc.
     while(!bands[h]&&!a.some(r=>r.h===h)){
      const down=new Set(a.map(r=>r.path[r.path.indexOf(h)+1]));
      if(down.size!==1||![...down][0])break;
      h=[...down][0]
     }
    }
    const label=stop?node.h+' *':!exact&&bands[h]?bands[h]:h;
    const c=stop?'#849692':root&&!exact&&colors[label]?colors[label]:shade(N[h]?.color||node.color,idx);
    const child=make(a,h||node.h,label,c,node,stop||exact);
    node.children.push(child);split(child)
   })
  }
  split(top);return {tree,top}
 }
 function shade(hex,i){
  if(!/^#[\da-f]{6}$/i.test(hex))hex='#0d7669';
  const rgb=hex.slice(1).match(/../g).map(a=>parseInt(a,16));
  const l=rgb[0]*.299+rgb[1]*.587+rgb[2]*.114;
  return '#'+rgb.map(v=>Math.max(0,Math.min(255,Math.round(v*Math.min(1,133/Math.max(1,l))*[1,.76,1.08,.88][i%4]+[0,6,9,1][i%4]))).toString(16).padStart(2,'0')).join('')
 }
 function path(inner,outer,a,b){
  const pt=(r,t)=>[r*Math.cos(t),r*Math.sin(t)].map(x=>x.toFixed(4)).join(' ');
  const mid=(a+b)/2,arc=(r,t,cw)=>'A'+r+' '+r+' 0 0 '+cw+' '+pt(r,t);
  return 'M'+pt(outer,a)+arc(outer,mid,1)+arc(outer,b,1)+'L'+pt(inner,b)+arc(inner,mid,0)+arc(inner,a,0)+'Z'
 }
 const controls=(key,values,current)=>'<div class="ls-switch">'+values.map(([id,text])=>'<button type="button" data-ls="'+key+':'+id+'" aria-pressed="'+(String(current)===String(id))+'">'+text+'</button>').join('')+'</div>';
 const describe=(node,n)=>node.name+(node.h!==node.name&&!node.stop?' · '+node.h:'')+' · '+node.a.length+' из '+n+' · '+fmt(node.a.length,n);
 function body(){
  const {top,focus:f,tree}=session,n=f.a.length;
  const h=exact?1:depth,levels=[],arcs=[],words=[],bars=[],current=f.children.length?f.children:[f];
  function walk(list,a,b,den,lev){
   let t=a;
   for(const [j,z]of list.entries()){
    const last=lev===h||!z.children.length,end=j===list.length-1?b:t+(b-a)*z.a.length/den;
    levels.push({z,lev,a:t,b:end,last});
    if(!last)walk(z.children,t,end,z.a.length,lev+1);
    t=end
   }
  }
  walk(current,-Math.PI/2,1.5*Math.PI,n,1);
  const max=Math.max(...levels.map(o=>o.lev)),step=133/max;
  for(const {z,lev,a,b,last}of levels){
   const radius=62+(lev-1)*step,outer=last?195:radius+step,mid=(a+b)/2,dist=(radius+outer)/2;
   const desc=describe(z,n),title=e(desc),pct=fmt(z.a.length,n),text=z.name;
   arcs.push('<path d="'+path(radius,outer,a,b)+'" fill="'+z.color+'" stroke="white" stroke-width="'+((b-a)*radius<2?0.35:1.55)+'" role="button" data-ls="node:'+z.id+'" aria-label="'+title+'"><title>'+title+'</title></path>');
   const size=Math.max(10,Math.min(17,((b-a)*dist-6)/(text.length*.68), (outer-radius-5)*1.5/Math.max(1,text.length)));
   if((b-a)*dist>text.length*size*.66+7&&outer-radius>size+5){
    const ang=mid*180/Math.PI+90;
    words.push('<text transform="translate('+Math.cos(mid)*dist+' '+Math.sin(mid)*dist+') rotate('+(ang>90&&ang<270?ang+180:ang)+')" dy=".35em" font-size="'+size+'">'+e(text)+'</text>')
   }
   if(style==='bars'||lev===1)bars.push('<button type="button" class="ls-row" style="--level:'+(lev-1)+';--ink:'+z.color+'" data-ls="node:'+z.id+'" title="'+title+'"><i></i><span>'+e(text)+(z.h!==text&&!z.stop?' <small>'+e(z.h)+'</small>':'')+'</span><b>'+z.a.length+'</b><strong>'+pct+'</strong>'+(style==='bars'?'<em><u style="width:'+(100*z.a.length/n)+'%"></u></em>':'')+'</button>')
  }
  const rings='<svg class="ls-orbit" viewBox="-200 -200 400 400" xmlns="http://www.w3.org/2000/svg" aria-label="Распределение по отцовским линиям">'+arcs.join('')+'<g class="ls-word">'+words.join('')+'</g><g data-ls="node:0" role="button" aria-label="Вся выборка"><circle r="60" fill="#f3f8f5"/><text y="3" font-size="32" fill="#104b3d">'+n+'</text><text y="23" font-size="13" fill="#487268">'+(f===top?'тест'+(n%100>=11&&n%100<=14?'ов':n%10===1?'':n%10>=2&&n%10<=4?'а':'ов'):'из '+top.a.length)+'</text></g></svg>';
  const trail=[];for(let u=f;u;u=u.up)trail.unshift(btn('ls','node:'+u.id,e(u.name),'ls-step'));
  const detail=f===top?'':'<div class="ls-zoom"><div><strong>'+e(f.h)+'</strong> · '+n+' из '+top.a.length+' · '+fmt(n,top.a.length)+'</div>'+btn('ls','node:'+f.up.id,'← Назад','ls-step')+'</div><details class="ls-members"><summary>Образцы ветви · '+n+'</summary>'+f.a.map(r=>btn('person',r.j,'<span>'+e(iname(r))+'</span><b>'+e(r.h)+'</b>','pathrow')).join('')+'</details>';
  return '<section class="ls-panel" aria-label="Статистика по Y-ДНК"><div class="ls-lead"><h3>Отцовские линии</h3>'+controls('view',[['rings','Круги'],['bars','Полоски']],style)+'</div>'+
   '<div class="ls-menu">'+controls('kind',[[0,'Гаплогруппы'],[1,'Субклады']],+exact)+(!exact?'<div class="ls-depth"><small>Уровни</small>'+controls('depth',[1,2,3,4].map(i=>[i,i]),h)+'</div>':'')+'</div>'+
   (f!==top?'<div class="ls-trail">'+trail.join(' › ')+'</div>'+detail:'')+
   '<div class="ls-grid '+(style==='bars'?'ls-bars':'')+'">'+(style==='rings'?rings:'')+'<div class="ls-list">'+bars.join('')+'</div></div>'+
   '<p class="ls-note">'+(exact?'Субклады сгруппированы по метке на древе. Каждый результат учитывается один раз.':'Нажмите на сектор или строку, чтобы раскрыть ветвь. Вложенные ветви входят в итог родительской. '+(tree.some(z=>z.stop)?'Звёздочка означает, что ниже этого узла ветвь не указана. ':''))+' Доли рассчитаны по '+(f===top?'выборке проекта':'открытой ветви')+' и не отражают состав всего населения.</p></section>'
 }
 function start(rows){
  const unique=[...new Set(rows)];
  if(!unique.length){session=null;return '<div class="ls-empty"><strong>Пока нет тестов</strong><p>Село или общество есть в справочнике. Диаграмма появится после добавления первого результата.</p></div>'}
  const index=partition(unique);
  session={...index,focus:index.top};
  return '<div id="ls-host">'+body()+'</div>'
 }
 function act(attr){
  if(!session)return '';
  const [k,v]=attr.split(':');
  if(k==='view')style=v==='bars'?'bars':'rings';
  if(k==='kind'){exact=v==='1';const index=partition(session.top.a);session={...index,focus:index.top}}
  if(k==='depth')depth=Math.max(1,Math.min(4,Number(v)||1));
  if(k==='node')session.focus=session.tree[Number(v)]||session.top;
  return body()
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest?.('[data-ls]');if(!b)return;
  ev.stopImmediatePropagation();const host=$('ls-host');if(!host||!session)return;
  host.innerHTML=act(b.dataset.ls);
  if(b.dataset.ls.startsWith('node:'))host.scrollIntoView?.({block:'nearest'});
  if(ev.detail===0)Array.from(host.querySelectorAll('[data-ls]')).find(el=>el.dataset.ls===b.dataset.ls&&el.tagName==='BUTTON')?.focus({preventScroll:true})
 },true);
 return {start,act,partition}
})();

function showSocietyColors(){
 const used=new Set();
 const box=(label,ids)=>{
  const keep=ids.filter(k=>GeoPicker.opts[k]&&!used.has(k));
  keep.forEach(k=>used.add(k));
  return keep.length?'<h3>'+e(label)+'</h3><div class="swatch-grid">'+keep.map(k=>{
   const color=Community.color(k);
   return btn('geodetail',k,'<i style="background:'+color+'"></i><span>'+e(Community.label(k))+'<small>'+color.toUpperCase()+' · '+geoRows(k,R).length+' обр.</small></span>','swatch-row')
  }).join('')+'</div>':''
 };
 const families=GEO_INDEX.shades.map(([t,ids])=>box(t,ids.map(n=>'s'+n))).join('');
 const rest=Object.keys(GeoPicker.opts).filter(k=>k[0]==='s').sort((a,b)=>sorted(geoName(a),geoName(b)));
 sheet('Цвета обществ · '+rest.length,'<p class="ls-note">Выберите общество, чтобы открыть его статистику. Числа учитывают всю базу этого раздела. Близкие оттенки показывают связь по классификации проекта. Гумбет и Салатавия учитываются отдельно от Хунза.</p>'+families+box('Другие общества',rest)+'<p class="ls-note">Серый цвет на карте означает, что общество не указано.</p>');
 dlg.classList.add('villageDrawer')
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest?.('[data-colorkey]');if(!el)return;
 ev.stopImmediatePropagation();showSocietyColors()
},true);
