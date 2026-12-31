/* The codes refer only to reviewed geographical names, never to people. */
const GeoPicker=(()=>{
 const fields=['v','s'],boxes={},chosen={v:'',s:''},typed={v:'',s:''};
 const txt=t=>String(t||'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]));
 function fold(value){
  let t=String(value??'').toLowerCase().normalize('NFC').replace(/ё/g,'е').replace(/[\u0300-\u036f]/g,'');
  return t.split(/[\s—–‑_\-.,'’→/()№]+/).map(x=>/[а-яӏ]/.test(x)?
   x.replace(/[Ӏӏіil1|!]/g,'1').replace(/[aceopxtykmhb]/g,a=>'асеорхтукмнв'['aceopxtykmhb'.indexOf(a)]):x).join(' ').trim()
 }
 const dict={...GEO_INDEX.v,...GEO_INDEX.s};
 const opts=Object.fromEntries(Object.entries(dict).map(([id,[ru,av,extra]])=>{
  const tokens=[ru,av,...extra.split(' ')].filter(Boolean).map(fold);
  return [id,{ru,av,extra,tokens,all:tokens.join(' ')}]
 }));
 let villageSoc={};
 // Keep source membership distinct from the user-editable hierarchy.
 const original={...GEO_INDEX.parents},defaults={...original,s13:'s33'};
 function chain(k,links=GEO_INDEX.parents){
  const out=[],seen=new Set();
  while(k&&opts[k]&&!seen.has(k)){seen.add(k);out.push(k);k=links[k]}
  return out
 }
 function direct(ids,links=original){
  const list=[...new Set(ids.filter(k=>opts[k]&&k[0]==='s'))];
  return list.filter(k=>!list.some(j=>j!==k&&chain(j,links).includes(k)))
 }
 function expand(ids){return [...new Set(ids.flatMap(k=>chain(k)))]}
 function configure(ss={},vs={},parents={}){
  villageSoc=vs;
  for(let id of Object.keys(opts))if(id[0]==='s')delete opts[id];
  for(let id of new Set([...Object.keys(GEO_INDEX.s),...Object.keys(ss)])){
   const orig=GEO_INDEX.s[id]||[],ru=ss[id]?.ru||orig[0],av=ss[id]?.av||orig[1];
   const tokens=[ru,av,...orig,...(id==='s13'?['Jar','Djar']:id==='s33'?['Tsor','Tzor']:[])].filter(Boolean).map(fold);
   opts[id]={ru,av,tokens,all:tokens.join(' ')}
  }
  const links={...defaults,...parents};
  GEO_INDEX.parents=Object.fromEntries(Object.entries(links).filter(([k,u])=>opts[k]&&opts[u]&&k[0]==='s'&&u[0]==='s'));
  for(const k in GEO_INDEX.parents){
   const path=chain(k);
   if(GEO_INDEX.parents[path.at(-1)])throw Error('Циклическая связь обществ')
  }
 }
 function hit(k,str){
  if(!str)return true;
  const a=opts[k];
  return a&&(a.all.includes(str)||a.tokens.some(x=>x.replaceAll(' ','').includes(str.replaceAll(' ',''))))
 }
 function assign(r){
  const [v,s,reg]=(r.geoKey||'').split('/');
  const first=v.split(',')[0].split('>');
  r.move=first.length===2&&first.every(id=>opts[id])?first:null;
  r.loc={v:v?v.split(/[,>]/).filter(id=>opts[id]):[],s:s?s.replace(/^!/,'').split(',').filter(id=>opts[id]):[]};
  const manual=s?.startsWith('!'),known=Object.hasOwn(GEO_INDEX.resolve,r.geoKey);
  const local=r.loc.v.length===1?villageSoc[r.loc.v[0]]:undefined;
  r.socManual=!!(manual||local);
  if(!manual&&!known&&!r.loc.s.length&&r.loc.v.length)r.loc.s=[...(GEO_INDEX.home[r.loc.v[0]]||[])];
  if(!manual&&known)r.loc.s=GEO_INDEX.resolve[r.geoKey].filter(k=>opts[k]);
  if(!manual&&local)r.loc.s=local.filter(k=>opts[k]);
  r.socPlaces=manual||!known?r.loc.v:GEO_INDEX.anchors[r.geoKey];
  r.basis=r.socManual?'manual':GEO_INDEX.reason[r.geoKey]||(r.loc.s.length?'source':'unknown');
  r.ethnic=r.ethnic||'';
  r.directSoc=r.socManual?[...new Set(r.loc.s)]:direct(r.loc.s);
  r.loc.s=expand(r.directSoc);
  r.area=GEO_INDEX.reg[reg]||'';
  r.words=fold([...r.loc.v,...r.loc.s].map(k=>[opts[k].all,GEO_INDEX.districts[k]||''].join(' ')).join(' '));
  return r
 }
 function names(r,type,native=false){
  const values=r.loc[type].map(k=>opts[k][native?'av':'ru']);
  if(type==='v'&&r.move)return values.slice(0,2).join(' → ')+(values.length>2?' · '+values.slice(2).join(' · '):'');
  return values.join(type==='s'&&r.loc.s.every((k,i)=>!i||GEO_INDEX.parents[r.loc.s[i-1]]===k)?' › ':' · ')
 }
 function pair(r,type){
  let ru=names(r,type),av=names(r,type,true);return av&&ru!==av?[ru,av]:[ru,'']
 }
 function match(r,skip=''){
  return fields.every(f=>f===skip||(!chosen[f]&&!typed[f])||
   r.loc[f].some(k=>chosen[f]?k===chosen[f]:hit(k,typed[f])))
 }
 function close(f){
  const b=boxes[f];if(!b)return;
  b.list.hidden=true;b.index=-1;b.input.setAttribute('aria-expanded','false');
  b.input.removeAttribute('aria-activedescendant')
 }
 function set(f,id){
  const b=boxes[f];chosen[f]=id;typed[f]='';
  if(b){b.input.value=opts[id]?.ru||'';b.wrap.classList.toggle('picked',!!id);b.clear.hidden=!id;close(f)}
 }
 function clear(){for(let f of fields)set(f,'')}
 function any(){return fields.some(f=>chosen[f]||typed[f])}
 function selection(){
  return fields.flatMap(f=>{
   if(!chosen[f]&&!typed[f])return [];
   const name=opts[chosen[f]]?.ru||boxes[f]?.input.value.trim()||typed[f];
   return [(f==='s'?'Общество':'Село')+' · '+name.slice(0,72)]
  })
 }
 function labels(){return fields.map(f=>opts[chosen[f]]?.ru||boxes[f]?.input.value||'').filter(Boolean).join(' · ')}
 function mount(rows,context,update){
  for(const f of fields){
   const wrap=document.getElementById('geo-'+f);if(!wrap?.querySelector?.('input'))continue;
   const input=wrap.querySelector('input'),list=wrap.querySelector('.geoList'),clear=wrap.querySelector('button');
   const b=boxes[f]={wrap,input,list,clear,index:-1,ids:[]};
   const choose=id=>{
    if(!rows.some(r=>r.loc[f].includes(id))){input.blur();set(f,'');update();openGeo(id);return}
    set(f,id);input.blur();update();openGeo(id)
   };
   const show=()=>{
    const counts=new Map();
    for(const r of rows)if(match(r,f)&&context(r))for(let id of r.loc[f])counts.set(id,(counts.get(id)||0)+1);
    if(!chosen[f==='s'?'v':'s']&&typed[f])for(const id of Object.keys(opts)){
     if(id[0]===f&&!counts.has(id)&&!rows.some(r=>r.loc[f].includes(id)))counts.set(id,0)
    }
    const rank=k=>opts[k].tokens.some(x=>x===typed[f])?0:opts[k].tokens.some(x=>x.startsWith(typed[f]))?1:2;
    b.ids=Array.from(counts.keys()).filter(id=>hit(id,typed[f])).sort((x,y)=>rank(x)-rank(y)||Number(!counts.get(x))-Number(!counts.get(y))||opts[x].ru.localeCompare(opts[y].ru,'ru'));
    b.index=-1;input.removeAttribute('aria-activedescendant');
    list.innerHTML=b.ids.length?b.ids.map(id=>{
     const x=opts[id],more=GEO_INDEX.parents[id]?'Объединение · '+opts[GEO_INDEX.parents[id]].ru:GEO_INDEX.districts[id]||'';return `<button type="button" class="geoOption" role="option" tabindex="-1" aria-selected="${chosen[f]===id}" id="opt-${id}" data-place-code="${id}"><span>${f==='s'?Community.dot(id):''}${txt(x.ru)}${x.ru!==x.av?'<small>'+txt(x.av)+'</small>':''}${more?'<small>'+txt(more)+'</small>':''}</span><b>${counts.get(id)}</b></button>`
    }).join(''):'<p>Совпадений нет. Проверьте другие фильтры.</p>';
    list.hidden=false;list.scrollTop=0;input.setAttribute('aria-expanded','true')
   };
   input.addEventListener('focus',()=>{if(chosen[f])input.select();show()});
   input.addEventListener('click',()=>{if(list.hidden)show()});
   input.addEventListener('input',()=>{
    chosen[f]='';typed[f]=fold(input.value);clear.hidden=!input.value;
    wrap.classList.toggle('picked',!!typed[f]);update();show()
   });
   input.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'){ev.preventDefault();close(f);input.blur();return}
    if(ev.key==='Enter'){
     ev.preventDefault();ev.stopPropagation();
     if(!list.hidden&&b.ids.length)choose(b.ids[Math.max(0,b.index)]);return
    }
    if(!['ArrowDown','ArrowUp'].includes(ev.key))return;
    ev.preventDefault();if(list.hidden)show();if(!b.ids.length)return;
    b.index=(b.index+(ev.key==='ArrowDown'?1:b.index<0?0:-1)+b.ids.length)%b.ids.length;
    const el=list.children[b.index];list.querySelector('.hovered')?.classList.remove('hovered');
    el.classList.add('hovered');el.scrollIntoView({block:'nearest'});input.setAttribute('aria-activedescendant',el.id)
   });
   list.addEventListener('mousedown',x=>x.preventDefault());
   list.addEventListener('click',ev=>{
    const el=ev.target.closest('[data-place-code]');ev.stopPropagation();if(el)choose(el.dataset.placeCode)
   });
   clear.addEventListener('click',ev=>{ev.stopPropagation();set(f,'');input.blur();update()});
   wrap.addEventListener('focusout',()=>setTimeout(()=>{if(!wrap.contains(document.activeElement))close(f)},120));
   document.addEventListener('pointerdown',x=>{if(!wrap.contains(x.target))close(f)})
  }
 }
 return {chain,direct,expand,defaults,configure,selectedSociety:()=>chosen.s,selectedVillage:()=>chosen.v,fold,assign,names,pair,match,mount,clear,set,any,labels,selection,opts}
})();

/* The gazetteer contains no participant identifiers. */
function villageIndex(cards,places,rows){
 const oldKeys=new Map();
 for(const [key,d]of Object.entries(cards)){
  const opt=GeoPicker.opts[key];if(!opt)continue;
  const previous=opt.ru;
  for(const [point,p]of Object.entries(places))if(p.n===previous)oldKeys.set(point,key);
  Object.assign(opt,{ru:d.title,av:d.native||d.title});
  const words=[d.title,d.native,d.area].map(s=>GeoPicker.fold(s)).filter(Boolean);
  opt.tokens.push(...words);opt.all+=' '+words.join(' ');
  GEO_INDEX.districts[key]=d.area;
 }
 const assigned=new Map();
 for(const [key,d]of Object.entries(cards)){
  if(d.lat==null||d.lon==null)continue;
  const point=Array.from(oldKeys).find(([,id])=>id===key)?.[0]||'village-'+key;
  places[point]={n:d.title,c:d.area,lat:d.lat,lon:d.lon,src:d.reference,q:uncertainPoint(key,d)?3:0,code:key};
  assigned.set(key,point)
 }
 for(const r of rows){
  GeoPicker.assign(r);
  const moved=r.p.map(point=>oldKeys.has(point)?assigned.get(oldKeys.get(point)):point).filter(Boolean);
  for(const key of r.loc.v)if(assigned.has(key))moved.push(assigned.get(key));
  r.p=[...new Set(moved)];
  if(r.move)r.p=[...new Set([...r.loc.v.map(key=>assigned.get(key)).filter(Boolean),...r.p])];
  if(r.loc.v.length){
   [r.vill,r.av]=GeoPicker.pair(r,'v');
   r.label=r.village=r.vill
  }
  ;[r.soc,r.an]=GeoPicker.pair(r,'s')
 }
 for(const [point,key] of oldKeys)if(point!==assigned.get(key))delete places[point]
}
function villageIntro(key,card){
 const x=card,ok=x.lat!=null&&x.lon!=null;
 const pos=ok?x.lat.toFixed(5)+', '+x.lon.toFixed(5):'Координаты требуют уточнения';
 const title=[x.title,x.area].filter(Boolean).join(', ');
 const google='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(ok?x.lat+','+x.lon:title);
 const ya='https://yandex.ru/maps/?'+(ok?'ll='+x.lon+'%2C'+x.lat+'&z=14&pt='+x.lon+'%2C'+x.lat+'%2Cpm2gnm':'text='+encodeURIComponent(title));
 const credit=[e(x.credit),x.licenseUrl?link(x.licenseUrl,x.license):e(x.license),x.photoSource?link(x.photoSource,'Источник изображения ↗'):''].filter(Boolean).join(' · ');
 const image=x.photo?`<figure><img src="${e(x.photo)}" alt="${e(x.caption||x.title)}" title="Открыть полностью" role="button" data-phototoggle="1" tabindex="0" aria-expanded="false"><figcaption>${e(x.caption)}${credit?'<small>'+credit+'</small>':''}</figcaption></figure>`:
 '<div class="blankPic">'+svg('M3 4H21V20H3Z M3 16L9 10L14 15L17 12L21 16 M15 8a1.2 1.2 0 1 1 2.4 0a1.2 1.2 0 1 1-2.4 0',34)+'Фото пока нет</div>';
 const near=ok?Object.values(D.villages).filter(p=>p!==x&&p.lat!=null&&p.lon!=null).map(p=>[p,Math.hypot((p.lat-x.lat)*111.2,(p.lon-x.lon)*111.2*Math.cos(x.lat*Math.PI/180))]).filter(t=>t[1]>.05).sort((a,b)=>a[1]-b[1]).slice(0,2):[];
 return `<article class="vilStory">${image}
 <div class="vilByline">${e([x.native!==x.title?x.native:'',x.area].filter(Boolean).join(' · '))}</div>
 <p class="vilText">${e(x.text||'Описание пока не добавлено.')}</p>
 ${near.length?'<p class="nearInfo">Рядом в справочнике · '+near.map(([p,d])=>e(p.title)+' ≈ '+d.toFixed(1).replace('.',',')+' км').join(' · ')+' по прямой.</p>':''}
 <div class="vilSources">${link(x.source,'Источник описания ↗')} ${x.reference&&x.reference!==x.source?link(x.reference,'Координаты ↗'):''}</div>
 <div class="vilMaps"><strong>${svg(icons.geo,17)}${pos}${ok&&uncertainPoint(key,x)?' · уточнить':''}</strong>
 <div>${link(google,(ok?'':'Поиск · ')+'Google Maps ↗')}${link(ya,(ok?'':'Поиск · ')+'Яндекс Карты ↗')}</div></div>
 ${D.admin?btn('editvillage',key,'Редактировать фото и сведения','primary vilEdit'):''}</article>`
}
function villageLinks(r){
 return r.loc.v.map((id,i)=>(i===0?'':i===1&&r.move?' <span class="migArrow" title="Переселение по анкете">→</span> ':' · ')+btn('geodetail',id,e(geoName(id)),'bare geoInk')).join('')||'—'
}
function villageCell(r,x,y,w){
 const names=r.loc.v||[],s=vt;
 if(!names.length)return s.text(x,y+5,r.vill||'—',14,s.ink,0,'start',w);
 const title=names.map(geoName).join(' · '),av=GeoPicker.names(r,'v',true);
 const extra=names.length===1&&av&&title!==av;
 return names.map((k,i)=>{
  const part=w;
  const x1=x,y1=y+(names.length>2?-11+i*16:names.length===2?(i?15:-4):extra?-3:5);
  const body=s.text(x1,y1,(r.move?(i===1?'→ ':i>1?'· ':''):'')+geoName(k),names.length>2?12:14,'#096249',0,'start',part-3)+(extra?s.text(x,y+15,av,12,s.muted,0,'start',w-2):'');
  return `<g data-geodetail="${k}" role="button" class="vilLink" aria-label="Село ${e(geoName(k))}" tabindex="0">${s.rect(x1-1,names.length>1?y1-13:y-23,part,names.length>2?16:names.length===2?19:46,'transparent')}${body}</g>`
 }).join('')
}
function societiesAndVillages(){
 const f=tab==='societies'?'s':'v',v=f==='v',ids=(active.length===R.length?Object.keys(GeoPicker.opts).filter(k=>k[0]===f):geoIds(f,active)).sort((a,b)=>sorted(geoName(a),geoName(b)));
 const filter=v?'Село, район или общество':'Поиск по обществу';
 main.innerHTML=`<section class="kpage geoDirectory">
 <div class="dirTop"><div><div class="dirTag">СПРАВОЧНИК · ${ids.length}</div><h1>${v?'Сёла':'Общества'}</h1></div>
 <input id="dirSearch" type="search" aria-label="${filter}" placeholder="${filter}" value="${e(dirSearch)}"></div>
 <div class="dirFilters"><select id="dirRegion" aria-label="${v?'Район':'Тип общества'}"><option value="">${v?'Все районы':'Все типы'}</option></select>
 <select id="coverage" aria-label="Наличие результатов"><option value="">Все сёла</option><option value="yes">С тестами</option><option value="no">Без тестов</option></select>
 <select id="dirSort"  aria-label="Сортировка"><option value="az">По алфавиту</option><option value="size">По числу образцов</option></select>
 <span id="dirCount"></span></div><div id="geoItems"></div>
 <p class="muted">${v?'Названия из анкет, '+link('https://arhiiv.eki.ee/knab/valik/dagena.pdf','KNAB')+' и GeoNames. Перечень дополнен владельцем проекта. Названия без подтверждённых координат сохранены отдельно.':'Справочник сверен с анкетами проекта. Одно село может быть связано с несколькими обществами.'}</p></section>`;
 const search=$('dirSearch'),select=$('dirRegion'),sort=$('dirSort'),items=$('geoItems');
 const region=k=>v?(D.villages[k]?.area||'Без района').split(' · ')[0]:GEO_INDEX.parents[k]?geoName(GEO_INDEX.parents[k]):'Объединения и общества проекта';
 const scope=[...new Set(ids.map(region))].sort(sorted);
 select.innerHTML+=[...scope].map(n=>'<option>'+e(n)+'</option>').join('');
 const counts=new Map(ids.map(k=>[k,geoRows(k).length]));
 function draw(){
  const q=GeoPicker.fold(dirSearch);
  const list=ids.filter(k=>(!$('coverage').value||!!counts.get(k)===($('coverage').value==='yes'))&&(!select.value||region(k)===select.value)&&(!q||[GeoPicker.opts[k].all,GeoPicker.fold(geoDesc(k)),...Community.groups(k).map(s=>GeoPicker.opts[s]?.all||'')].some(x=>x.includes(q))));
  if(sort.value==='size')list.sort((a,b)=>counts.get(b)-counts.get(a));
  $('dirCount').textContent='Найдено · '+list.length;
  items.innerHTML=list.map(k=>{
   const d=D.villages[k],h=v?d?.area||geoDesc(k):geoDesc(k);
   return btn('geodetail',k,`${v?(d?.photo?'<img loading="lazy" alt="" class="vilThumb" data-thumb="'+k+'">':'<i class="vilThumb">'+svg(icons.geo,21)+'</i>'):''}<span class="placeText">${geoTitle(k)}<small>${e(h)}</small>${v?Community.ids(k).map(s=>'<small class="svName">'+Community.dot(s)+e(Community.label(s))+'</small>').join(''):''}</span><b>${counts.get(k)||'Нет тестов'}</b>`,'geoItem')
  }).join('')||'<p class="muted">По этим условиям совпадений нет.</p>';
  items.querySelectorAll('[data-thumb]').forEach(img=>img.src=D.villages[img.dataset.thumb].photo);
 }
 search.oninput=()=>{dirSearch=search.value;draw()};$('coverage').onchange=select.onchange=sort.onchange=draw;draw()
}
function openGeo(key,all=false){
 const wide=key==='all',v=key[0]==='v',card=D.villages[key];
 const specific=wide?active:geoRows(key),entire=wide?R:geoRows(key,R);
 const full=entire.length,rows=all?entire:specific;
 const count=fn=>new Set(rows.map(fn).filter(Boolean)).size;
 const action=(a,caption,cls='')=>btn('geofocus',key+':'+a,caption,cls);
 const title=wide?'Статистика выборки':geoName(key);
 const list=(ids,heading,ref=rows)=>ids.length?'<h3>'+heading+'</h3><div class="geoLinks">'+ids.map(k=>btn('geodetail',k,e(geoName(k))+' · '+geoRows(k,ref).length,'chip')).join('')+'</div>':'';
 const parent=GEO_INDEX.parents[key],children=Object.keys(GEO_INDEX.parents).filter(k=>GEO_INDEX.parents[k]===key);
 const places=wide?geoIds('v',rows):v?[]:Community.roster(key);
 const tested=places.filter(k=>geoRows(k,rows).length),waiting=places.filter(k=>!geoRows(k,R).length);
 const origin=wide?'':v?Community.ids(key).map(k=>k?Community.pill(k):'Общество не указано').join(' ')+(D.admin?' '+btn('assignsite',key,'Изменить','quiet'):''):Community.dot(key)+' '+e(Community.typeLabel(key))+' · '+e(Community.color(key).toUpperCase());
 const heritage=GEO_INDEX.past[key]||[],neighbors=GEO_INDEX.near[key]||[];
 const label=wide?'Y-ДНК · Аварский раздел':v?['Село',card?.native&&card.native!==title?card.native:'',card?.area].filter(Boolean).join(' · '):['Общество',GeoPicker.opts[key].av!==title?GeoPicker.opts[key].av:''].filter(Boolean).join(' · ');
 const filters=specific.length===full?'':'<div class="line"><small>По фильтрам · '+specific.length+' из '+full+'</small>'+btn('ls-scope',(all?'local':'full')+':'+key,all?'Вернуть фильтры':'Смотреть все '+full,'chip')+'</div>';
 const note=key==='s17'?'Магьдал — историческое Мехтулинское ханство. В проекте к обществу относится и Чугли. '+link('https://instituteofhistory.ru/media/library/publication/files/%D0%9E%D1%80%D0%B0%D0%B7%D0%B0%D0%B5%D0%B2_2002._%D0%9F%D0%B0%D0%BC%D1%8F%D1%82%D0%BD%D0%B8%D0%BA%D0%B8_%D1%82%D1%8E%D1%80%D0%BA%D0%BE%D1%8F%D0%B7%D1%8B%D1%87%D0%BD%D0%BE%D0%B9_%D0%B4%D0%B5%D0%BB%D0%BE%D0%B2%D0%BE%D0%B9_%D0%BF%D0%B5%D1%80%D0%B5%D0%BF%D0%B8%D1%81%D0%BA%D0%B8_%D0%B2_%D0%94%D0%B0%D0%B3%D0%B5%D1%81_0JcnVBQ.pdf#page=71','Историческая справка ↗'):'';
 sheet(title,`<div class="ls-origin">${e(label)} ${origin} ${parent?' в составе '+Community.pill(parent):''}</div>
 ${filters}
 ${!rows.length&&full?'<p>Под текущие фильтры не подходит ни один образец. Откройте полную выборку выше.</p>':LineStats.start(rows)}
 ${rows.length?'<div class="geoCounters"><div>Образцы<b>'+rows.length+'</b></div><div>Тухумы<b>'+count(r=>r.clan)+'</b></div><div>Субклады<b>'+count(r=>r.h)+'</b></div></div>':''}
 ${!wide&&rows.length?'<div class="line">'+(all&&full!==specific.length?action('full','Все на древе','primary'):action('tree','На древе','primary')+btn('shotgeo',key,'Снимок древа','geoShot')+action('family',D.admin?'Участники':'Фамилии')+(rows.some(r=>r.p.length)?action('map','На карте'):''))+'</div>':''}
 ${v&&card?'<details class="ls-reference" '+(!full?'open':'')+'><summary>О селе · фото и координаты</summary>'+villageIntro(key,card)+'</details>':''}
 ${heritage.length?'<p class="muted">Прежняя привязка в части анкет · '+heritage.map(k=>e(geoName(k))).join(', ')+'. В расчёте действует перечень владельца.</p>':''}
 ${note?'<p>'+note+'</p>':''}
 ${list(children,'Входящие общества')}
 ${neighbors.length?'<div class="ls-origin">Связанные общества · без автоматического объединения '+neighbors.map(Community.pill).join(' ')+'</div>':''}
 ${v?list(geoIds('s',rows).filter(k=>!Community.ids(key).includes(k)),'Также в анкетах и маршрутах'):list(tested,'Сёла с результатами · '+tested.length)}
 ${waiting.length?'<details class="ls-roster" '+(!tested.length?'open':'')+'><summary>Сёла без тестов · '+waiting.length+'</summary>'+list(waiting,'',R)+'</details>':''}
 ${!v&&!wide?list(geoIds('v',rows).filter(k=>!places.includes(k)),'Другие места из анкет'):''}
 ${count(r=>r.clan)?'<details class="families"><summary>Тухумы · '+count(r=>r.clan)+'</summary>'+group(rows.filter(r=>r.clan),r=>r.clan).map(([v,a])=>btn('clanfilter',v,e(v)+' · '+a.length,'chip')).join(' ')+'</details>':''}
 <div class="line">${v&&rows.length?Kin.card(key):D.admin&&!wide&&!v?btn('socedit',key,'Редактировать общество'):''}</div>
 ${!rows.length?'':'<details class="vMembers"><summary>Образцы · '+rows.length+'</summary>'+rows.map(r=>btn('person',r.j,'<span>'+e(iname(r))+' · '+e(r.k)+'</span><b>'+e(r.h)+'</b>','pathrow')).join('')+'</details>'}
 ${!wide?villageMoves(rows,key):''}${D.admin?'':surnameList(rows)}
 ${rows.length?'<h3>Субклады</h3>'+group(rows,r=>r.h).map(([h,a])=>btn('info',h,'<b>'+e(h)+'</b><span>'+a.length+'</span>','pathrow')).join(''):''}`);
 dlg.classList.add('villageDrawer');dlg.scrollTop=0;$('body').scrollTop=0
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest?.('[data-ls-scope]');if(!el)return;
 ev.stopImmediatePropagation();const [mode,key]=el.dataset.lsScope.split(':');openGeo(key,mode==='full')
},true);

function geoDetail(k){openGeo(k)}
function directory(){if(tab==='societies')return Community.directory();societiesAndVillages()}
let dirSearch='';
function socBasis(r){
  const previous=GEO_INDEX.before[r.geoKey];
  const basis=({owner:'Уточнение владельца',manual:'Задано вручную',source:'Обозначение из анкеты',group:'Группа по анкете',prior:'По прежнему справочнику',related:'По другим анкетам села',mixed:'По анкетам и справочнику',unknown:'Требует уточнения'})[r.basis]||'Уточнить';
  return basis+(previous?.length?' · Прежняя привязка · '+previous.map(k=>GeoPicker.opts[k]?.ru).join(' / '):'')
}
const geoRows=(k,list=active)=>list.filter(r=>r.loc[k[0]]?.includes(k));
const geoIds=(type,list)=>[...new Set(list.flatMap(r=>r.loc[type]))].sort((a,b)=>sorted(GeoPicker.opts[a].ru,GeoPicker.opts[b].ru));
const geoName=k=>GeoPicker.opts[k].ru;
const geoDesc=k=>k[0]==='v'?(GEO_INDEX.districts[k]||'Населённый пункт'):GEO_INDEX.parents[k]?'Объединение · '+geoName(GEO_INDEX.parents[k]):k==='s17'?'Мехтулинское ханство':'Общество или объединение проекта';
const geoTitle=k=>{const o=GeoPicker.opts[k];return e(o.ru)+(o.av&&o.av!==o.ru?' <small>'+e(o.av)+'</small>':'')};
function geoActions(r){
 return '<div class="geoLinks">'+['v','s'].flatMap(f=>r.loc[f].map(k=>btn('geodetail',k,(f==='v'?'Село · ':'Общество · ')+e(geoName(k)),'chip'))).join('')+'</div>'
}
document.addEventListener('keydown',ev=>{
 if(ev.target.dataset?.phototoggle&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();ev.target.click();return}
 const el=ev.target.closest?.('g[data-geodetail]');
 if(el&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();ev.stopImmediatePropagation();openGeo(el.dataset.geodetail)}
},true);
document.addEventListener('click',ev=>{
 if(ev.target.dataset?.phototoggle){const el=ev.target;const full=el.classList.toggle('wholePhoto');el.setAttribute('aria-expanded',String(full));el.title=full?'Свернуть':'Открыть полностью';return}
 const el=ev.target.closest('[data-geodetail],[data-geofocus],[data-editvillage],[data-clanfilter],[data-directgeo]');if(!el)return;
 ev.stopImmediatePropagation();
 const d=el.dataset;
 if(d.geodetail)return openGeo(d.geodetail,!!el.closest?.('.swatch-grid'));
 if(d.editvillage&&D.admin){const view=recordView(null,'village',d.editvillage);closeSheet();return parent.changeRecord('village',d.editvillage,view)}
 if(d.directgeo){dirSearch='';tab=d.directgeo==='v'?'geo':'societies';return render()}
 if(d.clanfilter){closeSheet();q.value=query=d.clanfilter;tab='tree';folded.clear();render();return}
 if(d.geofocus){
  if(d.geofocus.endsWith(':map')&&d.geofocus.startsWith('s'))return Community.openMap(d.geofocus.split(':')[0]);
  if(typeof mapPair!=='undefined'&&D.admin)mapPair=false;
  const [key,target]=d.geofocus.split(':');closeSheet();
  if(target==='full'){branch=base;GeoPicker.clear();mode='all';q.value=query=''}
  GeoPicker.set(key[0],key);tab=target==='full'?'tree':target;zoom=1;
  if(D.admin)geoUpdate();else refreshGeo()
 }
},true)



/* Click targets for both compact and full vertical cards. */
function villageRow(r,x,y,w,font){
 const ids=r.loc.v||[],s=vt;
 if(!ids.length)return s.text(x,y,r.vill||r.f2||'—',font,s.muted,0,'start',w);
 const dx=w/ids.length;
 return ids.map((key,i)=>{
  const left=x+i*dx;
  return `<g data-geodetail="${key}" role="button" class="vilLink" aria-label="Село ${e(geoName(key))}" tabindex="0"><title>${e(geoName(key))}</title>${s.rect(left,y-font-2,dx,font+7,'transparent')}${s.text(left,y,(i===1&&r.move?'→ ':'')+geoName(key),font,'#096249',0,'start',dx-2)}</g>`
 }).join('')
}
function uncertainPoint(key,v){
 return key==='v123'&&v.text.includes('Привязка требует подтверждения')
}


/* Migrations are attested by directed locality entries, independent of SNP links. */
let migrationLines=false;
function routeText(r){
 return r.move?.map(k=>geoName(k)).join(' → ')||''
}
function villageMoves(rows,key){
 const hits=rows.filter(r=>r.move&&(!key||key[0]==='s'||r.move.includes(key)));
 if(!hits.length)return '';
 return '<h3>Переселения по анкетам · '+hits.length+'</h3><div class="geoLinks">'+
 hits.map(r=>btn('person',r.j,'<b>'+e(routeText(r))+'</b><small>'+e([r.clan,r.h].filter(Boolean).join(' · '))+'</small>','pathrow migrationRow')).join('')+
 '</div><p class="muted">Стрелка направлена от исходного села к месту переселения. Связь относится к указанной семье.</p>'
}
function movementButtons(list){
 const count=list.filter(r=>r.move).length;
 return count?`<div class="line moves">${btn('moves','list','Переселения · '+count,'quiet')}${btn('moves','toggle',migrationLines?'Скрыть стрелки':'Показать стрелки','quiet')}</div>${migrationLines?'<small>Оранжевые стрелки показывают направление по анкете, когда обе точки известны.</small>':''}`:''
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest?.('[data-moves]');if(!el)return;
 ev.stopImmediatePropagation();
 if(el.dataset.moves==='list')return sheet('Переселения',villageMoves(mapRows,''));
 migrationLines=!migrationLines;mapPage()
},true)
function traceMigrations(ctx,project){
 if(!migrationLines)return;
 const known=new Map(mapPins.map(t=>[t.p.code,t.p]));
 ctx.save();
 for(const r of mapRows){
  if(!r.move)continue;
  const [a,b]=r.move.map(id=>known.get(id));if(!a||!b)continue;
  const [x,y,z]=project(a.lat,a.lon),[X,Y,Z]=project(b.lat,b.lon);
  const len=Math.hypot(X-x,Y-y);if(z<0||Z<0||len<34)continue;
  const u=(X-x)/len,v=(Y-y)/len;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);
  ctx.strokeStyle='#4a260c';ctx.lineWidth=4;ctx.stroke();
  ctx.setLineDash([6,3]);ctx.strokeStyle='#ffbd60';ctx.lineWidth=2.5;ctx.stroke();ctx.setLineDash([]);
  const cx=x+.56*(X-x),cy=y+.56*(Y-y);
  ctx.beginPath();ctx.moveTo(cx+7*u,cy+7*v);ctx.lineTo(cx-6*u-6*v,cy-6*v+6*u);ctx.lineTo(cx-6*u+6*v,cy-6*v-6*u);ctx.closePath();
  ctx.strokeStyle='#572500';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#ffb342';ctx.fill()
 }
 ctx.restore()
}

function societyCell(r,s){
 const id=r.loc.s[0];if(!id)return s;
 return '<g data-geodetail="'+id+'" class="vilLink" role="button" aria-label="Общество '+e(geoName(id))+'" tabindex="0">'+s+'</g>'
}
