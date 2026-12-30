/* A society is independent from a village, even when their names agree.
   Ambiguous assignments are kept as multiple sectors, never guessed boundaries. */
const Community=(()=>{
 let enabled=false;
 const official={s31:'#d92335',s4:'#175bcd',s5:'#175bcd',s1:'#107944',s35:'#107944'};
 const cfg=()=>D.societies||{};
 const color=k=>cfg()[k]?.color||official[k]||'#576978';
 const clean=arr=>[...new Set(arr.filter(x=>GeoPicker.opts[x]&&!(x==='s1'&&arr.includes('s35'))))];
 const villageData={};
 function build(){
  for(const k of Object.keys(villageData))delete villageData[k];
  for(let r of R){
   const v=r.loc.v;
   if(v.length===1){const obj=villageData[v[0]]??=new Set;for(let s of clean(r.loc.s))obj.add(s)}
  }
  for(const row of R)for(const id of row.loc.v){
   if(!villageData[id]?.size&&row.loc.v[0]===id)villageData[id]=new Set(clean(row.loc.s))
  }
 }
 function ids(id){
  const manual=D.villageSoc?.[id];
  const arr=clean([...(villageData[id]||[]),...(manual||[])]);
  
  return arr.length?arr:['']
 }
 const label=k=>GeoPicker.opts[k]?.ru||'Требует уточнения';
 function pin(a){return ids(a.p.code)}
 function sectors(t,items,x,y,r){
  const keys=[...new Set(items.flatMap(pin).map(color))];
  for(let i=0;i<keys.length;i++){
   const a=-Math.PI*.5+i*2*Math.PI/keys.length;
   t.beginPath();t.moveTo(x,y);t.arc(x,y,r,a,a+2*Math.PI/keys.length);t.closePath();t.fillStyle=keys[i];t.fill()
  }
  t.beginPath();t.arc(x,y,r,0,Math.PI*2);t.lineWidth=1.6;t.strokeStyle='#fff';t.stroke()
 }
 function legend(){
  if(!enabled)return '';
  const count=new Map;
  for(let a of mapPins)for(let k of pin(a)){if(!count.has(k))count.set(k,new Set);count.get(k).add(a.key)}
  return '<details class="socLegend" open><summary>Цвета обществ · '+count.size+'</summary><p>Числа обозначают сёла. Секторы показывают несколько возможных привязок. Границы не проводятся.</p>'+Array.from(count).sort((a,b)=>b[1].size-a[1].size).map(([k,v])=>'<button data-locallegend="'+k+'"><i style="background:'+color(k)+'"></i>'+e(label(k))+'<b>'+v.size+'</b></button>').join('')+'</details>'
 }
 function list(k){
  const arr=[...new Set(mapPins.filter(a=>pin(a).includes(k)).map(a=>a.p.code).filter(Boolean))];
  sheet('Общество · '+label(k),'<p>Сёла на карте по текущей выборке. Карта предварительная.</p><div class="line">'+arr.map(id=>btn('geodetail',id,e(geoName(id)),'chip')).join('')+'</div>'+(k?btn('geodetail',k,'Открыть общество','primary'):''))
 }
 document.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-locallegend]');if(!el)return;ev.stopImmediatePropagation();list(el.dataset.locallegend)
 },true);
 build();
 return {ids,label,color,legend,pin,sectors,toggle(){enabled=!enabled},enabled:()=>enabled,build}
})();
