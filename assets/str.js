let strSort='rank',strTab='compare',strSearch='',strPageNum=0;
const panels=[[11,'Y-12'],[20,'Y-25'],[30,'Y-37'],[58,'Y-67'],[102,'Y-111']],values=x=>x.split('-').map(Number).sort((a,b)=>a-b);
function measure(a,b,n,details=false){
 let equal=0,all=0,list=[];
 for(let i=0;i<n;i++){
  const l=a.str[i],r=b.str[i],ok=!!(l&&r),same=ok&&values(l).join('-')===values(r).join('-');
  if(ok){all++;if(same)equal++}
  if(details){
   let comment='';if(!ok)comment='Нет пары значений';else if(same)comment='Совпадает';else{
    let x=values(l),y=values(r);
    if(x.length!==y.length)comment='Разное число копий';
    else comment=y.map((m,i)=>m-x[i]).map(d=>d===0?'0':(d>0?'+':'−')+Math.abs(d)).join(' / ');
   }
   list.push({i,h:H[i],l,r,ok,same,comment})
  }
 }
 return {all,equal,dif:all-equal,ratio:all?equal/all:null,list}
}
const percent=v=>v==null?'—':(100*v).toLocaleString('ru-RU',{maximumFractionDigits:2})+' %';
const opt=(k,s,v)=>`<option value="${e(k)}" ${k===v?'selected':''}>${e(s)}</option>`;
function picker(side,r){return btn('choose',side,`<div class="eyebrow">${side==='a'?'Первый профиль':'Второй профиль'}</div><div class="profile">${flag(r)}<div class="grow"><b dir="auto">${e(iname(r))}</b><small>${e(r.k)} · ${r.h} · ${r.vals} полей</small></div><strong>Выбрать</strong></div>`,'pickPerson')}
function choose(side){
 sheet(side==='a'?'Первый профиль':'Второй профиль',`<input type="search" autocomplete="off" placeholder="Фамилия, обозначение или ветвь" id="findPerson"><div id="options"></div>`);
 let input=$('findPerson');
 function fill(){
  let terms=norm(input.value).split(' '),arr=(rankWithin?active:R).filter(r=>terms.every(t=>r.search.includes(t))).sort((a,b)=>(norm(b.k)===norm(input.value))-(norm(a.k)===norm(input.value))||Number(b.path.includes(branch))-Number(a.path.includes(branch)));
  $('options').innerHTML=`<p>Найдено ${arr.length} · поиск по проекту · ${R.length}</p>`+arr.map(r=>btn('select'+side,r.j,flag(r)+`<span class="grow"><b>${e(iname(r))}</b><small>${e(r.k)} · ${r.h} · ${e(ftext(r))}</small></span><strong>${r.vals} полей</strong>`,'sample')).join('')
 }
 fill();input.oninput=fill;input.focus()
}
function strPage(){
 const a=B.get(first),b=B.get(second),h=lca(a,b),score=measure(a,b,panel,true);
 const full=score.all===panel;
 main.innerHTML=`<section class="workbench"><div class="headline"><div><h1>Сравнение Y-STR</h1><p>${a.k===b.k?'Выберите второй профиль.':'Сравниваются только поля со значением у обоих участников.'}</p></div><div class="line"><select id="panel" aria-label="Панель STR">${panels.map(([n,k])=>opt(n,k+' · '+n+' полей',panel)).join('')}</select>${btn('exportstr','','Скачать CSV')}</div></div>
 ${Kin.compare(a,b,panel)}<div class="profiles">${picker('a',a)}${btn('swap','','⇄','swap')}${picker('b',b)}</div>
 <div class="seg strseg">${[['compare','Отличия пары'],['rank','Близкие профили'],['matrix','Все маркеры']].map(([k,t])=>btn('strtab',k,t,k===strTab?'on':'')).join('')}</div>
 <div id="strzone"></div></section>`;
 if(strTab==='rank')return ranks(a);
 if(active.length<R.length&&strTab==='compare')$('strzone').insertAdjacentHTML?.('beforebegin','<div class="line">'+btn('within','',rankWithin?'Выбор профилей · только выборка':'Выбор профилей · весь проект','quiet')+'</div>');
 if(strTab==='compare'&&a===b){$('strzone').innerHTML='<p class="note">В текущей выборке нет второй анкеты с маркерами. Нажмите «Выбрать», чтобы добавить участника из всего проекта.</p>';return}
 if(strTab==='matrix')return matrix();
 let seen=score.list.filter(r=>!onlyDiff||r.ok&&!r.same);
 $('strzone').innerHTML=`<div class="metrics">${[[percent(score.ratio),'Совпадение полей'],[score.equal,'Совпало'],[score.dif,'Различается'],[panel-score.all,'Нет сравнения']].map(([n,t],i)=>`<div class="m${i}"><strong>${n}</strong>${t}</div>`).join('')}</div>
 <div class="line common"><span>Ближайший общий узел</span>${btn('info',h,h,'chip')}<strong>${age(h)}</strong>${btn('pin',h,'В древе','quiet')}<div class="spacer"></div><span>Сравнено ${score.all} из ${panel} полей</span></div>
 <p class="muted">Возраст узла относится ко всей ветви. ${!full?'Панель заполнена частично. ':''}Многокопийные маркеры считаются одним полем, копии отсортированы. Разность вычисляется для второго профиля относительно первого. Это не генетическая дистанция FTDNA.</p>
 ${score.all?`<div class="stripe">${score.list.map(r=>tr(`data-marker="${r.i}" title="${r.h} · ${r.l||'—'} / ${r.r||'—'}" aria-label="${r.h}"`,'',!r.ok?'none':r.same?'same':'diff')).join('')}</div>`:'<p class="note">Нет совместно заполненных полей. Сходство не определено.</p>'}
 <div class="line"><h3>Маркеры в порядке FTDNA</h3><div class="spacer"></div>${btn('diff','',onlyDiff?'Показать все':'Только отличия · '+score.dif,onlyDiff?'primary':'')}</div>
 <div class="tablewrap"><table><thead><tr><th>Маркер</th><th>${e(a.k)}</th><th>${e(b.k)}</th><th>Разность</th></tr></thead><tbody>${seen.map(r=>`<tr id="mark${r.i}" class="${!r.ok?'none':r.same?'same':'diff'}"><td>${r.h}</td><td>${r.l||'—'}</td><td>${r.r||'—'}</td><td>${r.comment}</td></tr>`).join('')}</tbody></table></div>${!seen.length?(score.all?'<p>Среди сравнимых полей отличий нет.</p>':'<p>Нет общих полей для сравнения.</p>'):''}`
}
function ranked(a){
 let min=Math.min(rankMin,panel,a.vals||panel),rows=rankWithin?active:R;
 let rr=rows.filter(b=>a.j!==b.j&&b.vals).map(b=>({b,h:lca(a,b),...measure(a,b,panel)})).filter(r=>r.all>=min);
 rr.sort((x,y)=>(rankBranch?Number(y.b.h===a.h)-Number(x.b.h===a.h):0)||y.ratio-x.ratio||y.all-x.all||sorted(x.b.k,y.b.k));
 return rr
}
function ranks(a){
 let arr=ranked(a),min=Math.min(rankMin,panel,a.vals||panel);
 $('strzone').innerHTML=`<h2>Сходство с первым профилем</h2><p>${e(iname(a))} · ${a.vals} заполненных полей. Сначала идёт большая доля совпадений, при равенстве — более полное сравнение. Короткие панели менее информативны.</p>
 <div class="line">Минимум полей <select id="cutoff" aria-label="Минимум сравнимых полей">${uniq([1,11,20,30,58,102,min]).filter(n=>n<=Math.min(panel,a.vals||panel)).sort((x,y)=>x-y).map(n=>opt(n,n,min)).join('')}</select>${btn('within','',rankWithin?'В выборке · '+active.length:'Все ветви · '+R.length,rankWithin?'primary':'')}${btn('sort','',rankBranch?'Сначала тот же SNP':'По сходству STR',rankBranch?'primary':'')}</div>
 <p class="muted">Найдено ${arr.length}. Нажмите на профиль, чтобы сравнить маркеры. Сходство STR само по себе не доказывает близкого родства.</p>
 ${arr.length?'':`<div class="note">${!a.vals?'В этой анкете нет STR. Выберите другой профиль.':'Нет подходящих профилей. Попробуйте уменьшить минимум заполненных полей или расширить выборку.'}</div>`}
 <div class="tablewrap"><table class="ranking"><thead><tr><th>Участник</th><th>Совпадение</th><th>Совпало / сравнили</th><th>Различия</th><th>Общий узел</th></tr></thead><tbody>${arr.map(({b,ratio,equal,all,dif,h})=>`<tr><td>${btn('selectb',b.j,flag(b)+`<span><b>${e(iname(b))}</b><small>${e(b.k)} · ${b.h}</small></span>`,'sample')}</td><td><strong>${percent(ratio)}</strong></td><td>${equal} / ${all}</td><td>${dif}</td><td>${btn('info',h,h,'bare')}</td></tr>`).join('')}</tbody></table></div>`
}
function matrix(){
 $('strzone').innerHTML=`<div class="line"><h2>Маркеры всех анкет</h2><div class="spacer"></div>${btn('within','',rankWithin?'В выборке · '+active.length:'Все ветви · '+R.length,rankWithin?'primary':'')}</div><input id="strSearch" type="search" placeholder="Найти участника" value="${e(strSearch)}"><div id="matrix"></div>`;
 $('strSearch').oninput=x=>{strSearch=x.target.value;strPageNum=0;fillMatrix()};fillMatrix()
}
const matrixRows=()=> (rankWithin?active:R).filter(r=>norm(strSearch).split(' ').every(s=>r.search.includes(s)));
function fillMatrix(){
 let ar=matrixRows(),n=40;strPageNum=Math.min(strPageNum,Math.max(0,Math.ceil(ar.length/n)-1));
 $('matrix').innerHTML=`<div class="line pagers">${btn('prev','','Назад')}<span>${ar.length?strPageNum*n+1:0}–${Math.min((strPageNum+1)*n,ar.length)} из ${ar.length}</span>${btn('next','','Далее')}</div><div class="tablewrap"><table class="mtx"><thead><tr><th>Профиль</th>${H.slice(0,panel).map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${ar.slice(strPageNum*n,(strPageNum+1)*n).map(r=>`<tr><td>${btn('person',r.j,e(iname(r))+'<small>'+e(r.k)+' · '+r.h+'</small>','bare')}</td>${r.str.slice(0,panel).map(x=>'<td>'+(x||'—')+'</td>').join('')}</tr>`).join('')}</tbody></table></div>`
}
function saveCSV(name,table){
 let s=table.map(row=>row.map(v=>'"'+(/^[=+@-]/.test(String(v))?"'":"")+String(v??'').replaceAll('"','""')+'"').join(';')).join('\r\n');
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',s],{type:'text/csv;charset=utf-8'}));a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function exportSTR(){
 let a=B.get(first),b=B.get(second);
 if(strTab==='rank')return saveCSV('DagestanDNA_rank_'+a.k,[['Тест','Профиль','Участник','Субклад','Общий узел','Совпало','Сравнили','Различия','Доля'],...ranked(a).map(x=>[a.k,x.b.k,x.b.n,x.b.h,x.h,x.equal,x.all,x.dif,percent(x.ratio)])]);
 if(strTab==='matrix')return saveCSV('DagestanDNA_STR',[['Kit','Name','Haplogroup',...H.slice(0,panel)],...matrixRows().map(r=>[r.k,r.n,r.h,...r.str.slice(0,panel)])]);
 saveCSV(a.k+'_'+b.k,[['Маркер',a.k,b.k,'Разность'],...measure(a,b,panel,true).list.filter(x=>!onlyDiff||x.ok&&!x.same).map(x=>[x.h,x.l,x.r,x.comment])])
}

function prepareSTR(rows){
 if(!rows.length)return;
 rankWithin=rows.length>1&&rows.length!==R.length;strPageNum=0;onlyDiff=false;strTab='compare';
 const match=Kin.evaluate(rows).found[0],arr=rows.filter(x=>x.vals).sort((a,b)=>b.vals-a.vals);
 const a=match?.a||arr[0]||rows[0],b=match?.b||arr[1]||a;if(a===b)rankWithin=false;
 first=a.j;second=b.j;panel=match?.n||[102,58,30,20,11].find(n=>a.vals>=n&&b.vals>=n)||30
}
