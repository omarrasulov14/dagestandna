/* No capture permissions or third-party requests. Renders only the active diagram. */
function snapPlan(visible=false){
 const v=$('viewport'),s=currentScene,k=zoom;
 let w=Math.max(1,Math.min(s.W,visible?Math.ceil(v.clientWidth/k):s.W)),h=Math.max(1,Math.min(s.H,visible?Math.ceil(v.clientHeight/k-s.H0):s.H));
 let x=visible?v.scrollLeft/k:0,y=visible?v.scrollTop/k:0,W=Math.max(w,510),H=h+s.H0+68;
 const scale=Math.min(visible?Math.max(1.5,k*1.5):1.6,15990/W,15990/H,Math.sqrt(15000000/W/H));
 return {x,y,W,H,w,h,scale,px:Math.floor(W*scale),py:Math.floor(H*scale)}
}
function openShot(){
 if(!currentScene)return toast('Выберите хотя бы один результат');
 let s=snapPlan(),v=snapPlan(true);
 sheet('Снимок древа',`<p>${D.cfg.title} · ${branch} · ${active.length} из ${R.length} · ${vertical?'вертикально':'горизонтально'}</p><p class="muted">Сохраняются выбранная ветвь, фильтры, подписи и флаги без панелей управления. Для печати выберите PDF. Подписи и линии остаются векторными. Свёрнутые ветви сохраняются как на экране.</p>
 ${btn('snapshot','pdf','Всё древо по фильтру · PDF <small>Векторный плакат</small>','pathrow pdfAction')}
 ${btn('snapshot','fragment','Видимая часть · PDF <small>Векторный фрагмент</small>','pathrow')}
 ${btn('snapshot','visible','Видимая часть · PNG <small>'+v.px+' × '+v.py+'</small>','pathrow')}
 ${btn('snapshot','all','Всё древо по фильтру · PNG <small>'+s.px+' × '+s.py+'</small>','pathrow')}
 ${btn('snapshot','vector','Всё древо по фильтру · SVG <small>Векторный файл</small>','pathrow')}
 <p id="snapState" role="status" class="muted">Изображение создаётся на этом устройстве. Включены только сведения публичного атласа.</p>`)
}
function exportXML(visible,vector){
 let s=currentScene,p=snapPlan(visible),z=vt;
 let title=D.cfg.title+'  /  '+branch+'   ·   '+active.length+' из '+R.length;
 let subtitle=(vertical?'Вертикальное древо':'Горизонтальное древо')+'    ·    FTDNA Discover 18.12.2026    /    ftdnastat, CC BY 4.0';
 let body=s.body;
 if(highlight){
  body=body.replace(/<path class="wire" data-ink="([^"]+)"([^>]+?)stroke-width="[^"]+"/g,(all,h,pr)=>seq(h).includes(highlight)||seq(highlight).includes(h)?`<path data-ink="${h}"${pr}stroke-width="4"`:all)
 }
 let content=z.rect(0,0,p.W,p.H,'white')+s.defs+z.text(14,26,title,18,z.ink,1,'start',p.W-30)+z.text(14,48,subtitle,12,z.muted,0,'start',p.W-30);
 if(s.H0)content+=`<svg x="0" y="68" width="${p.w}" height="${s.H0}" viewBox="${p.x} 0 ${p.w} ${s.H0}">${s.axis}</svg>`;
 content+=`<svg x="0" y="${68+s.H0}" width="${p.w}" height="${p.h}" viewBox="${p.x} ${p.y} ${p.w} ${p.h}">${body}</svg>`;
 let xml=makeSVG(p.W,p.H,content,vector?1:p.scale);
 return {xml,p}
}
function saveShot(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),40000)
}
async function captureTree(kind){
 if(kind==='pdf'||kind==='fragment')return pdfShot(kind);
 let status=$('snapState');status.textContent='Готовлю снимок…';
 try{
  let {p,xml}=exportXML(kind==='visible',kind==='vector');
  let file=`${D.cfg.id}_${branch}_${vertical?(classic?'classic':'vertical'):'horizontal'}_${kind}`;
  let blob=new Blob([xml],{type:'image/svg+xml;charset=utf-8'});
  if(kind==='vector')saveShot(blob,file+'.svg');
  else{
   let url=URL.createObjectURL(blob),im=new Image();
   try{
    await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=url});
    let c=document.createElement('canvas');c.width=p.px;c.height=p.py;
    let ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);
    let png=await new Promise(ok=>c.toBlob(ok,'image/png'));c.width=c.height=1;
    if(!png)throw Error('PNG');
    saveShot(png,file+'.png')
   }finally{URL.revokeObjectURL(url)}
  }
  status.textContent='Снимок подготовлен. Файл передан браузеру для сохранения.'
 }catch(err){status.textContent='Браузер не смог сохранить изображение. Выберите меньшую ветвь или скачайте SVG.'}
}
document.addEventListener('click',x=>{
 let a=x.target.closest('button[data-capture],button[data-snapshot],button[data-palette]');if(!a)return;x.stopImmediatePropagation();
 if(a.dataset.capture!==undefined)openShot();else if(a.dataset.snapshot)captureTree(a.dataset.snapshot);else showColors()
},true)

