/* Horizontal chart columns use the same positions on screen and in all exports. */
const diagramLabels={family:'Фамилия',clan:'Тухум',name:'Село',place:'Общество',snp:'Субклад',age:'Возраст ветви',eth:'Этноним'};
const diagramPref='ddna4:'+D.profileKey+':village-columns-family';
function chartPrefs(){
 try{return JSON.parse(localStorage.getItem(diagramPref))||{}}catch{return {}}
}
let diagramOrder=RowEditor.normalized(Array.isArray(chartPrefs().order)?chartPrefs().order:[],diagramLabels);
let columnSizes=chartPrefs().sizes||{};
const startingWidths={eth:153,family:156,clan:164,name:152,place:190,snp:158,age:76};
const minWidth={eth:79,family:93,clan:80,name:96,place:94,snp:156,age:64};
const widthFor=(k,preferences)=>Math.max(minWidth[k],Math.min(520,parseInt(preferences[k])||startingWidths[k]));
function columnGrid(width){
 const n=diagramOrder.reduce((s,k)=>s+widthFor(k,columnSizes),0);
 const timeline=Math.max(330,Math.min(670,Math.floor(width*.32),Math.floor(width-48-Object.values(startingWidths).reduce((a,b)=>a+b,0)))),W=timeline+44+n;
 let x=timeline+44;
 const cells={};
 for(const k of diagramOrder){
  const w=widthFor(k,columnSizes);
  cells[k]={x:x+2,w:w-10};x+=w;
 }
 return {cells,W,cut:timeline}
}
function columnsDialog(){
 const view=$('viewport'),x=view?.scrollLeft,y=view?.scrollTop;
 sheet('Столбцы древа','<div id="chartOrder"></div>');
 const box=$('chartOrder');
 const addWidths=(prefs)=>{
  for(const el of box.querySelectorAll('.ordItem')){
   const k=el.dataset.key,b=document.createElement('input');
   b.type='number';b.min=minWidth[k];b.max=520;b.value=widthFor(k,prefs);
   b.setAttribute('aria-label','Ширина · '+diagramLabels[k]);b.className='colWidth';
   el.querySelector('.ordLabel').after(b)
  }
 };
 RowEditor.mount(box,diagramLabels,diagramOrder,[],async keys=>{
  const sizes={};
  for(const el of box.querySelectorAll('.ordItem')){
   const k=el.dataset.key,v=el.querySelector('input');
   if(!v.value||!v.checkValidity())throw Error(diagramLabels[k]+' · от '+v.min+' до 520 пикселей');
   sizes[k]=Number(v.value)
  }
  diagramOrder=keys;columnSizes=sizes;
  try{localStorage.setItem(diagramPref,JSON.stringify({order:keys,sizes}))}catch{toast('Настройка действует до закрытия страницы')}
  closeSheet();tree();if($('viewport')){$('viewport').scrollLeft=x||0;$('viewport').scrollTop=y||0}
 },closeSheet,{hint:'Ширина указана в пикселях. На древе можно тянуть границы заголовков. Двойной щелчок вернёт исходную ширину.'});
 addWidths(columnSizes);box.querySelector('.ordReset').addEventListener('click',()=>addWidths({}))
}
document.addEventListener('click',evt=>{
 if(evt.target.closest('[data-chartcols]')){evt.stopImmediatePropagation();columnsDialog()}
},true);


/* Handles live only in the sticky on-screen header, not the exported SVG. */
function resizeHeaders(svgRoot,scene){
 if(!svgRoot)return;
 const grid=columnGrid($('viewport').clientWidth);
 const svgNS='http://www.w3.org/2000/svg';
 for(const key of diagramOrder){
  const cell=grid.cells[key],x=cell.x+cell.w+4;
  const g=document.createElementNS(svgNS,'g');
  const current=()=>widthFor(key,columnSizes);
  g.setAttribute('class','resizeColumn');g.setAttribute('tabindex','0');g.setAttribute('role','separator');
  g.setAttribute('aria-orientation','vertical');g.setAttribute('aria-label','Ширина · '+diagramLabels[key]);
  g.setAttribute('aria-valuemin',minWidth[key]);g.setAttribute('aria-valuemax','520');g.setAttribute('aria-valuenow',current());
  g.setAttribute('data-resize',key);
  g.innerHTML=`<title>${e(diagramLabels[key])} · тяните за границу. Двойной щелчок сбрасывает ширину.</title><rect x="${x-8}" y="0" width="16" height="48" fill="transparent"/><path d="M${x-1.6} 12V36 M${x+1.6} 12V36" fill="none" stroke-width="1.5" stroke-linecap="round"/>`;
  function apply(next,keyboard){
   columnSizes[key]=widthFor(key,{[key]:next});
   try{localStorage.setItem(diagramPref,JSON.stringify({order:diagramOrder,sizes:columnSizes}))}catch{}
   rebuildView();
   if(keyboard)document.querySelector('[data-resize="'+key+'"]')?.focus({preventScroll:true})
  }
  g.onkeydown=ev=>{
   if(!['ArrowLeft','ArrowRight','Home','End','Enter'].includes(ev.key))return;
   ev.preventDefault();ev.stopPropagation();
   apply(ev.key==='Home'?minWidth[key]:ev.key==='End'?520:ev.key==='Enter'?startingWidths[key]:current()+(ev.key==='ArrowRight'?1:-1)*(ev.shiftKey?20:5),true)
  };
  g.ondblclick=ev=>{ev.preventDefault();ev.stopPropagation();apply(startingWidths[key])};
  g.onpointerdown=ev=>{
   if(ev.button>0)return;
   ev.stopPropagation();ev.preventDefault();g.setPointerCapture(ev.pointerId);
   const from=ev.clientX,begin=current(),badge=document.createElement('span');
   let next=begin;
   badge.className='colMeter';document.body.appendChild(badge);
   function move(event){
    event.stopPropagation();
    next=Math.min(520,Math.max(minWidth[key],Math.round(begin+(event.clientX-from)/zoom)));
    g.setAttribute('transform','translate('+(next-begin)+' 0)');
    badge.textContent=diagramLabels[key]+' · '+next+' px';
    badge.style.left=Math.min(innerWidth-175,Math.max(3,from+12+(next-begin)*zoom))+'px';badge.style.top=Math.max(6,ev.clientY-54)+'px'
   }
   function end(event){
    event.stopPropagation();badge.remove();g.removeAttribute('transform');g.onpointermove=g.onpointerup=g.onpointercancel=g.onlostpointercapture=null;
    if(event.type==='pointerup'&&next!==begin)apply(next)
   }
   g.onpointermove=move;g.onpointerup=g.onpointercancel=g.onlostpointercapture=end;move(ev)
  };
  svgRoot.appendChild(g)
 }
}

