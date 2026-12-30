'use strict';
const ptypes=['Населённый пункт','Местность','Страна или регион','Нужна проверка'];
const place=k=>P[k],precision=k=>place(k).q,iname=r=>r.surname||'Без фамилии';
const flag=r=>`<img class="flag" alt="" src="${D.flags[r.fl]}">`;
const qty=(n,a,b,c)=>number(n)+' '+(n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c);
const tot=n=>qty(n,'образец','образца','образцов');
const hint=r=>r.p.map(k=>place(k).n).join(' · ');
const opts=(v,t)=>`<option value="${e(v)}">${e(t)}</option>`;
icons.geo='M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13z M15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0';
icons.societies='M3 21V10L8 5L13 10V21H3 M13 13L17 9L21 13V21H13 M7 21V15H9V21 M4 8V3H7V6';
const tabs={tree:'Древо',map:'3D-карта',branches:'Ветви',family:'Фамилии',geo:'Сёла',societies:'Общества'};
// Search in a second script without changing the source spelling.
function surnameKey(s){
 const roman={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
 return Array.from(String(s).toLowerCase(),x=>roman[x]??x).join('').replace(/dzh|dj|j/g,'dj').replace(/kh/g,'h').replace(/ye/g,'e').replace(/ei/g,'ey').replace(/[-’']/g,'')
}
for(const r of R){r.famKey=surnameKey(r.surname);r.search=norm([r.surname,r.clan,r.f2,r.words,r.label,hint(r),...r.p.map(k=>place(k).c),...r.path,...N[r.h].s].join(' '))}
const rankH=h=>N[h].cnt;
const matchesMain=r=>r.path.includes(branch)&&norm(query).split(' ').every(w=>{
 if(r.search.includes(w))return true;
 const key=surnameKey(w);return key.length>1&&r.famKey.includes(key)
});
let frameNext=false;
function refreshGeo(){
 highlight='';frameNext=true;folded.clear();render()
}
GeoPicker.mount(R,matchesMain,refreshGeo);
const placePair=(r,k)=>{let [a,b]=GeoPicker.pair(r,k);return e(a||'—')+(b?'<span class="geoSub">'+e(b)+'</span>':'')};
const stats=()=>`<div class="overview">${btn('tab','family','Фамилии <b>'+new Set(active.map(r=>r.surname).filter(Boolean)).size+'</b>','quiet')}${btn('directgeo','v','Сёла <b>'+geoIds('v',active).length+'</b>','quiet')}${btn('directgeo','s','Общества <b>'+geoIds('s',active).length+'</b>','quiet')}<span>Субклады <b>${new Set(active.map(r=>r.h)).size}</b></span></div>`;
for(const h of keys){
 N[h].ch.sort((x,y)=>rankH(y)-rankH(x)||sorted(x,y));
 N[h].ids.sort((a,b)=>sorted(B.get(a).f2,B.get(b).f2))
}
$('branch').innerHTML=keys.filter(h=>N[h].cnt).sort(sorted).map(h=>opts(h,(h===root?'Все ветви':h)+' · '+N[h].cnt)).join('');
function render(){
 hideTip();
 active=R.filter(r=>matchesMain(r)&&GeoPicker.match(r));
 if(frameNext&&tab==='map')framePoints(active);frameNext=false;
 $('nav').innerHTML=Object.entries(tabs).map(([k,t])=>btn('tab',k,svg(icons[k])+t,tab===k?'current':'')).join('');
 $('branch').value=branch;
 const path=seq(branch);
 $('trail').innerHTML=`<div class="crumbs">${path.length>4?btn('info',branch,'…','bare'):''}${path.slice(-4).map(h=>btn('up',h,h,h===branch?'bare here':'bare')).join('')}</div><span class="count">Образцов · ${active.length}</span>${hinfo(branch)}${tab!=='tree'&&active.length?btn('capture','','Снимок древа','geoShot'):''}<div class="spacer"></div>${stats()}`;
 main.className=tab;main.scrollTop=0;
 if(!active.length){currentScene=null;main.innerHTML=empty('Совпадений нет. Измените село, общество или ветвь.');return}
 if(tab==='tree')tree();else if(tab==='map')mapPage();else if(tab==='family')roster();else if(tab==='geo'||tab==='societies')directory();else listBranches()
}
function focusBranch(h,where=tab){
 if(!N[h]?.cnt)return;
 closeSheet();q.value=query='';branch=h;highlight='';zoom=1;folded.delete(h);tab=where;
 frameNext=true;render()
}
function distribution(rows,getLabel,onClick){
 return group(rows,getLabel).map(([name,items])=>btn(onClick,items[0].j,flag(items[0])+'<span class="grow">'+e(name)+'</span><b>'+items.length+'</b>','pathrow')).join('')
}
function sampleSheet(r){
 sheet([r.surname,r.h].filter(Boolean).join(' · '),`<div class="identity">${flag(r)}<strong>${e(r.f2)}</strong></div><div class="line">${btn('pin',r.h,'На древе','primary')}${hinfo(r.h)}${r.p.length?btn('locate',r.j,'На карте'):''}</div><div class="geoCard"><div><small>Тухум</small><b>${e(r.clan||'—')}</b></div><div><small>${r.move?"Переселение по анкете":"Село"}</small><b>${villageLinks(r)}</b></div><div><small>Общество</small><b>${placePair(r,'s')}</b></div></div>${geoActions(r)}${r.p.map(k=>btn('place',k,'<b>'+e(place(k).n)+'</b><small>'+ptypes[precision(k)]+'</small>','pathrow')).join('')||(r.label?'<p>Координаты не определены</p>':'<p>Место не указано</p>')}${dated(r.h)}${pathList(r.h)}<p class="muted">Возраст относится ко всей ветви. Красный значок обозначает раздел проекта. География приведена по анкетам. Совпадение фамилий само по себе не подтверждает родство.</p>`)
}
function surnameList(items){
 const groups=group(items.filter(r=>r.surname),r=>r.surname);
 if(!groups.length)return '';
 return '<details class="families"><summary>Фамилии · '+groups.length+'</summary><div class="line">'+groups.map(([name,arr])=>btn('surname',name,e(name)+' · '+arr.length,'chip')).join('')+'</div></details>'
}
function branchSheet(h){
 const v=N[h],rows=members(h);
 sheet(h,`<div class="line">${rows.length?btn('pin',h,'На древе','primary')+btn('hmap',h,'На карте'):''}${rows.length?btn('shotbranch',h,'Снимок древа','geoShot'):''}${link('https://discover.familytreedna.com/y-dna/'+h+'/classic','FTDNA Discover ↗')}</div>
 ${dated(h)}<p>В проекте с потомками · <b>${rows.length}</b>  &nbsp; На самом узле · <b>${v.ids.length}</b></p>
 ${v.ch.length?'<h3>Дочерние ветви</h3><div class="line">'+v.ch.map(k=>btn('info',k,e(k)+' · '+N[k].cnt,'chip')).join('')+'</div>':''}
 ${pathList(h)}<details><summary>Обозначения SNP · ${v.s.length}</summary><p>${e(v.s.join(' · '))}</p></details>
 ${surnameList(active.filter(r=>r.path.includes(h)))}${rows.length?'<h3>Страны и регионы</h3>'+distribution(rows,r=>r.f2,'region'):''}`)
}
function listBranches(){
 let kept=new Set(active.flatMap(r=>r.path.slice(r.path.indexOf(branch))));
 let list=keys.filter(h=>kept.has(h)).sort((a,b)=>rankH(b)-rankH(a)||sorted(a,b));
 main.innerHTML=`<section class="kpage"><h1>Ветви · ${list.length}</h1><p class="muted">Числа учитывают выбранные фильтры. Датировки приведены относительно 2026 года.</p>
 <div class="ktable"><table><thead><tr><th>Субклад</th><th>Родитель</th><th>Возраст ветви</th><th>Датировка</th><th>Интервал</th><th>Образцы</th><th></th></tr></thead><tbody>${list.map(h=>`<tr><td>${hbtn(h)}</td><td>${N[h].p?btn('info',N[h].p,N[h].p,'bare'):'—'}</td><td>${age(h)}</td><td>${date(N[h].year)}</td><td>${interval(h)}</td><td>${active.filter(r=>r.path.includes(h)).length}</td><td>${hinfo(h)}</td></tr>`).join('')}</tbody></table></div></section>`
}
function roster(){
 const rows=group(active,r=>JSON.stringify([r.h,r.fl,r.geoKey,r.surname,r.clan,...r.p])).sort((a,b)=>sorted(a[1][0].surname||'￿',b[1][0].surname||'￿'));
 main.innerHTML=`<section class="kpage"><h1>Фамилии участников</h1><p><strong>${new Set(active.map(r=>r.surname).filter(Boolean)).size}</strong> вариантов фамилий · С фамилией <strong>${active.filter(r=>r.surname).length}</strong> из ${active.length}</p><p class="muted">Объединены только записи с одинаковыми фамилией, тухумом, субкладом, флагом и географией. Прочерк означает, что фамилия не опубликована.</p><div class="ktable"><table><thead><tr><th>Фамилия участника</th><th>Тухум</th><th>Село</th><th>Общество</th><th>Регион из анкеты</th><th>Субклад</th><th>Возраст ветви</th><th>Образцы</th></tr></thead><tbody>${rows.map(([,a])=>{const r=a[0];return `<tr><td>${btn('person',r.j,flag(r)+e(r.surname||'—'),'bare')}</td><td>${e(r.clan||'—')}</td><td>${villageLinks(r)}</td><td>${placePair(r,'s')}</td><td>${e(r.f2)}</td><td>${hbtn(r.h)}</td><td>${age(r.h)}</td><td>${a.length}</td></tr>`}).join('')}</tbody></table></div></section>`
}
function mapPage(){
 mapRows=active;
 mapPins=active.flatMap(r=>r.p.map(k=>({r,k,key:k,p:place(k),q:precision(k)})));
 const spots=group(mapPins,x=>x.key);
 allLinks=net(mapPins);
 main.innerHTML=`<div class="globe"><canvas id="earth" tabindex="0" aria-label="Глобус"></canvas>
 <div class="mapTop">${btn('flat','',flat?'Глобус 3D':'Плоская карта','night')}${btn('labels','',labels?'Скрыть названия':'Названия','night')}</div>
 <div class="mapZoom">${btn('mz','+','+','night')}${btn('mz','-','−','night')}${btn('mz','0','◎','night')}</div>
 <div class="credit">Natural Earth · <span id="coords"></span></div></div>
 <aside class="locations"><div class="mapHead"><div class="eyebrow">${branch} · ${qty(spots.length,'точка','точки','точек')}</div>
 <h2>География ветви</h2><div class="line">${btn('wires','',connect==='off'?'Показать связи':'Скрыть связи','quiet')}${btn('help','','Легенда','bare')}</div>
 ${movementButtons(mapRows)}<small>Без точки · ${active.filter(r=>!r.p.length).length}. Один образец может иметь несколько мест.</small></div>
 <div class="pins">${spots.map(([k,a])=>btn('place',k,'<i class="geoDot" style="background:'+pointColors[precision(k)]+'"></i><span class="grow">'+e(place(k).n)+'<small>'+ptypes[precision(k)]+'</small></span><b>'+a.length+'</b>','sample')).join('')}</div></aside>`;
 if(!earth)createEarth();globe()
}
function placeSheet(k){
 if(place(k)?.code)return openGeo(place(k).code);
 const rows=active.filter(r=>r.p.includes(k)),p=place(k);
 sheet(p.n,`<p>${e(p.c)} · ${ptypes[p.q]}</p><div class="line">${btn('center',k,'Показать точку','primary')}${btn('shotpoint',k,'Снимок древа','geoShot')}</div>${surnameList(rows)}<h3>Субклады · ${tot(rows.length)}</h3>${group(rows,r=>r.h).map(([h,a])=>btn('info',h,'<b>'+h+'</b><span>'+a.length+'</span>','pathrow')).join('')}`)
}
function help(){
 sheet('О проекте Dagestan DNA',`<p>В аварском разделе ${tot(R.length)}. Включены аварские и андо-цезские записи из проекта AWAR-MAARULDNA, в том числе по названиям сёл и обществ. Красный флаг у образца обозначает аварский раздел. Логотип в шапке представляет весь проект Dagestan DNA. Этническая принадлежность по ДНК или одному месту не устанавливается.</p><p>Для поиска фамилии введите её в первое поле, например «Расулов» или «Rasulov». Написание фамилии сохранено по анкете. Для некоторых фамилий поиск по-русски приблизительный. Прочерк означает, что фамилия не указана или скрыта.</p><p>Введите «Гимры» или «Генуб» в поле села, «Андалал» или «ГӀандалал» в поле общества. В поле «Общество» выберите «Кудали» или «Кудали Бо». Эти же образцы можно найти по более широкому объединению «Андалал». Для сёл и обществ есть отдельные вкладки. Название села на древе открывает панель слева. Для поиска по тухуму введите в первое поле, например, «Гъалбац1илал». Если в анкете два родовых названия, они сохранены в исходном порядке. Чтобы изменить ширину столбца, потяните за двойную черту в шапке. Двойной щелчок вернёт исходную ширину. Связи с сельскими обществами XIX века восстановлены по названию села, остальные обозначения приведены по проекту и уточнениям владельца. Оба фильтра можно сочетать с SNP. Рядом с вариантом указано число образцов. Палочку можно набирать как Ӏ, 1, I, l или |.</p><p>Нажмите на SNP, чтобы открыть его потомков. Значки + и − раскрывают и сворачивают ветви. Наведение показывает путь до предка.</p><h3>География</h3>
 ${ptypes.map((s,i)=>'<p><i class="geoDot" style="background:'+pointColors[i]+'"></i>'+s+'</p>').join('')}
 <p>Включите «Показать стрелки» на карте, чтобы увидеть переселения по анкетам. Оранжевые стрелки направлены от исходного села к месту переселения. Другие линии соединяют места для образцов с одинаковым SNP. Они не доказывают близкое родство или маршрут переселения. Отсутствие точки означает, что место не указано или требует уточнения. Узнать человека по редкой комбинации признаков иногда возможно.</p>
 <p>Датировки ветвей приведены относительно 2026 года. Подпись группы с прогнозом не заменяет результат теста. Учтены две поправки владельца по Кудали. Справочник ветвей ${link('https://ftdnastat.github.io/data/','FTDNA через ftdnastat')} · 22.12.2026 · CC BY 4.0. Карта Natural Earth. Координаты проекта и GeoNames · CC BY 4.0. Названия из таблицы проекта и справочника KNAB. Значок предоставлен владельцем проекта.</p>`)
}
q.oninput=()=>{query=q.value.trim();refreshGeo()};
q.onkeydown=x=>{if(x.key!=='Enter')return;let h=keys.find(k=>N[k].cnt&&(norm(k)===norm(query)||norm(k.slice(2))===norm(query)));if(h)focusBranch(h);else if(active.length===1)sampleSheet(active[0]);q.blur()};
$('branch').onchange=x=>focusBranch(x.target.value);
document.addEventListener('keydown',x=>{
 if(x.key==='/'&&!dlg.open&&!x.target.closest('input,select,textarea')){x.preventDefault();q.focus()}
 if(x.key==='Enter'&&!x.defaultPrevented&&x.target.matches('g[data-node],g[data-person],g[data-info]'))x.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))
});
document.addEventListener('click',ev=>{
 const el=ev.target.closest('button,[data-node],[data-person],[data-info]');if(!el)return;
 const [act,v]=Object.entries(el.dataset)[0]||[];if(!act)return;
 switch(act){
 case 'person':return sampleSheet(B.get(+v));
 case 'info':return branchSheet(v);
 case 'close':return closeSheet();
 case 'help':return help();
 case 'pin':return focusBranch(v,'tree');
 case 'hmap':return focusBranch(v,'map');
 case 'scope':case 'up':return focusBranch(v);
 case 'reset':dirSearch='';GeoPicker.clear();folded.clear();return focusBranch(N[root].cnt?root:base,'tree');
 case 'home':return focusBranch(base);
 case 'node':if(filterClick||tab!=='tree'||dlg.open)return focusBranch(v,'tree');highlight=highlight===v?'':v;paintRoute(highlight);return;
 case 'tab':dirSearch='';tab=v;if(tab==='map')framePoints(active);break;
 case 'dir':vertical=v==='v';zoom=1;break;
 case 'axis':wideAxis=!wideAxis;break;
 case 'expand':showAllV=!showAllV;break;
 case 'markoff':highlight='';paintRoute('');return;
 case 'clickmode':filterClick=!filterClick;highlight='';break;
 case 'locate':case 'center':case 'cluster':case 'place':{
  const k=act==='locate'?B.get(+v).p[0]:v;
  closeSheet();tab='map';fly(k);render();if(act!=='center')placeSheet(k);return}
 case 'surname':closeSheet();query=q.value=v;tab='family';break;
 case 'region':closeSheet();query=q.value=B.get(+v).f2;tab='family';break;
 case 'wires':connect=connect==='off'?'exact':'off';break;
 case 'labels':labels=!labels;break;
 case 'flat':flat=!flat;frameNext=true;break;
 case 'mz':if(v==='0')framePoints(active);else mapZoom=clamp(mapZoom*(v==='+'?1.55:.64),.72,250);drawMap();return;
 default:return
 }
 render()
});
let resizeTimer;
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(tab==='tree')rebuildView();if(tab==='map')drawMap()},120)});
render();

