/* Zoom operates on the two SVGs without rebuilding the DOM or losing the pointer anchor. */
function scaleDiagram(k,clientX,clientY,dx=0,dy=0){ProjectPanel.manual();
 const v=$('viewport');if(!currentScene||!v||!Number.isFinite(k))return;
 const box=v.getBoundingClientRect(),x=clientX==null?v.clientWidth/2:clientX-box.left,y=(clientY==null?v.clientHeight/2:clientY-box.top)-(v.querySelector('.chronoKey')?.offsetHeight||0);
 const ax=(v.scrollLeft+x-dx)/zoom,ay=(v.scrollTop+y-dy)/zoom;
 zoom=Math.max(.001,Math.min(6,k));
 for(const el of v.querySelectorAll('svg')){
  const h=el.classList.contains('stickyTime')?currentScene.H0:currentScene.H;
  el.setAttribute('width',Math.round(currentScene.W*zoom));el.setAttribute('height',Math.round(h*zoom))
 }
 v.scrollLeft=ax*zoom-x;v.scrollTop=ay*zoom-y;
 const output=document.querySelector('[data-zoom="0"]');if(output)output.textContent=(zoom*100).toFixed(zoom<.1?1:0)+' %';
}
function gestureControls(v){
 let two,drag,held,block=0;
 const pts=new Map();
 function pair(){const [a,b]=pts.values();return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))]}
 v.addEventListener('wheel',ev=>{
  if(!(ev.ctrlKey||ev.metaKey))return;ev.preventDefault();if(!held)scaleDiagram(zoom*Math.exp(-ev.deltaY*(ev.deltaMode?0.12:0.009)),ev.clientX,ev.clientY)
 },{passive:false});
 v.addEventListener('gesturestart',ev=>{ev.preventDefault();held=zoom},{passive:false});
 v.addEventListener('gesturechange',ev=>{ev.preventDefault();if(held&&pts.size<2)scaleDiagram(held*ev.scale,ev.clientX||null,ev.clientY||null)},{passive:false});
 v.addEventListener('gestureend',ev=>{ev.preventDefault();held=null},{passive:false});
 v.onpointerdown=x=>{
  if(x.button>0)return;
  pts.set(x.pointerId,[x.clientX,x.clientY]);drag=false;
  if(pts.size===2){two=pair();block=Date.now()+420}
 };
 v.onpointermove=x=>{
  let p=pts.get(x.pointerId);if(!p)return;
  let dx=x.clientX-p[0],dy=x.clientY-p[1];
  if(!drag&&pts.size===1&&Math.hypot(dx,dy)<4)return;
  if(!drag){drag=true;for(const id of pts.keys())try{v.setPointerCapture(id)}catch{}hideTip()}
  pts.set(x.pointerId,[x.clientX,x.clientY]);block=Date.now()+350;
  if(pts.size>1){let u=pair();if(two)scaleDiagram(zoom*u[2]/two[2],u[0],u[1],u[0]-two[0],u[1]-two[1]);two=u}
  else {v.scrollLeft-=dx;v.scrollTop-=dy}
 };
 v.onpointerup=v.onpointercancel=x=>{pts.delete(x.pointerId);two=pts.size>1?pair():null;if(!pts.size)drag=false};
 v.addEventListener('click',ev=>{if(Date.now()<block&&ev.detail){ev.preventDefault();ev.stopImmediatePropagation()}},true);
 v.oncontextmenu=x=>{const el=x.target.closest('[data-node]');if(el){x.preventDefault();fold(el.dataset.node)}}
}
function rebuildView(anchor){
 const v=$('viewport'),pos=()=>[...$('viewport').querySelectorAll('[data-node]')].find(x=>x.dataset.node===anchor)?.getBoundingClientRect();
 const before=anchor&&pos(),l=v.scrollLeft,t=v.scrollTop;
 tree();let fresh=$('viewport');fresh.scrollLeft=l;fresh.scrollTop=t;
 const after=anchor&&pos();
 if(before&&after){fresh.scrollLeft+=after.x-before.x;fresh.scrollTop+=after.y-before.y}
}
function fold(h){
 folded.has(h)?folded.delete(h):folded.add(h);rebuildView(h)
}
function foldDialog(){
 let arr=keys.filter(h=>seq(h).includes(branch)&&(N[h].cnt)).sort((a,b)=>seq(a).length-seq(b).length||sorted(a,b));
 sheet('Управление ветвями',`<p>Сверните подветвь, чтобы освободить место на схеме. Фильтры и данные участников сохранятся. Для быстрого сворачивания нажмите «−» или щёлкните правой кнопкой по SNP.</p><div class="line">${btn('bulk','open','Раскрыть всё','primary')}${btn('bulk','close','Свернуть дочерние ветви')}</div><input id="foldQuery" type="search" placeholder="Поиск по SNP" aria-label="Поиск ветви"><div id="foldList"></div>`);
 const x=$('foldQuery');
 function list(){ $('foldList').innerHTML=arr.filter(h=>norm(h).includes(norm(x.value))).map(h=>btn('foldin',h,'<b style="color:'+N[h].dark+'">'+h+'</b> · '+N[h].cnt+' образцов <span class="spacer"></span>'+(folded.has(h)?'＋ Развернуть':'− Свернуть'),'pathrow')).join('') }
 x.oninput=list;list()
}
function horizontalSelector(){
 const choice=(key,name,hint,on,icon)=>'<button type="button" data-rowstyle="'+key+'" class="'+(on?'on':'')+'" aria-pressed="'+on+'" title="'+hint+'">'+svg(icon,18)+name+'</button>';
 return '<div class="seg design horizontalViews" role="group" aria-label="Вид горизонтального древа">'+
  choice('detail','Подробное','Прежний вид с цветными узлами и настраиваемыми столбцами',tableMode,'M3 4H21V20H3ZM3 10H21M9 10V20M15 10V20')+
  choice('compact','Компактное','Календарная шкала и одна строка на образец',!tableMode,'M2 12H5V5H12M5 12V19H12M5 12H12M16 5H22M16 12H22M16 19H22')+'</div>'
}
function toolbarView(){
 let sc=vertical?(classic?'Классический':'Карточки'):'Горизонтально';
 const tools=(!vertical&&tableMode?btn('chartcols','','Столбцы','quiet'):'')+btn('foldmenu','','Ветви'+(folded.size?' · '+folded.size:''),'quiet')+btn('fit','','Вписать','quiet')+
 (vertical?btn('expand','',showAllV?'Сжать уровни':'Все уровни','quiet'):btn('axis','',wideAxis?'Одна шкала':'Ближние ветви','quiet'))+
 btn('clickmode','',filterClick?'Клик · открыть':'Клик · подсветить','quiet')+(highlight?btn('markoff','','Снять выделение','chip'):'');
 return `<div class="treebar">
 <div class="v3line" style="flex-wrap:wrap"><button class="goBack" data-parentnode title="${e(N[branch].p||'Корень древа')}" ${branch===base?'disabled':''}>← Назад</button>
 <div class="seg">${btn('dir','h',svg(icons.tree)+'<span>Горизонтально</span>',!vertical?'on':'')}${btn('dir','v',svg(icons.vertical)+'<span>Вертикально</span>',vertical?'on':'')}</div>
 ${vertical?'<div class="seg design">'+btn('skin','cards','Карточки',!classic?'on':'')+btn('skin','classic','Классический',classic?'on':'')+'</div>':horizontalSelector()}
 <div class="spacer"></div>${btn('capture','',svg('M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0')+'Снимок','shotBtn primary')}</div>
 <div class="v3line"><div class="zoom">${btn('zoom','-','−')}${btn('zoom','0',Math.round(100*zoom)+' %')}${btn('zoom','+','+')}</div>${tools}<span class="gestureNote">${sc} · масштаб двумя пальцами</span></div></div>`.replace('data-dir="h"','data-dir="h" aria-label="Горизонтально"').replace('data-dir="v"','data-dir="v" aria-label="Вертикально"')
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('button,[data-fold]');if(!el)return;let [a,b]=Object.entries(el.dataset)[0]||[];
 if(a==='rowstyle'){ev.stopImmediatePropagation();chooseHorizontal(b,!ev.detail);return}
 if(['reset','home'].includes(a)){folded.clear();return}
 if(['pin','up','node'].includes(a)&&N[b]&&filterClick){folded.delete(b);}
 if(!['skin','fold','foldin','foldmenu','parentnode','zoom','fit','bulk'].includes(a))return;
 ev.stopImmediatePropagation();
 if(a==='skin'){classic=b==='classic';tree()}
 if(a==='fit'&&currentScene){const v=$('viewport');scaleDiagram(Math.min((v.clientWidth-4)/currentScene.W,(v.clientHeight-5-(v.querySelector('.chronoKey')?.offsetHeight||0))/(currentScene.H+currentScene.H0)));v.scrollLeft=v.scrollTop=0}
 if(a==='zoom')scaleDiagram(b==='0'?1:zoom*(b==='+'?1.32:1/1.32));
 if(a==='parentnode'&&N[branch].p){const p=N[branch].p;folded.delete(p);focusBranch(p,'tree')}
 if(a==='foldmenu')foldDialog();
 if(a==='fold')fold(b);
 if(a==='foldin'){let d=$('body').parentElement.scrollTop,t=$('foldQuery').value;fold(b);foldDialog();$('foldQuery').value=t;$('foldQuery').oninput();$('body').parentElement.scrollTop=d}
 if(a==='bulk'){folded.clear();if(b==='close')N[branch].ch.forEach(h=>folded.add(h));closeSheet();tree()}
},true);
