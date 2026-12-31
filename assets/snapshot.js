/* A capture owns its list of samples and an optional frozen viewport.
 * Full exports use a fresh layout. They never depend on an old tab's SVG. */
const shotViews={detail:'Горизонтальное · подробное',horizontal:'Горизонтальное · компактное',vertical:'Вертикальное · карточки',classic:'Вертикальное · классика'};
function liveView(){return vertical?(classic?'classic':'vertical'):(tableMode?'detail':'horizontal')}
function shotFilters(){
 const labels=GeoPicker.selection();
 if(query)labels.push('Поиск · '+query.slice(0,90));
 if(mode!=='all')labels.push(mode==='big'?'Big Y':'Со STR');
 return labels
}
function shotSelection(rows,rootKey,labels){
 return {rows:[...new Set(rows)],rootKey,labels:labels.filter(Boolean),view:liveView()}
}
function currentShot(){
 const spec=shotSelection(active,branch,shotFilters());
 const v=tab==='tree'&&$('viewport');
 if(v&&currentScene&&v.clientWidth>0&&v.clientHeight>0){
  spec.frame={scene:currentScene,k:zoom,width:v.clientWidth,height:v.clientHeight-(v.querySelector('.chronoKey')?.offsetHeight||0),left:v.scrollLeft,top:v.scrollTop,folds:folded.size};
 }
 return spec
}
function targetedShot(kind,id){
 let match,title,rootKey=base,source=active;
 if(kind==='geo'){
  const opt=GeoPicker.opts[id],field=id[0];
  if(!opt)return [];
  match=r=>r.loc[field].includes(id);
  title=(field==='s'?'Общество':'Село')+' · '+opt.ru
 }else if(kind==='branch'){
  if(!N[id])return [];
  match=r=>r.path.includes(id);rootKey=id;title='Ветвь · '+id
 }else if(kind==='point'){
  const spot=place(id);if(!spot)return [];
  const key=id.replace('?','');
  match=r=>r.p.some(k=>k.replace('?','')===key);
  source=mapPins.filter(p=>String(p.key).replace('?','')===key).map(p=>p.r);
  title='На карте · '+spot.n
 }else return [currentShot()];
 const all=shotSelection(R.filter(match),rootKey,[title]);
 const rows=[...new Set(source.filter(match))];
 const narrow=rows.length&&rows.length<all.rows.length;
 if(!narrow)return all.rows.length?[all]:[];
 const focus=rows.every(r=>r.path.includes(branch))&&seq(branch).includes(rootKey)?branch:rootKey;
 const parts=[title,...shotFilters().filter(s=>s!==title)];
 if(kind==='point'&&typeof mapPair!=='undefined'&&mapPair)parts.push('Пара образцов');
 return [shotSelection(rows,focus,parts),all]
}
function buildShot(spec,view=spec.view,visible=false){
 if(!spec.rows.length)throw Error('Нет образцов для снимка. Измените фильтры.');
 const frame=visible&&view===spec.view?spec.frame:null;
 let scene;
 if(frame)scene=frame.scene;
 else{
  // Use real row keys, even when two participants have the same surname.
  const layout=assemble(spec.rows,spec.rootKey,new Set(),false);
  if(!layout.rootNode||layout.order.length!==spec.rows.length||
     new Set(layout.order.map(r=>r.j)).size!==spec.rows.length)throw Error('Не удалось собрать выбранные образцы.');
  const renderDiagram={classic:classicTree,vertical:verticalTree,detail:detailTree,horizontal:compactTree}[view];
  scene=renderDiagram(layout,{clientWidth:['detail','horizontal'].includes(view)?1536:540,exportScale:1});
  scene.defs=vt.defs(layout.order,scene.flagSize)
 }
 const count=spec.rows.length,rootKey=spec.rootKey;
 const label=spec.labels.join('  /  ');
 const name=label||('Ветвь · '+rootKey);
 const top='Dagestan DNA   /   '+name+'   ·   '+count+' из '+R.length;
 const detail=[rootKey,shotViews[view],frame?'Видимая часть':'',D.admin?'Личная версия':'','FTDNA / ftdnastat · CC BY 4.0'].filter(Boolean).join('   ·   ');
 const file='Dagestan-DNA_'+(D.admin?'PRIVATE_':'')+(label?label.replace(/[^\p{L}\d._-]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,63)+'_':'')+rootKey.replace(/[^A-Za-z0-9._-]/g,'-')+'_'+count+'_'+view+(frame?'_view':'') ;
 return {scene,frame,view,top,detail,name,file,count,rootKey}
}
function snapPlan(visible=false,shot=buildShot(currentShot(),liveView(),visible)){
 const {scene:s,frame:f}=shot,k=f?.k||1;
 const limit=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
 const x=f?limit(f.left/k,0,s.W-1):0,y=f?limit(f.top/k,0,s.H-1):0;
 const w=f?limit(Math.ceil(f.width/k),1,s.W-x):s.W;
 const h=f?limit(Math.ceil(f.height/k-s.H0),1,s.H-y):s.H;
 const W=Math.max(w,640),H=h+s.H0+68;
 const scale=Math.min(f?Math.max(1.6,k*1.6):2,15990/W,15990/H,Math.sqrt(15000000/W/H));
 if(!Number.isFinite(W+H+scale)||scale<=0)throw Error('Неверный размер снимка.');
 return {x,y,W,H,w,h,scale,px:Math.max(1,Math.floor(W*scale)),py:Math.max(1,Math.floor(H*scale))}
}
function exportXML(visible=false,vector=true,shot=buildShot(currentShot(),liveView(),visible)){
 const s=shot.scene,p=snapPlan(visible,shot),z=vt;
 const header=(str,y,size,b)=>{
  const ctx=z.ctx??=document.createElement('canvas').getContext('2d');
  ctx.font=(b?'bold ':'')+size+'px Arial';
  const fit=size*Math.min(1,(p.W-32)/Math.max(1,ctx.measureText(str).width));
  return z.text(14,y,str,fit,b?z.ink:z.muted,b)
 };
 let content='<title>'+e(shot.top)+'</title>'+z.rect(0,0,p.W,p.H,'white')+s.defs+header(shot.top,26,18,1)+header(shot.detail,48,12,0);
 if(s.H0)content+=`<svg x="0" y="68" width="${p.w}" height="${s.H0}" viewBox="${p.x} 0 ${p.w} ${s.H0}">${s.axis}</svg>`;
 content+=`<svg x="0" y="${68+s.H0}" width="${p.w}" height="${p.h}" viewBox="${p.x} ${p.y} ${p.w} ${p.h}">${s.body}</svg>`;
 const xml=makeSVG(p.W,p.H,content,vector?1:p.scale);
 return {xml,p}
}

/* Discard callbacks from older selections and older render requests. */
let liveCapture=null;
function disposeShot(state){
 if(!state)return;
 state.ticket++;
 for(const url of state.urls)setTimeout(()=>URL.revokeObjectURL(url),90000);
 state.urls.clear();
 if(state.onClose)dlg.removeEventListener?.('close',state.onClose);
 if(liveCapture===state)liveCapture=null
}
function openShot(kind='current',id=''){
 const specs=targetedShot(kind,id).filter(s=>s.rows.length);
 if(!specs.length)return sheet('Снимок древа','<p>В выборке нет образцов. Измените фильтры и повторите попытку.</p>');
 disposeShot(liveCapture);
 const state=liveCapture={specs,index:0,view:specs[0].view,visible:false,format:'pdf',urls:new Set(),ticket:0};
 const option=(k,v,t,enabled)=>btn(k,v,t,enabled?'picked':'');
 const warning=D.admin?'Личная версия. Файл может содержать имена и номера наборов.':'В снимок попадут только открытые на сайте данные.';
 sheet('Снимок древа',`<section class="capturePanel">
 <div class="shotMeta" id="shotMeta"></div>
 ${specs.length>1?'<div class="shotControls" aria-label="Состав выборки">'+option('shotset','0','По фильтрам · '+specs[0].rows.length,true)+option('shotset','1','Вся группа · '+specs[1].rows.length,false)+'</div>':''}
 <div class="shotControls" role="group" aria-label="Вид древа" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr))">${Object.entries(shotViews).map(([v,n])=>option('shotview',v,n,state.view===v)).join('')}</div>
 ${specs[0].frame?'<div class="shotControls" aria-label="Область снимка">'+option('shotpart','all','Вся выборка',true)+option('shotpart','visible','Видимая часть',false)+'</div>':''}
 <div class="shotControls" aria-label="Формат файла">${['pdf','png','svg'].map(v=>option('shotformat',v,v.toUpperCase(),v==='pdf')).join('')}</div>
 <div id="snapState" role="status" aria-live="polite">Подготовка PDF…</div>
 <div id="shotLinks"></div>
 <div id="shotPreview"></div>
 <div class="shotMore"><button type="button" id="shotPrint" hidden>Печать / PDF</button><button type="button" id="shotRetry">Повторить</button></div>
 <p class="shotNote">Если браузер не скачивает файл, нажмите «Открыть» или «Печать / PDF». На телефоне можно сохранить PNG долгим нажатием на изображение.</p>
 <small>${warning}</small></section>`);
 const panel=$('snapState')?.closest?.('.capturePanel');if(!panel)return;
 const sync=()=>{
  const spec=specs[state.index];
  const values={shotview:state.view,shotpart:state.visible?'visible':'all',shotformat:state.format,shotset:String(state.index)};
  for(const el of panel.querySelectorAll('.shotControls button')){
   const [key,value]=Object.entries(el.dataset)[0],picked=values[key]===value;
   el.classList.toggle('picked',picked);el.setAttribute('aria-pressed',String(picked));
   if(key==='shotpart')el.parentNode.hidden=spec.view!==state.view
  }
  $('shotMeta').innerHTML='<b>'+e(spec.labels.join(' / ')||'Ветвь · '+spec.rootKey)+'</b><span>'+spec.rows.length+' из '+R.length+' · '+e(spec.rootKey)+(state.visible?' · Фрагмент экрана':' · Все строки выборки')+'</span>';
  prepareShot(state)
 };
 panel.addEventListener('click',ev=>{
  const el=ev.target.closest('button');if(!el)return;ev.stopPropagation();
  const d=el.dataset;
  if(d.shotview){state.view=d.shotview;state.visible=false}
  else if(d.shotformat)state.format=d.shotformat;
  else if(d.shotpart)state.visible=d.shotpart==='visible';
  else if(d.shotset!=null){state.index=+d.shotset;state.visible=false}
  else if(el.id!=='shotRetry')return;
  sync()
 });
 $('shotPrint').onclick=()=>{
  try{window.print()}catch{$('snapState').textContent='Здесь недоступна печать. Выберите PNG, затем сохраните изображение.'}
 };
 state.onClose=()=>{if(!dlg.open)disposeShot(state)};
 dlg.addEventListener('close',state.onClose);
 sync()
}
function captureURL(state,blob){
 const url=URL.createObjectURL(blob);state.urls.add(url);return url
}
async function createPNG(xml,p){
 const svg=new Blob([xml],{type:'image/svg+xml;charset=utf-8'});
 const url=URL.createObjectURL(svg),im=new Image(),c=document.createElement('canvas');
 try{
  await new Promise((ok,no)=>{
   const timer=setTimeout(()=>no(Error('Время ожидания изображения истекло')),20000);
   im.onload=()=>{clearTimeout(timer);ok()};im.onerror=()=>{clearTimeout(timer);no(Error('Не удалось прочитать изображение'))};im.src=url
  });
  for(const scale of [1,.68,.4]){
   c.width=Math.max(1,Math.floor(p.px*scale));c.height=Math.max(1,Math.floor(p.py*scale));
   try{
    const ctx=c.getContext('2d');if(!ctx)continue;
    ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);
    const blob=await new Promise((ok,no)=>{
     const timer=setTimeout(()=>no(Error('Время подготовки PNG истекло')),15000);
     c.toBlob(v=>{clearTimeout(timer);ok(v)},'image/png')
    });
    if(blob?.size)return {blob,detail:c.width+' × '+c.height+' px'}
   }catch(error){if(scale===.4)throw error}
  }
  throw Error('Недостаточно памяти для PNG')
 }finally{c.width=c.height=1;URL.revokeObjectURL(url)}
}
async function prepareShot(state){
 const token=++state.ticket,spec=state.specs[state.index],{view,visible,format}=state;
 const box=$('snapState'),links=$('shotLinks'),preview=$('shotPreview'),print=$('shotPrint');
 const stale=()=>state!==liveCapture||token!==state.ticket||!box.isConnected||!dlg.open;
 const ext=format.toUpperCase();
 for(const url of state.urls)setTimeout(()=>URL.revokeObjectURL(url),60000);
 state.urls.clear();links.replaceChildren();preview.replaceChildren();print.hidden=true;
 box.textContent='Подготовка '+ext+'…';
 try{
  await new Promise(ok=>setTimeout(ok,12));
  if(stale())return;
  const shot=buildShot(spec,view,visible);
  const {xml,p}=exportXML(visible,true,shot);
  const svg=new Blob([xml],{type:'image/svg+xml;charset=utf-8'});
  const pic=new Image();pic.alt='Предпросмотр · '+shot.name;pic.className='shotImage';
  pic.onload=()=>{if(!stale())print.hidden=false};
  pic.src=captureURL(state,svg);preview.append(pic);
  let blob,detail;
  if(format==='pdf'){
   const bytes=diagramPDF(visible,shot);
   if(bytes.byteLength<100||String.fromCharCode(...new Uint8Array(bytes,0,5))!=='%PDF-')throw Error('Проверка PDF не пройдена');
   blob=new Blob([bytes],{type:'application/pdf'});detail='Векторный PDF'
  }else if(format==='png'){
   const png=await createPNG(exportXML(visible,false,shot).xml,p);blob=png.blob;detail=png.detail
  }else{blob=svg;detail='Векторный SVG'}
  if(stale())return;
  if(!blob?.size)throw Error('Пустой файл');
  const name=shot.file+'.'+format,url=captureURL(state,blob);
  const save=document.createElement('a');save.download=name;save.href=url;save.textContent='Скачать '+ext;save.className='shotMain';
  const open=document.createElement('a');open.href=url;open.target='_blank';open.rel='noopener noreferrer';open.textContent='Открыть';
  links.append(save,open);
  box.textContent=detail+' · '+Math.ceil(blob.size/1024).toLocaleString('ru-RU')+' КБ · файл готов';
  if(format==='png')pic.src=url;
  if(typeof File==='function'&&navigator.canShare&&navigator.share){
   try{
    const files=[new File([blob],name,{type:blob.type.split(';')[0]})];
    if(navigator.canShare({files})){
     const share=document.createElement('button');share.type='button';share.textContent='Поделиться';
     share.onclick=()=>navigator.share({files}).catch(err=>{if(err.name!=='AbortError'&&!stale())box.textContent='Для сохранения выберите «Открыть».'});
     links.append(share)
    }
   }catch{}
  }
 }catch(err){
  if(stale())return;
  console.error(err);
  box.textContent='Не удалось создать '+ext+'. Выберите '+(format==='svg'?'PDF':'SVG')+' или нажмите «Повторить».'
 }
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('button[data-capture],button[data-palette],button[data-shotgeo],button[data-shotbranch],button[data-shotpoint]');
 if(!el)return;
 ev.preventDefault();ev.stopImmediatePropagation();
 if(el.hasAttribute('data-palette'))return showColors();
 for(const kind of ['geo','branch','point']){
  const id=el.dataset['shot'+kind];if(id)return openShot(kind,id)
 }
 openShot()
},true)

