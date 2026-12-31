/* Camera, control deck, layer choices. All internal zoom levels use
   256-pixel Web Mercator tiles. The globe retains its own angular camera. */
const Atlas=(()=>{
 const T=AtlasTerrain,min=2,max=22;
 let layer='physical',previous='physical',level=8.5,full=false,showDNA=true,fit=null;
 const options={
  physical:['Физическая','Высоты, горы и реки'],
  topo:['Топографическая','Горизонтали, вершины и дороги'],
  slope:['Крутизна склонов','Угол наклона в градусах'],
  road:['Улицы и дома','План сёл по данным OpenStreetMap'],
  globe:['Глобус 3D','Вращение и дуги между сёлами'],
  contours:['Контуры стран','Обзорная карта мира']
 };
 if(typeof location!=='undefined'&&/^https?:$/.test(location.protocol))options.osm=['План OSM · онлайн','Запрашивает карту видимой области'];
 if(D.admin)options.nasa=['Снимок NASA · онлайн','Спутниковая мозаика на глобусе'];
 const symbol=(kind,w=18)=>svg(({
  stack:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  expand:'M9 4H4v5 M15 4h5v5 M20 15v5h-5 M4 15v5h5',
  reduce:'M4 9h5V4 M15 4v5h5 M4 15h5v5 M15 20v-5h5',
  town:'M3 11l9-8 9 8 M5 10v11h14V10 M10 21v-7h4v7',target:'M5 12a7 7 0 1 1 14 0 7 7 0 1 1-14 0 M2 12h4 M18 12h4 M12 2v4 M12 18v4 M11 12h2',
  labels:'M4 19L10 5l6 14 M6 14h8 M16 9h5 M18 9v10',
  more:'M6 9l6 6 6-6',plus:'M5 12h14 M12 5v14',minus:'M5 12h14',
  info:'M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0 M12 11v6 M12 7v.3'
 })[kind],w);
 const button=(act,label,content,cl='')=>'<button type="button" class="'+cl+'" data-atlas="'+act+'" aria-label="'+label+'" title="'+label+'">'+content+'</button>';
 function ui(){
  let current=flat?layer:photoMode?'nasa':'globe';
  const choices=Object.entries(options).map(([id,[label,sub]])=>'<button data-basemap="'+id+'" aria-pressed="'+(current===id)+'"><i class="swatch sw-'+id+'"></i><span>'+label+'<small>'+sub+'</small></span><b>'+(current===id?'✓':'')+'</b></button>').join('');
  return '<div class="atlasHUD'+(full?' is-wide':'')+'">'+
   '<div class="atlasMenu"><button class="layerTrigger" type="button" data-atlas="open" aria-expanded="false" aria-controls="layerList" title="Слои карты">'+symbol('stack')+'<span>'+options[current][0]+'</span>'+symbol('more',14)+'</button>'+
   '<div id="layerList" hidden><div class="layerTitle">Слои карты</div>'+choices+'<div class="atlasToggles">'+
   button('dna','Образцы и связи',(showDNA?'✓ ':'')+'Образцы и связи')+button('info','Об источниках','Источники')+'</div></div></div>'+
   '<div class="atlasActions">'+button('labels','Названия на карте',symbol('labels'),labels?'pressed':'')+button('full',full?'Свернуть карту':'На весь экран',symbol(full?'reduce':'expand'))+'</div>'+
   '<div class="atlasZoom">'+button('in','Приблизить',symbol('plus',21))+(flat?button('max','Максимальное приближение','<span id="levelValue"></span>','zoomMark'):'')+button('out','Отдалить',symbol('minus',21))+(flat?button('village','Масштаб села',symbol('town',19)):'')+button('fit','Все точки выборки',symbol('target',21),'fitButton')+'</div>'+
   (flat?'<div class="atlasCenter" aria-hidden="true"></div>':'')+
   '<div id="atlasStatus" role="status" hidden></div>'+
   '<div class="atlasBottom">'+(flat?'<div class="altitudeBox"><div id="altitude"></div><div class="barScale"><span id="distLabel"></span><i id="metres"></i></div></div>':'')+
   '<div class="geomInfo"><span id="coords"></span><button data-atlas="info" id="precisionInfo"></button></div></div>'+
   '<div class="atlasCredit">'+credits(current)+'</div></div>'
 }
 function credits(id){
  const ne=link('https://www.naturalearthdata.com/','Natural Earth'),osm=link('https://www.openstreetmap.org/copyright','© OpenStreetMap');
  if(id==='nasa')return link('https://science.nasa.gov/earth/earth-observatory/','NASA Blue Marble');
  if(id==='globe'||id==='contours')return ne;
  if(id==='osm')return osm+' contributors · '+link('https://www.openstreetmap.org/fixthemap','Исправить карту');
  return link('https://registry.opendata.aws/terrain-tiles/','Mapzen')+' · '+link('https://openfreemap.org/','OpenFreeMap')+' '+link('https://openmaptiles.org/','© OpenMapTiles')+' '+osm+' · <button data-atlas="info">Источники</button>'
 }
 const isTerrain=()=>flat&&!['contours','osm'].includes(layer);
 function about(){
  sheet('Рельеф и масштаб карты','<p>Для детального просмотра выберите село. Кнопка с числом между «+» и «−» сразу увеличит центр до уровня 22. Кнопка с домиком возвращает масштаб села, а кнопка с прицелом показывает всю выборку. Двойной щелчок или двойное касание приближает выбранное место.</p>'+
    '<h3>Физическая карта</h3><div class="heightKey"></div><div class="keyNotes"><span>0 м</span><span>1000</span><span>2000</span><span>3000</span><span>4000+</span></div>'+
    '<p>Высота берётся в центре прицела. В горах надпись у треугольника обозначает вершину, а не место жительства. Цвета и тени передают рельеф. Вода и дороги показаны по картографическим данным, местами неполным.</p>'+
    '<h3>Горизонтали и склоны</h3><div class="slopeKey"></div><div class="keyNotes"><span>0°</span><span>8°</span><span>15°</span><span>25°</span><span>35°</span><span>50°+</span></div>'+
    '<p>На топографическом слое линии соединяют точки равной высоты. С приближением сечение меняется от 500 до 10 м. Уклон вычислен по соседним высотам и приблизителен. Шаг сетки показывает расстояние между отсчётами. Точность исходной съёмки может быть ниже. Увеличение выше исходной детализации меняет размер объектов на экране. Для навигации и межевания карта не предназначена.</p>'+
    '<p>Объёмная тень, цвета, линии высот и уклоны рассчитаны для Dagestan DNA по '+link('https://registry.opendata.aws/terrain-tiles/','Mapzen Terrain Tiles')+'. SRTM and GMTED2010 data courtesy of the U.S. Geological Survey. ETOPO1 · NOAA. '+link('https://github.com/tilezen/joerd/blob/master/docs/attribution.md','Список поставщиков')+'.</p>'+
    '<p>'+link('https://openfreemap.org','OpenFreeMap')+' · '+link('https://openmaptiles.org','© OpenMapTiles')+' · Данные '+link('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors')+' под '+link('https://opendatacommons.org/licenses/odbl/1-0/','ODbL')+'. Обзорные контуры Natural Earth. Покрытие встроенных слоёв ограничено районом проекта. Точки проекта обозначают сёла, не дома участников.</p>'+
    '<p>Только при выборе онлайн-слоя загружаются изображения с внешнего сервера. Адрес фрагмента указывает на просматриваемую область. Анкеты не отправляются.</p>')
 }
 function point(p,k,z=14.25){
  fit=null;lat=p.lat;lon=p.lon;level=z;mapFocus=k||''
 }
 function frame(rows,force=false){
  if(!flat)return false;
  const keys=Community.bounds([...new Set(rows.flatMap(r=>r.p))]),points=keys.map(place).filter(Boolean);
  const target=keys.find(k=>place(k)?.code===GeoPicker.selectedVillage());
  mapFocus='';
  if(!force&&target){point(place(target),target);return true}
  if(!points.length){point({lat:42.4,lon:46.68},'',8);return true}
  if(points.length===1){point(points[0],keys[0]);return true}
  const xs=points.map(p=>p.lon/360+.5),ys=points.map(p=>T.merc(p.lat));
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  lat=T.inv((y0+y1)/2);lon=180*(x0+x1-1);
  fit=[x1-x0,y1-y0];return true
 }
 function scale(w,h){
  if(fit&&flat){
   level=clamp(Math.log2(Math.min(Math.max(80,w-128)/Math.max(1e-10,fit[0]),Math.max(95,h-162)/Math.max(1e-10,fit[1]))/256),min,14.25);fit=null
  }
  return 256*2**level
 }
 function change(z,x=0,y=0,dx=0,dy=0){
  if(!flat){
   const b=$('earth'),span=.46*Math.min(b.clientWidth,b.clientHeight);
   const ratio=1/(span*mapZoom*RAD);
   lon=wrap(lon-dx*ratio/Math.max(.15,Math.cos(lat*RAD)));lat=clamp(lat+dy*ratio,-85,85);
   mapZoom=clamp(mapZoom*2**z,.72,320);return
  }
  fit=null;
  const old=256*2**level;level=clamp(level+z,min,max);
  const next=256*2**level;
  lon=wrap(lon+360*((x-dx)/old-x/next));
  lat=T.inv(clamp(T.merc(lat)+(y-dy)/old-y/next,0,1))
 }
 function label(w){
  const data=isTerrain()?T.sample(lat,lon):null;
  const mpp=T.world*Math.cos(lat*RAD)/(256*2**level),goal=mpp*(w<540?65:98),f=10**Math.floor(Math.log10(goal)),m=(goal>=5*f?5:goal>=2*f?2:1)*f;
  $('coords').textContent=lat.toFixed(5)+'°   '+lon.toFixed(5)+'°';
  if(!flat){$('precisionInfo').textContent='Глобус · источники';return}
  $('levelValue').textContent=String(+level.toFixed(1)).replace('.',',');
  $('distLabel').textContent=(m>=1000?m/1000+' км':Number(m.toPrecision(3))+' м').replace('.',',');
  $('metres').style.width=m/mpp+'px';
  $('altitude').textContent=data?'≈ '+number(data.elevation)+' м':'Масштаб';
  const grid=data&&level>=6?'Сетка ≈ '+data.step+' м':'';
  const msg=layer==='slope'&&data?'Уклон ≈ '+data.slope+'°':layer==='topo'&&level>=10.3&&data?'Линии '+T.contourStep(level)+' м':grid;
  $('precisionInfo').textContent=!isTerrain()?(layer==='osm'?'Улицы':'Контуры'):!data||level<6?'Вне рельефа':msg+(level>(layer==='road'?14.5:data.z+.75)?' · цифровой зум':'');
  if(isTerrain()&&(!data||level<6))warn('Вне покрытия рельефа · вернитесь к точкам');
  if(layer==='osm'&&level>19)$('precisionInfo').textContent='Цифровой зум'
 }
 function warn(s){
  const el=$('atlasStatus');if(!el)return;
  if(el.textContent!==s)el.textContent=s;
  el.hidden=!s
 }
 function street(ctx,{w,h,scale,z,drag}){
  const l=clamp(Math.round(z),2,19),n=2**l,px=scale/n,X=w/2-scale*(lon/360+.5),Y=h/2-scale*T.merc(lat);
  let failed=0,pending=0;
  for(let i=Math.floor(-X/px);i<Math.ceil((w-X)/px);i++)for(let j=Math.max(0,Math.floor(-Y/px));j<Math.min(n,Math.ceil((h-Y)/px));j++){
   const ix=(i%n+n)%n,id=[l,ix,j].join('/');
   let tile=tileCache.get(id);
   if(!tile&&!drag){
    tile=new Image();tileCache.set(id,tile);
    tile.referrerPolicy='origin';
    tile.onload=()=>{if(tab==='map'&&layer==='osm')drawMap()};
    tile.onerror=()=>{tile.failed=true;if(tab==='map'&&layer==='osm')drawMap()};
    tile.src='https://tile.openstreetmap.org/'+id+'.png'
   }
   if(tile?.failed){failed++;continue}
   if(!tile?.naturalWidth){pending++;continue}
   ctx.drawImage(tile,X+i*px,Y+j*px,px+.45,px+.45)
  }
  while(tileCache.size>180)tileCache.delete(tileCache.keys().next().value);
  warn(failed?'План OSM недоступен · выберите «Улицы и дома»':pending?'Загружаем план OSM…':'')
 }
 function background(ctx,view){
  view.z=level;warn('');label(view.w);
  if(isTerrain())return T.paint(ctx,view,layer);
  if(flat&&layer==='osm')street(ctx,view);
  return []
 }
 function show(id){
  if(!Object.hasOwn(options,id))return;
  const canvas=$('earth'),span=.46*Math.min(canvas.clientWidth,canvas.clientHeight)||250;
  if(id==='globe'||id==='nasa'){
   if(flat){previous=layer;mapZoom=clamp(256*2**level/(span*Math.PI*2*Math.max(.1,Math.cos(lat*RAD))),.72,320)}
   flat=false;photoMode=false;
   if(id==='nasa'&&D.admin){if(photo)photoMode=true;else togglePhoto()}
  }else{
   if(!flat&&id!==previous)level=clamp(Math.log2(mapZoom*span*2*Math.PI*Math.cos(lat*RAD)/256),min,14.25);
   flat=true;layer=id;photoMode=false;
   for(const [k,v]of tileCache)if(v.failed)tileCache.delete(k)
  }
  mapPage()
 }
 function hide(){if($('layerList'))$('layerList').hidden=true;document.querySelector('[data-atlas="open"]')?.setAttribute('aria-expanded','false')}
 document.addEventListener('click',ev=>{
  if(tab!=='map'){full=false;return}
  const el=ev.target.closest('[data-atlas],[data-basemap]');
  if(!el){if(!ev.target.closest('.atlasMenu'))hide();return}
  ev.stopImmediatePropagation();
  if(el.dataset.basemap){show(el.dataset.basemap);return}
  const v=el.dataset.atlas;
  if(v==='open'){const p=$('layerList');p.hidden=!p.hidden;el.setAttribute('aria-expanded',String(!p.hidden));return}
  hide();
  if(v==='info')return about();
  if(v==='full'){full=!full;return mapPage()}
  if(v==='labels'){labels=!labels;return mapPage()}
  if(v==='dna'){showDNA=!showDNA;return mapPage()}
  if(v==='village'){const k=mapPins.find(t=>t.p.code===GeoPicker.selectedVillage())?.k||mapFocus;if(k&&place(k))point(place(k),k);else change(14.25-level)}
  if(v==='fit'){if(!frame(mapRows,true))framePoints(mapRows)}
  if(v==='in'||v==='out'||v==='max')change(v==='max'?max-level:v==='in'?1:-1);
  drawMap()
 },true);
 document.addEventListener('keydown',ev=>{
  if(tab!=='map'||ev.key!=='Escape'||dlg.open)return;
  if($('layerList')&&!$('layerList').hidden)hide();
  else if(full){full=false;mapPage()}
 });
 function install(){
  const gl=$('earth').parentElement;
  gl?.classList.toggle('atlasWide',full);
  if(gl)gl.parentElement?.classList.toggle('atlasFocused',full)
 }
 function fly(k){
  if(!flat)return false;
  const p=place(k);point(p,k,p.q===0?14.25:10);return true
 }
 return {update:label,ui,frame,scale,background,change,show,hide,install,fly,point,visible:()=>showDNA,level:()=>level,style:()=>layer,info:about}
})();
