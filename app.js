'use strict';
const ptypes=['Населённый пункт','Местность','Страна или регион','Нужна проверка'];
const place=k=>P[k],precision=k=>place(k).q,iname=r=>r.f2;
const flag=r=>`<img class="flag" alt="" src="${D.flags[r.fl]}">`;
const qty=(n,a,b,c)=>number(n)+' '+(n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c);
const tot=n=>qty(n,'образец','образца','образцов');
const hint=r=>r.p.map(k=>place(k).n).join(' · ');
const opts=(v,t)=>`<option value="${e(v)}">${e(t)}</option>`;
const tabs={tree:'Древо',map:'3D-карта',branches:'Ветви',family:'Образцы'};
for(const r of R)r.search=norm([r.f2,r.label,hint(r),...r.p.map(k=>place(k).c),...r.path,...N[r.h].s].join(' '));
const rankH=h=>N[h].cnt;
for(const h of keys){
 N[h].ch.sort((x,y)=>rankH(y)-rankH(x)||sorted(x,y));
 N[h].ids.sort((a,b)=>sorted(B.get(a).f2,B.get(b).f2))
}
$('branch').innerHTML=keys.filter(h=>N[h].cnt).sort(sorted).map(h=>opts(h,h+' · '+N[h].cnt)).join('');
function render(){
 hideTip();
 const words=norm(query).trim().split(' ').filter(Boolean);
 active=R.filter(r=>r.path.includes(branch)&&words.every(w=>r.search.includes(w)));
 $('nav').innerHTML=Object.entries(tabs).map(([k,t])=>btn('tab',k,svg(icons[k])+t,tab===k?'current':'')).join('');
 $('filters').innerHTML=[[root,'G-M406'],[base,'Весь проект']].map(([h,t])=>btn('scope',h,t+' <small>'+N[h].cnt+'</small>',branch===h?'active':'')).join('');
 $('branch').value=branch;
 const path=seq(branch);
 $('trail').innerHTML=`<div class="crumbs">${path.length>4?btn('info',branch,'…','bare'):''}${path.slice(-4).map(h=>btn('up',h,h,h===branch?'bare here':'bare')).join('')}</div><span class="count">Образцов · ${active.length}</span>${hinfo(branch)}<div class="spacer"></div><span class="subtext">${branch===base?'Включены смежные и вышестоящие ветви':'Общий предок · '+age(branch)}</span>`;
 main.className=tab;main.scrollTop=0;
 if(!active.length)return void(main.innerHTML=empty('В этой ветви совпадений нет'));
 if(tab==='tree')tree();else if(tab==='map')mapPage();else if(tab==='family')roster();else listBranches()
}
function focusBranch(h,where=tab){
 if(!N[h]?.cnt)return;
 closeSheet();q.value=query='';branch=h;highlight='';zoom=1;folded.delete(h);tab=where;
 if(tab==='map')framePoints(members(h));render()
}
function distribution(rows,getLabel,onClick){
 return group(rows,getLabel).map(([name,items])=>btn(onClick,items[0].j,flag(items[0])+'<span class="grow">'+e(name)+'</span><b>'+items.length+'</b>','pathrow')).join('')
}
function sampleSheet(r){
 sheet(r.h,`<div class="identity">${flag(r)}<strong>${e(r.f2)}</strong></div><div class="line">${btn('pin',r.h,'На древе','primary')}${hinfo(r.h)}${r.p.length?btn('locate',r.j,'На карте'):''}</div><h3>География</h3>${r.label&&r.label!==hint(r)?'<p>'+e(r.label)+'</p>':''}${r.p.map(k=>btn('place',k,'<b>'+e(place(k).n)+'</b><small>'+ptypes[precision(k)]+'</small>','pathrow')).join('')||(r.label?'<p>Координаты не определены</p>':'<p>Место не указано</p>')}${dated(r.h)}${pathList(r.h)}<p class="muted">Возраст относится ко всей ветви. Флаг обозначает географию проекта.</p>`)
}
function branchSheet(h){
 const v=N[h],rows=members(h);
 sheet(h,`<div class="line">${rows.length?btn('pin',h,'На древе','primary')+btn('hmap',h,'На карте'):''}${link('https://discover.familytreedna.com/y-dna/'+h+'/classic','FTDNA Discover ↗')}</div>
 ${dated(h)}<p>В проекте с потомками · <b>${rows.length}</b>  &nbsp; На самом узле · <b>${v.ids.length}</b></p>
 ${v.ch.length?'<h3>Дочерние ветви</h3><div class="line">'+v.ch.map(k=>btn('info',k,e(k)+' · '+N[k].cnt,'chip')).join('')+'</div>':''}
 ${pathList(h)}<details><summary>Обозначения SNP · ${v.s.length}</summary><p>${e(v.s.join(' · '))}</p></details>
 ${rows.length?'<h3>Страны и регионы</h3>'+distribution(rows,r=>r.f2,'region'):''}`)
}
function listBranches(){
 let kept=new Set(active.flatMap(r=>r.path.slice(r.path.indexOf(branch))));
 let list=keys.filter(h=>kept.has(h)).sort((a,b)=>rankH(b)-rankH(a)||sorted(a,b));
 main.innerHTML=`<section class="kpage"><h1>Ветви · ${list.length}</h1><p class="muted">Числа учитывают выбранные фильтры. Датировки приведены относительно 2026 года.</p>
 <div class="ktable"><table><thead><tr><th>Субклад</th><th>Родитель</th><th>Возраст ветви</th><th>Датировка</th><th>Интервал</th><th>Образцы</th><th></th></tr></thead><tbody>${list.map(h=>`<tr><td>${hbtn(h)}</td><td>${N[h].p?btn('info',N[h].p,N[h].p,'bare'):'—'}</td><td>${age(h)}</td><td>${date(N[h].year)}</td><td>${interval(h)}</td><td>${active.filter(r=>r.path.includes(h)).length}</td><td>${hinfo(h)}</td></tr>`).join('')}</tbody></table></div></section>`
}
function roster(){
 const rows=group(active,r=>JSON.stringify([r.h,r.fl,r.label,...r.p]));
 main.innerHTML=`<section class="kpage"><h1>Образцы · ${active.length}</h1><p class="muted">Совпадающие записи объединены по субкладу, флагу и местам происхождения.</p><div class="ktable"><table><thead><tr><th>Страна или регион</th><th>Места</th><th>Субклад</th><th>Возраст ветви</th><th>Образцы</th></tr></thead><tbody>${rows.map(([,a])=>{const r=a[0];return `<tr><td>${btn('person',r.j,flag(r)+e(r.f2),'bare')}</td><td>${e(r.label||hint(r)||'—')}</td><td>${hbtn(r.h)}</td><td>${age(r.h)}</td><td>${a.length}</td></tr>`}).join('')}</tbody></table></div></section>`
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
 <small>Без точки · ${active.filter(r=>!r.p.length).length}. Один образец может иметь несколько мест.</small></div>
 <div class="pins">${spots.map(([k,a])=>btn('place',k,'<i class="geoDot" style="background:'+pointColors[precision(k)]+'"></i><span class="grow">'+e(place(k).n)+'<small>'+ptypes[precision(k)]+'</small></span><b>'+a.length+'</b>','sample')).join('')}</div></aside>`;
 if(!earth)createEarth();globe()
}
function placeSheet(k){
 const rows=active.filter(r=>r.p.includes(k)),p=place(k);
 sheet(p.n,`<p>${e(p.c)} · ${ptypes[p.q]}</p><div class="line">${btn('center',k,'Показать точку','primary')}</div><h3>Субклады · ${tot(rows.length)}</h3>${group(rows,r=>r.h).map(([h,a])=>btn('info',h,'<b>'+h+'</b><span>'+a.length+'</span>','pathrow')).join('')}`)
}
function help(){
 sheet('О проекте G-M406',`<p>Основная выборка содержит ${tot(N[root].cnt)}. Весь проект включает также смежные линии и результаты с более общей меткой.</p><p>Нажмите на SNP, чтобы открыть его потомков. Значки + и − раскрывают и сворачивают ветви. Наведение показывает путь до предка.</p><h3>География</h3>
 ${ptypes.map((s,i)=>'<p><i class="geoDot" style="background:'+pointColors[i]+'"></i>'+s+'</p>').join('')}
 <p>Линии соединяют места для образцов с одинаковым SNP. Они не доказывают близкое родство или маршрут переселения. Флаг отражает регион по данным проекта. Узнать человека по редкой комбинации признаков иногда возможно.</p>
 <p>Датировки Discover от 18.12.2026. Справочник ветвей ${link('https://ftdnastat.github.io/data/','FTDNA через ftdnastat')} · 22.12.2026 · CC BY 4.0. Карта Natural Earth. Координаты проекта и GeoNames · CC BY 4.0. Флаги flag-icons и региональные значки.</p>`)
}
q.oninput=()=>{query=q.value.trim();highlight='';render()};
q.onkeydown=x=>{if(x.key!=='Enter')return;let h=keys.find(k=>N[k].cnt&&(norm(k)===norm(query)||norm(k.slice(2))===norm(query)));if(h)focusBranch(h);else if(active.length===1)sampleSheet(active[0]);q.blur()};
$('branch').onchange=x=>focusBranch(x.target.value);
document.addEventListener('keydown',x=>{
 if(x.key==='/'&&!dlg.open&&document.activeElement!==q){x.preventDefault();q.focus()}
 if(x.key==='Enter'&&x.target.matches('g[data-node],g[data-person],g[data-info]'))x.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))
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
 case 'reset':folded.clear();return focusBranch(N[root].cnt?root:base,'tree');
 case 'home':return focusBranch(base);
 case 'node':if(filterClick||tab!=='tree'||dlg.open)return focusBranch(v,'tree');highlight=highlight===v?'':v;paintRoute(highlight);return;
 case 'tab':tab=v;if(tab==='map')framePoints(active);break;
 case 'dir':vertical=v==='v';zoom=1;break;
 case 'axis':wideAxis=!wideAxis;break;
 case 'expand':showAllV=!showAllV;break;
 case 'markoff':highlight='';paintRoute('');return;
 case 'clickmode':filterClick=!filterClick;highlight='';break;
 case 'locate':case 'center':case 'cluster':case 'place':{
  const k=act==='locate'?B.get(+v).p[0]:v;
  closeSheet();tab='map';fly(k);render();if(act!=='center')placeSheet(k);return}
 case 'region':closeSheet();query=q.value=B.get(+v).f2;tab='family';break;
 case 'wires':connect=connect==='off'?'exact':'off';break;
 case 'labels':labels=!labels;break;
 case 'flat':flat=!flat;break;
 case 'mz':if(v==='0')framePoints(active);else mapZoom=clamp(mapZoom*(v==='+'?1.55:.64),.72,250);drawMap();return;
 default:return
 }
 render()
});
let resizeTimer;
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(tab==='tree')rebuildView();if(tab==='map')drawMap()},120)});
render();

