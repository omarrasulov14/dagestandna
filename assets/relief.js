/* Orthographic surface projection in metres. Bake the ground texture at
   the same resolution as the visible view. Project DEM strips back to front.
   A nearer slope occludes the far slope. No WebGL required. */
const Relief3D=(()=>{
 let tilt=44,boost=1.6,on=true,projected=null,cache=null;
 const T=AtlasTerrain;
 function active(){return flat&&on&&['physical','topo','road','slope'].includes(Atlas.style())&&Atlas.level()>=6}
 function project(x,y){
  if(!projected||!active())return y;
  const {w,h,step,n,grid,hh}=projected;
  const a=clamp(x/step,0,n-1.00001),b=clamp((y+(hh-h)/2)/step,0,grid.length/n-1.00001);
  const i=Math.floor(b)*n+Math.floor(a),u=a%1,v=b%1;
  if(y<-(hh-h)/2||y>h+(hh-h)/2)return y;
  return (grid[i]*(1-u)+grid[i+1]*u)*(1-v)+(grid[i+n]*(1-u)+grid[i+n+1]*u)*v
 }
 function drawSurface(t,view){
  if(!active()||!T.sample(lat,lon)){projected=null;return Atlas.background(t,view)}
  const {w,h,scale,drag}=view,angle=tilt*RAD,co=Math.cos(angle),sn=Math.sin(angle);
  const mid=T.sample(lat,lon).elevation,mp=T.world*Math.cos(lat*RAD)/scale;
  const hh=Math.ceil(h*1.55/co/2)*2,step=drag?15:7,n=Math.ceil(w/step)+1,m=Math.ceil(hh/step)+1;
  const ratio=Math.min(drag?.62:1.28,Math.sqrt(5100000/(w*hh)),window.devicePixelRatio||1);
  const W=Math.max(1,Math.round(w*ratio)),H=Math.max(1,Math.round(h*ratio)),SH=Math.max(1,Math.round(hh*ratio));
  const key=[w,h,scale,drag,tilt,boost,lat,lon,Atlas.style(),labels,Atlas.visible(),mapPins.length,branch,query].join(':');
  if(cache?.key===key){projected=cache.proj;t.drawImage(cache.canvas,0,0,w,h);Atlas.update(w);return cache.names}
  const grid=new Float32Array(n*m),row=new Float32Array(n*m);
  // Limit displacement near the viewport boundary and maintain a usable horizon.
  const amp=sn*boost/mp,lim=h*.24;
  for(let j=0;j<m;j++){
   const v=T.inv(T.merc(lat)+(j*step-hh/2)/scale);
   for(let i=0;i<n;i++){
    const u=lon+(i*step-w/2)*360/scale,alt=T.sample(v,u,Math.min(12,Math.ceil(Atlas.level())+1))?.elevation??mid;
    grid[j*n+i]=h/2+(j*step-hh/2)*co-lim*Math.tanh((alt-mid)*amp/lim)
   }
  }
  projected={grid,n,step,w,h,hh};
  const source=document.createElement('canvas'),out=document.createElement('canvas');
  source.width=W;source.height=SH;out.width=W;out.height=H;
  const s=source.getContext('2d',{willReadFrequently:true}),dest=out.getContext('2d');
  s.scale(W/w,SH/hh);s.fillStyle='#336966';s.fillRect(0,0,w,hh);
  const names=Atlas.background(s,{w,h:hh,scale,drag});
  const texture=new Uint32Array(s.getImageData(0,0,W,SH).data.buffer),im=dest.createImageData(W,H),pix=new Uint32Array(im.data.buffer);
  for(let x=0;x<W;x++){
   const i=(x+.5)*w/W/step,col=Math.floor(i),f=i-col;
   let y0=-1;
   for(let j=0;j<m;j++){
    const k=j*n+col,y1=(grid[k]*(1-f)+grid[k+1]*f)*H/h;
    if(j&&y1>y0&&y1>0&&y0<H){
     const top=Math.max(0,Math.ceil(y0-.5)),bottom=Math.min(H,Math.ceil(y1-.5));
     const stride=step*SH/hh/(y1-y0);
     let sy=(j-1)*step*SH/hh+(top+.5-y0)*stride;
     for(let yy=top;yy<bottom;yy++,sy+=stride)pix[yy*W+x]=texture[Math.min(SH-1,Math.max(0,sy|0))*W+x]
    }
    y0=y1
   }
  }
  dest.putImageData(im,0,0);t.drawImage(out,0,0,w,h);
  const places=names.map(([x,y,a,b])=>[x,project(x,y-(hh-h)/2),a,b]);
  cache={key,proj:projected,canvas:out,names:places};
  return places
 }
 function paint(t,view){
  try{return drawSurface(t,view)}
  catch(err){
   if(!active())throw err;
   on=false;projected=cache=null;
   const b=document.querySelector('[data-land="tilt"]');if(b){b.textContent='3D-рельеф';b.setAttribute('aria-pressed','false')}
   toast('Недостаточно ресурсов для рельефа. Включена плоская карта.');
   return Atlas.background(t,view)
  }
 }
 const tools=()=>'<div class="terrainDock">'+
 '<button data-land="tilt" aria-pressed="'+(flat&&on)+'">'+(flat&&on?'3D-рельеф ✓':'3D-рельеф')+'</button>'+
 '<button data-land="soc" aria-pressed="'+Community.enabled()+'">'+(Community.enabled()?'Цвета обществ ✓':'Цвета обществ')+'</button>'+
 (flat&&on?'<button data-land="settings" title="Наклон и высота гор" aria-label="Наклон и высота гор">⛰</button>':'')+
 '<section id="pitchBox" hidden><label>Наклон <b id="pitchAngle">'+tilt+'°</b><input type="range" min="10" max="60" value="'+tilt+'" data-surface="angle"></label><label>Рельеф <b id="pitchFactor">×'+boost+'</b><input type="range" min="0.5" max="3" step="0.1" value="'+boost+'" data-surface="boost"></label><small>Высота по модели. Масштабная линейка действует по горизонтали.</small></section></div>';
 document.addEventListener('input',ev=>{
  const k=ev.target.dataset.surface;if(!k)return;
  if(k==='angle'){tilt=+ev.target.value;$('pitchAngle').textContent=tilt+'°'}
  if(k==='boost'){boost=+ev.target.value;$('pitchFactor').textContent='×'+boost}
  drawMap()
 });
 document.addEventListener('click',ev=>{
  const opt=ev.target.closest('[data-land]');if(!opt)return;
  ev.stopImmediatePropagation();Atlas.hide();
  if(opt.dataset.land==='settings'){$('pitchBox').hidden=!$('pitchBox').hidden;return}
  if(opt.dataset.land==='soc'){Community.toggle();mapPage();return}
  if(!flat||['osm','contours'].includes(Atlas.style())){on=true;Atlas.show('physical')}
  else{on=!on;mapPage()}
 },true);
 return {paint,project,tools,active,clear(){cache=null;projected=null}}
})();
