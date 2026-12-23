/* Direct vector writer for the restricted SVG vocabulary in layout.js/tree.js.
   All distances are page coordinates, no bitmap copy of the diagram. */
function diagramPDF(visible=false){
 const p=snapPlan(visible),scene=currentScene;
 const factor=Math.min(1,14200/Math.max(p.W,p.H)),w=p.W*factor,h=p.H*factor;
 const doc=new jspdf.jsPDF({orientation:w>=h?'l':'p',unit:'pt',format:[w,h],compress:true,putOnlyUsedFonts:true,floatPrecision:5});
 for(const b of [false,true]){
  const face=b?'bold':'normal',f='DejaVuSans-'+face+'.ttf';
  doc.addFileToVFS(f,DNAFonts[face]);doc.addFont(f,'DNA',face)
 }
 doc.setProperties({title:D.cfg.title+' / '+branch,subject:'Y-DNA',creator:'Dagestan DNA'});
 const dec=s=>s.replace(/&(lt|gt|amp|quot|#39);/g,(_,m)=>({lt:'<',gt:'>',amp:'&',quot:'"','#39':"'"})[m]);
 function drawText(s,x,y,size,c,bold,anchor,max){
  if(!s)return;doc.setTextColor(c);doc.setFont('DNA',bold?'bold':'normal');doc.setFontSize(size*factor);
  let length=doc.getTextWidth(s)/factor;
  if(max&&length>max)doc.setFontSize(size*factor*max/length);
  doc.text(s,x*factor,y*factor,{align:anchor==='middle'?'center':anchor==='end'?'right':'left'})
 }
 function paint(raw,x0,y0,rw,rh){
  if(!rh)return;
  doc.saveGraphicsState();doc.rect(0,y0*factor,rw*factor,rh*factor,null);doc.clip();doc.discardPath();
  const rx=/<(rect|text|path|circle|use)\b([^>]*?)\/?>(?:([^<]*)<\/text>)?/g;
  for(let m of raw.matchAll(rx)){
   let a=Object.fromEntries([...m[2].matchAll(/([\w:-]+)="([^"]*)"/g)].map(t=>[t[1],t[2]])),type=m[1],c=a.fill,st=a.stroke;
   if(c==='transparent'||c==='none')c=null;
   if(st==='none'||st==='transparent')st=null;
   let x=+a.x-x0,y=+a.y+y0-(raw===scene.body?p.y:0),ww=+a.width,hh=+a.height;
   if(type==='text'){
    if(y<y0-5||y>y0+rh+24||x<-800||x>rw+800)continue;
    let s=dec(m[3]||''),size=+a['font-size'],bold=a['font-weight']==='700';
    let ctx=vt.ctx??=document.createElement('canvas').getContext('2d');ctx.font=(bold?'bold ':'')+size+'px Arial';
    drawText(s,x,y,size,c||vt.ink,bold,a['text-anchor'],ctx.measureText(s).width*1.028+0.5);continue
   }
   if(type==='use'){
    let key=a.href.slice(6);
    if(D.flags[key]&&x>=-26&&x<=rw&&y>=y0-26&&y<=y0+rh)doc.addImage(D.flags[key],'PNG',x*factor,y*factor,26*factor,26*factor,'flag-'+key,'FAST');
    continue
   }
   if(!c&&!st)continue;
   if(c)doc.setFillColor(c);
   if(st){doc.setDrawColor(st);doc.setLineWidth((+(a['stroke-width']||1))*factor);doc.setLineDashPattern(a['stroke-dasharray']?[4*factor,4*factor]:[],0)}
   let style=c&&st?'FD':c?'F':'S';
   if(type==='rect'){
    if(y+hh<y0||y>y0+rh||x+ww<0||x>rw)continue;
    const r=Math.min(+a.rx||0,ww/2,hh/2)*factor;
    if(r)doc.roundedRect(x*factor,y*factor,ww*factor,hh*factor,r,r,style);
    else doc.rect(x*factor,y*factor,ww*factor,hh*factor,style)
   }
   if(type==='circle')doc.circle((+a.cx-x0)*factor,(+a.cy+y0-(raw===scene.body?p.y:0))*factor,+a.r*factor,style);
   if(type==='path'){
    let segments=a.d.match(/[MLHV]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi),i=0,px=0,py=0;
    while(i<segments.length){let op=segments[i++];if(op!=='V')px=+segments[i++];if(op!=='H')py=+segments[i++];
     doc[op==='M'?'moveTo':'lineTo']((px-x0)*factor,(py+y0-(raw===scene.body?p.y:0))*factor)}
    doc.stroke()
   }
  }
  doc.restoreGraphicsState()
 }
 drawText(D.cfg.title+'    /    '+branch+'    ·    '+active.length+' из '+R.length,14,26,18,vt.ink,true,'start',p.W-28);
 drawText((vertical?(classic?'Классический вид':'Вертикальное древо'):'Горизонтальное древо')+'   ·   FTDNA / ftdnastat · CC BY 4.0'+(folded.size?'   ·   Свёрнуто ветвей: '+folded.size:''),14,48,12,vt.muted,false,'start',p.W-28);
 if(scene.H0)paint(scene.axis,p.x,68,p.w,scene.H0);
 paint(scene.body,p.x,68+scene.H0,p.w,p.h);
 return doc.output('arraybuffer')
}
async function pdfShot(kind){
 const box=$('snapState');box.textContent='Создаю векторный PDF…';
 await new Promise(f=>requestAnimationFrame(f));
 try{
  const bytes=diagramPDF(kind==='fragment');
  saveShot(new Blob([bytes],{type:'application/pdf'}),D.cfg.id+'_'+branch+'_'+(vertical?(classic?'classic':'vertical'):'horizontal')+'_'+kind+'.pdf');
  box.textContent='PDF готов. Файл передан браузеру для сохранения.'
 }catch(err){console.error(err);box.textContent='Не удалось создать PDF. Попробуйте выбрать меньшую ветвь.'}
}
