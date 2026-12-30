/* Public and owner. Non-transitive STR hypotheses never run the SNP editor. */
const Kin=(()=>{
 const ok=x=>typeof x==='string'&&/^\d{1,3}(-\d{1,3})*$/.test(x);
 const ready=(r,n)=>r.str?.length>=n&&r.str.slice(0,n).every(ok);
 const steps=(a,b)=>a===b?0:a===0||b===0?1:Math.abs(a-b);
 function copies(a,b){
  if(a.length>b.length)return copies(b,a);
  // Match every shorter-array copy once. Only surplus copies may be skipped.
  let dp=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
   let next=Array(b.length+1).fill(Infinity);
   for(let j=i;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,dp[j-1]+steps(a[i-1],b[j-1]));
   dp=next
  }
  return dp[b.length]
 }
 function score(a,b,n){
  if(!ready(a,n)||!ready(b,n))return null;
  let dif=[],gd=0;
  for(let i=0;i<n;i++){
   let left=values(a.str[i]),right=values(b.str[i]);
   if(i===10&&left.length===1&&right.length===1&&left[0]&&right[0]){
    const x=+a.str[8],y=+b.str[8];if(x>0&&y>0){left=[left[0]-x];right=[right[0]-y]}
   }
   const d=copies(left,right);if(d)dif.push([i,d]);gd+=d
  }
  const eligible=gd<=(n===102?10:5);
  const approx=n===102&&gd===10?'≈ 1 000 лет':n===30&&[4,5].includes(gd)?'≈ 1 000–2 000 лет':'Без оценки возраста';
  return {a,b,n,gd,dif,eligible,approx,label:n===102?'Y-111':'Y-37'}
 }
 function evaluate(rows){
  const found=[];let count=0,skip=0,incompatible=0,over=0;
  for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
   const a=rows[i],b=rows[j];if(a.k===b.k)continue;
   const places=a.loc.v.filter(v=>b.loc.v.includes(v));
   if(!places.length)continue;
   const n=ready(a,102)&&ready(b,102)?102:30;
   if(!ready(a,n)||!ready(b,n)){skip++;continue}
   count++;
   if(!a.path.includes(b.h)&&!b.path.includes(a.h)){incompatible++;continue}
   const r=score(a,b,n);if(!r.eligible){over++;continue}
   r.places=places;r.anchor=lca(a,b);found.push(r)
  }
  found.sort((a,b)=>a.gd-b.gd||b.n-a.n);
  return {found,count,skip,over,incompatible}
 }
 const method='<details class="hypMethod"><summary>Как считаются отличия и возраст</summary><p>Для пары из одного села берём самую длинную общую полную панель. Y‑37 — первые 30 полей с учётом копий, предел 5 шагов. Y‑111 — 102 поля, предел 10. Незавершённые Y‑37 и расходящиеся ветви SNP исключены. Если обе Y‑111 полны, правило Y‑37 результат не переопределяет.</p><p>Разность повторов учитывается по шагам. Для DYS389II вычитается DYS389I, у многокопийных маркеров сравниваются упорядоченные копии. Дополнительная копия и переход к нулевому аллелю дают один шаг. Пустое поле не считается нулём. Число шагов не равно установленному числу мутаций.</p><p>Ориентиры автора проекта для Y‑37 при 4–5 шагах — 1 000–2 000 лет, для Y‑111 при 10 шагах — около 1 000 лет. Для других дистанций даты не назначаются. Это поисковая гипотеза без лабораторного доверительного интервала. Порог FTDNA по Y‑37 равен 4. Совпадения не доказывают общий терминальный SNP. При нескольких сёлах в анкете достаточно одного общего места. Пары не объединяются по цепочке.</p><p>'+link('https://help.familytreedna.com/hc/en-us/articles/6019925167631-Understanding-Y-DNA-Genetic-Distance','Генетическая дистанция FTDNA')+' · '+link('https://help.familytreedna.com/hc/en-us/articles/6399222636047-Y-DNA-FTDNATiP-Report-User-Guide','FTDNATiP')+'</p></details>';
 function badge(x){
  return '<span class="hypBadge">'+x.label+' · '+x.gd+' шаг. · полей с отличиями '+x.dif.length+'</span>'
 }
 function pair(x){
  const member=r=>btn('person',r.j,'<b>'+e(r.n)+'</b><small>'+e(r.k)+' · '+e(r.h)+'</small>','kinPerson');
  return '<article class="kinPair"><div class="subCaption"><strong>'+e(x.places.map(geoName).join(' · '))+'</strong>'+badge(x)+'</div><div class="kinBranch"><div><b>'+e(x.anchor)+'</b><small>Проверяемая связь STR</small><em>'+x.approx+'</em></div><div>'+member(x.a)+member(x.b)+'</div></div><div class="line">'+btn('hypair',x.a.j+'-'+x.b.j+'-'+x.n,'Сравнить маркеры','primary')+btn('info',x.anchor,'Общий узел SNP')+'</div><details><summary>Отличия по маркерам</summary>'+differences(x)+'</details></article>'
 }
 function differences(x){return x.dif.map(([i,d])=>'<p><b>'+e(H[i])+'</b> · '+e(x.a.str[i])+' → '+e(x.b.str[i])+' · '+d+' шаг.</p>').join('')||'<p>Совпали все значения панели</p>'}
 function view(rows,compact=false){
  const s=evaluate(rows);
  return '<section class="kinPage"><div class="eyebrow">СРАВНЕНИЕ В СЕЛЕ · ЭКСПЕРИМЕНТАЛЬНО</div><div class="subCaption"><h2>Гипотезы STR · '+s.found.length+'</h2>'+(!compact?btn('tab','tree','Вернуться к древу'):'')+'</div><p>Сравниваем только пары с общим селом. Пунктир обозначает гипотезу. Подтверждённое древо не изменено.</p><p class="muted">С полными панелями · '+s.count+' &nbsp; Разные ветви · '+s.incompatible+' &nbsp; Выше порога · '+s.over+' &nbsp; Недостаточно маркеров · '+s.skip+'</p>'+method+(s.found.length?'<div class="kinGrid">'+s.found.map(pair).join('')+'</div>':'<p>Для этой выборки нет пар, отвечающих всем условиям.</p>')+'</section>'
 }
 function card(id){
  const rows=geoRows(id,active);const n=evaluate(rows).found.length;
  return btn('hyv',id,'Гипотезы STR · '+n,'quiet')
 }
 function compare(a,b,n){
  if(![30,102].includes(n)||a===b)return '';
  const x=score(a,b,n);if(!x)return '<p>Для расчёта дистанции нужна целая панель у обоих участников.</p>';
  const allow=x.eligible&&a.loc.v.some(k=>b.loc.v.includes(k))&&(a.path.includes(b.h)||b.path.includes(a.h))&&!(n===30&&ready(a,102)&&ready(b,102));
  return '<div class="kinCompare">'+badge(x)+(allow?' · Гипотеза проекта · '+x.approx:' · Ветвь по этой панели не предполагается')+method+'</div>'
 }
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-hypair],[data-hyv]');if(!b)return;
  ev.stopImmediatePropagation();closeSheet();window.scrollTo?.(0,0);
  if(b.dataset.hyv){GeoPicker.set('v',b.dataset.hyv);tab='hyp';geoUpdate();return}
  [first,second,panel]=b.dataset.hypair.split('-').map(Number);tab='str';rankWithin=active.length<R.length;onlyDiff=true;strTab='compare';render()
 },true);
 return {score,evaluate,view,card,compare}
})();
