/* Display project counts and independently computed FTDNA Stat aggregates. */
const ProjectPanel=(()=>{
 const ref=FT_REFERENCE.by;
 function headline(h,rows){
  return '<div class="projectHeader"><div><div class="eyebrow">DAGESTAN DNA · АВАРСКИЙ РАЗДЕЛ</div><h1>'+e(h===base?'Древо отцовских линий':h)+'</h1></div><div class="projectMetrics">'+
   [['Образцы',rows.length],['Сёла',geoIds('v',rows).length],['Субклады',new Set(rows.map(r=>r.h)).size]].map(([k,v])=>'<span>'+k+'<b>'+number(v)+'</b></span>').join('')+
   btn('tab','stat','FTDNA Stat ↗','ftLink')+'</div></div>'
 }
 function source(){
  return '<p class="ftSource">'+link('https://ftdnastat.github.io/data/','FTDNA Stat · '+FT_REFERENCE.date)+' · '+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+' · Данные FamilyTreeDNA. Из '+number(FT_REFERENCE.total)+' узлов справочника извлечена статистика для '+number(Object.keys(ref).length)+' узлов проекта. Числа включают потомков, если не указано иное. Big Y входит в общее число тестов. Группы с общими потомками не суммируются. Доли выборки не описывают население села.</p>'
 }
 function world(h){
  const q=ref[h];if(!q)return '<p>Для нового SNP нет справочных данных.</p>';
  const [kits,big,direct,dbig,n,year,interval,countries]=q;
  return '<section class="world"><div class="subCaption"><strong>'+e(h)+' · FTDNA Stat</strong><small>Весь мир · '+FT_REFERENCE.date+'</small></div><div class="worldItems">'+
    [['Тесты с потомками',kits],['Из них Big Y',big],['На самом узле',direct],['Big Y на узле',dbig],['Узлы поддерева',n]].map(([l,v])=>'<div><small>'+l+'</small><b>'+number(v)+'</b></div>').join('')+'</div>'+
    (year==null?'':'<p>Общий предок по Discover · '+date(year)+(interval?.length?' ('+interval.map(date).join(' — ')+')':'')+'</p>')+
    (countries?.length?'<div class="ftCountries">'+countries.map(([l,v])=>'<span>'+e(l==='Unknown Origin'?'Страна не указана':l)+' <b>'+number(v)+'</b></span>').join('')+'</div>':'')+'</section>'
 }
 function chart(rows){
  const counters=group(rows,r=>r.h);
  return '<div class="ftChart">'+counters.slice(0,8).map(([h,a])=>'<button data-info="'+e(h)+'"><b>'+e(h)+'</b><i><em style="background:'+N[h].color+';width:'+Math.max(1,100*a.length/counters[0][1].length)+'%"></em></i><strong>'+a.length+'</strong></button>').join('')+'</div>'
 }
 function below(rows){
  if(!rows.length)return '';
  return '<section class="beneath"><div class="ftGrid"><div><h2>Субклады в выборке</h2>'+chart(rows)+'</div><div><h2>География выборки</h2><div class="vList">'+
    geoIds('v',rows).map(k=>[k,geoRows(k,rows).length]).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,n])=>btn('geodetail',k,e(geoName(k))+' <b>'+n+'</b>','chip')).join('')+'</div><div class="line">'+btn('tab','map','На карте','primary')+btn('tab','societies','Общества')+btn('tab','stat','Все ветви')+'</div></div></div>'+world(branch)+source()+'</section>'
 }
 function stats(){
  const local=new Map;
  for(let r of active)for(const h of r.path.slice(r.path.indexOf(branch)))local.set(h,(local.get(h)||0)+1);
  main.innerHTML='<section class="statsPage">'+headline(branch,active)+world(branch)+source()+
   '<div class="subCaption"><h2>Сравнение ветвей</h2><input id="statSearch" type="search" placeholder="Поиск по SNP" aria-label="Поиск в статистике"></div><div class="ftTable"><table><thead><tr><th>Ветвь</th><th>В выборке</th><th>В мире</th><th>Big Y</th><th>Мир · без потомков</th><th>Узлы</th><th>Предок · Discover</th></tr></thead><tbody id="ftRows"></tbody></table></div></section>';
  const search=$('statSearch');
  const list=[...local.keys()].sort((a,b)=>local.get(b)-local.get(a)||sorted(a,b));
  const refresh=()=>{
   const q=norm(search.value);
   $('ftRows').innerHTML=list.filter(h=>!q||norm(h+' '+(N[h].s||[]).join(' ')).includes(q)).map(h=>{
    const f=ref[h]||[];
    return '<tr><td>'+btn('info',h,e(h),'bare')+'</td><td>'+number(local.get(h))+'</td>'+[0,1,2,4].map(i=>'<td>'+(f[i]==null?'—':number(f[i]))+'</td>').join('')+'<td>'+date(f[5])+'</td></tr>'
   }).join('')||'<tr><td colspan="7">В выборке нет такой ветви</td></tr>'
  };search.oninput=refresh;refresh()
 }
 let last='',manual=false;
 function adapt(s,v){
  const key=[vertical,classic,branch,active.length,innerWidth<620,Math.round(v.clientWidth/120)].join('/');
  if(key!==last){last=key;manual=false}
  if(!manual&&v.clientWidth>0){
   const ratio=(v.clientWidth-4)/s.W;
   zoom=Math.min(1.05,Math.max(vertical ? .78 : innerWidth<620 ? .8 : .71,ratio));
  }
  const label=document.querySelector('[data-zoom="0"]');if(label)label.textContent=Math.round(zoom*100)+' %'
 }
 function nav(){
  return '<div class="jumpTree">'+btn('treepos','start',vertical?'К корню':'К узлам','quiet')+btn('treepos','list',vertical?'К образцам':'К фамилиям','quiet')+btn('treepos','adapt','По экрану','quiet')+btn('treepos','full',main.classList.contains('treeMax')?'Свернуть':'На весь экран','quiet')+'</div>'
 }
 document.addEventListener('click',ev=>{
  const x=ev.target.closest('[data-treepos],[data-zoom],[data-fit]');if(!x)return;
  const k=x.dataset.treepos;if(!k){manual=true;return}
  ev.stopImmediatePropagation();
  const v=$('viewport');if(!v)return;
  if(k==='full'){main.classList.toggle('treeMax');x.textContent=main.classList.contains('treeMax')?'Свернуть':'На весь экран';return}
  if(k==='adapt'){manual=false;tree();return}
  if(vertical){v.scrollLeft=Math.max(0,(v.scrollWidth-v.clientWidth)/2);v.scrollTop=k==='start'?0:v.scrollHeight}
  else v.scrollLeft=k==='start'?0:Math.min(v.scrollWidth-v.clientWidth,Math.max(0,(currentScene.cut||335)*zoom))
 },true);
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!dlg.open&&main.classList.contains('treeMax')){main.classList.remove('treeMax');const x=document.querySelector('[data-treepos="full"]');if(x)x.textContent='На весь экран'}});
 return {headline,stats,below,world,adapt,nav,manual:()=>manual=true}
})();

document.addEventListener('DOMContentLoaded',()=>{
 const nav=$('nav');if(!nav||!nav.parentElement||typeof tabs==='undefined')return;
 if(nav.parentElement.querySelector('.navAll'))return;
 const jump=document.createElement('select');jump.className='navAll';jump.setAttribute('aria-label','Перейти в раздел');
 jump.innerHTML='<option value="">Разделы</option>'+Object.entries(tabs).map(([k,v])=>'<option value="'+k+'">'+e(v)+'</option>').join('');
 jump.onchange=()=>{const k=jump.value;jump.value='';if(k)nav.querySelector('[data-tab="'+k+'"]')?.click()};
 nav.after(jump)
});
