/* Reusable, accessible list sorter for mouse, touch and keyboard. */
(()=>{
 const fields={h:'Субклад',age:'Возраст ветви',region:'Страна или регион',location:'Места происхождения'};
 function normalized(order,labels=fields){
  return [...new Set([...(Array.isArray(order)?order:[]),...Object.keys(labels)])].filter(k=>Object.hasOwn(labels,k))
 }
 function mount(box,labels,start,defaults,save,back,opts={}){
  const first=normalized(start,labels);
  box.innerHTML=`<section class="reorder">
   <p>Перетаскивайте строки за точки или нажимайте стрелки. ${opts.hint||''}</p>
   <div class="ordList"></div>
   <div class="ordFoot"><div class="ordStatus" role="status"></div><button type="button" class="ordReset">Сбросить</button><button type="button" class="ordCancel">Отмена</button><button type="button" class="ordSave">${opts.label||'Сохранить'}</button></div></section>`;
  const list=box.querySelector('.ordList'),status=box.querySelector('.ordStatus');
  const get=()=>Array.from(list.children,x=>x.dataset.key);
  let live=null,raf=0;
  function paint(keys){
   list.replaceChildren();
   for(const k of keys){
    let el=document.createElement('div');el.className='ordItem';el.dataset.key=k;
    el.innerHTML='<span class="grab" aria-hidden="true"><svg width="16" height="22" viewBox="0 0 16 22" fill="currentColor">'+[4,11,18].map(y=>'<circle cx="4" cy="'+y+'" r="1.7"/><circle cx="11" cy="'+y+'" r="1.7"/>').join('')+'</svg></span><span class="ordLabel"></span><button type="button" class="rise">↑</button><button type="button" class="fall">↓</button>';
    el.querySelector('.ordLabel').textContent=labels[k];
    for(const [which,delta] of [['rise',-1],['fall',1]]){
     const b=el.querySelector('.'+which);
     b.setAttribute('aria-label',(delta<0?'Выше · ':'Ниже · ')+labels[k]);
     b.onclick=()=>shift(el,delta,b)
    }
    list.append(el)
   }
  }
  function shift(el,delta,b){
   let other=delta>0?el.nextElementSibling:el.previousElementSibling;
   if(!other)return;
   if(delta<0)other.before(el);else other.after(el);
   b.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});
   status.textContent=labels[el.dataset.key]+' · '+(get().indexOf(el.dataset.key)+1)+' из '+list.children.length
  }
  function drag(){
   if(!live)return;
   const {el,y,scroller}=live,r=scroller.getBoundingClientRect();
   let dy=y<r.top+65?-9:y>r.bottom-85?9:0;
   if(dy)scroller.scrollTop+=dy;
   let before=[...list.children].find(n=>{if(n===el)return false;const b=n.getBoundingClientRect();return b.top+b.height/2>y});
   if(el.nextElementSibling!==(before||null))list.insertBefore(el,before||null);
   raf=requestAnimationFrame(drag)
  }
  list.onpointerdown=x=>{
   if(x.button!==0||live||!x.target.closest('.grab'))return;
   const el=x.target.closest('.ordItem');x.preventDefault();
   live={el,y:x.clientY,id:x.pointerId,scroller:box.closest('dialog')};list.setPointerCapture(x.pointerId);
   el.classList.add('lifting');raf=requestAnimationFrame(drag)
  };
  list.onpointermove=x=>{if(live&&live.id===x.pointerId)live.y=x.clientY};
  list.onlostpointercapture=list.onpointerup=list.onpointercancel=x=>{
   if(!live||x.pointerId!==live.id)return;cancelAnimationFrame(raf);
   live.el.classList.remove('lifting');live=null
  };
  box.closest('dialog').addEventListener('close',()=>{cancelAnimationFrame(raf);live=null},{once:true});
  paint(first);
  box.querySelector('.ordReset').onclick=()=>{paint(normalized(defaults,labels));status.textContent='Исходный порядок. Нажмите «Сохранить».'};
  box.querySelector('.ordCancel').onclick=back;
  box.querySelector('.ordSave').onclick=async ev=>{
   const b=ev.currentTarget;b.disabled=true;
   try{await save(get())}catch(err){status.textContent=err.message}finally{b.disabled=false}
  }
 }
 window.RowEditor={fields,normalized,mount};
})();

