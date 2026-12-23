/* Horizontal chart columns use the same positions on screen and in all exports. */
const diagramLabels={name:'Страна или регион',place:'Места происхождения',snp:'Субклад',age:'Возраст ветви'};
const diagramPref='ddna4:'+D.profileKey+':tree-columns';
function chartPrefs(){
 try{return JSON.parse(localStorage.getItem(diagramPref))||D.prefs['tree-columns']||{}}catch{return D.prefs['tree-columns']||{}}
}
let diagramOrder=RowEditor.normalized(chartPrefs().order,diagramLabels);
let columnSizes=chartPrefs().sizes||{};
const startingWidths={name:200,place:234,snp:164,age:89};
const minWidth={name:128,place:145,snp:152,age:85};
const widthFor=(k,preferences)=>Math.max(minWidth[k],Math.min(520,parseInt(preferences[k])||startingWidths[k]));
function columnGrid(width){
 const n=diagramOrder.reduce((s,k)=>s+widthFor(k,columnSizes),0);
 const timeline=Math.max(386,Math.round(width*.395)),W=Math.max(width-2,timeline+44+n);
 const add=Math.max(0,(W-timeline-44-n)/2);
 let x=timeline+44;
 const cells={};
 for(const k of diagramOrder){
  const w=widthFor(k,columnSizes)+(['name','place'].includes(k)?add:0);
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
 },closeSheet,{hint:'Числа задают минимальную ширину в пикселях. Изменения видны и на снимках.'});
 addWidths(columnSizes);box.querySelector('.ordReset').addEventListener('click',()=>addWidths({}))
}
document.addEventListener('click',evt=>{
 if(evt.target.closest('[data-chartcols]')){evt.stopImmediatePropagation();columnsDialog()}
},true);

