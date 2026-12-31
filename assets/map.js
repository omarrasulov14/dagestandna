let earth,photo,photoMode=false,flat=true,mapZoom=34,lat=42.4,lon=46.68,mapView='places',mapRows=[],mapPins=[],drawMap=()=>{},mapFocus='',labels=true,connect='off',placeMode='all',pinFilter=-1,mapPair=false,selectedGeo=0,allLinks=[],visiblePins=[],tileCache=new Map;
const RAD=Math.PI/180,clamp=(t,a,b)=>Math.max(a,Math.min(t,b)),wrap=x=>((x+180)%360+360)%360-180;
const palette=['#64fae0','#ffd485','#adbcff','#ff9d79','#81d6ff','#f2a4ee','#cde780'],linkHue=h=>N[h]?.light||palette[0];
const pointColors=['#19dcc3','#ffa84e','#84acff','#ec8ee5'];
function createEarth(){
 const c=document.createElement('canvas'),W=c.width=innerWidth<760?3072:5400,H=c.height=W/2,t=c.getContext('2d',{willReadFrequently:true});
 t.fillStyle='#153f56';t.fillRect(0,0,W,H);
 const {arcs,objects,transform}=D.geo;
 const xy=arcs.map(a=>{let dx=0,dy=0;return a.map(([x,y])=>{dx+=x;dy+=y;return [(180+dx*transform.scale[0]+transform.translate[0])/360*W,(90-dy*transform.scale[1]-transform.translate[1])/180*H]})});
 for(let [i,g]of objects.countries.geometries.entries()){
  let polys=g.type==='Polygon'?[g.arcs]:g.arcs;t.fillStyle=['#347d80','#387376','#3d8084','#3d777a','#3e8180'][i%5];
  t.strokeStyle='#97c1bd';t.lineWidth=1.25;
  for(let poly of polys){t.beginPath();for(let ring of poly){let firstXY=true;for(let j of ring)for(let [x,y]of j>=0?xy[j]:xy[~j].slice().reverse()){if(firstXY)t.moveTo(x,y);else t.lineTo(x,y);firstXY=false}t.closePath()}t.fill('evenodd');t.stroke()}
 }
 earth={xy,canvas:c,w:W,h:H,pix:t.getImageData(0,0,W,H).data}
}
function sphere(t,cx,cy,rad,w,h,drag){
 if(!earth)createEarth();
 let texture=photoMode&&photo?photo:earth,scale=drag?.48:Math.min(2,devicePixelRatio||1),s=document.createElement('canvas'),W=s.width=Math.ceil(w*scale),H=s.height=Math.ceil(h*scale),ctx=s.getContext('2d'),img=ctx.createImageData(W,H),pix=img.data,{pix:src,w:sw,h:sh}=texture;
 const A=Math.cos(lat*RAD),B=Math.sin(lat*RAD),L=lon/360+.5;
 for(let j=0;j<H;j++){
  const y=(cy-j/scale)/rad,rest=1-y*y;if(rest<=0)continue;
  const delta=Math.sqrt(rest)*rad;
  for(let i=Math.max(0,Math.floor((cx-delta)*scale));i<Math.min(W,Math.ceil((cx+delta)*scale));i++){
   const x=(i/scale-cx)/rad,z=Math.sqrt(Math.max(0,rest-x*x)),u=(Math.atan2(x,A*z-B*y)/(2*Math.PI)+L+1)%1,v=.5-Math.asin(clamp(A*y+B*z,-1,1))/Math.PI,k=(Math.min(sh-1,Math.floor(v*sh))*sw+Math.floor(u*sw))*4,n=(j*W+i)*4,f=.62+.46*z+.09*y-.08*x,edge=Math.pow(1-z,4);
   pix[n]=src[k]*f+65*edge;pix[n+1]=src[k+1]*f+115*edge;pix[n+2]=src[k+2]*f+125*edge;pix[n+3]=255
  }
 }
 ctx.putImageData(img,0,0);t.drawImage(s,0,0,w,h);
}
function vec(p){let a=p.lat*RAD,b=p.lon*RAD,d=Math.cos(a);return [d*Math.cos(b),d*Math.sin(b),Math.sin(a)]}
const distance=(a,b)=>Math.acos(clamp(vec(a).reduce((s,n,i)=>s+n*vec(b)[i],0),-1,1));
function net(pins){
 let out=[];
 if(connect==='off')return out;
 let anchors=Array.from(new Map(pins.slice().reverse().map(t=>[t.r.j,t])).values());
 let groups=group(anchors,a=>mapPair?'pair':connect==='siblings'?branch:a.r.h);
 for(let [key,items] of groups){
  if(key==='—'||items.length<2)continue;
  let points=Array.from(new Map(items.map(z=>[z.key,z])).values());if(points.length<=1)continue;
  let used=[points.shift()],distances=points.map(()=>Infinity),near=[];
  while(points.length){
   let i=0,last=used.at(-1);
   points.forEach((v,j)=>{let d=distance(last.p,v.p);if(d<distances[j]){distances[j]=d;near[j]=last}if(distances[j]<distances[i])i=j});
   let b=points.splice(i,1)[0],a=near.splice(i,1)[0],angle=distances.splice(i,1)[0];
   out.push({a,b,key,h:lca(a.r,b.r),angle});used.push(b)
  }
 }
 return out
}
function fly(k,z){
 if(!k||Atlas.fly(k))return;let p=place(k);lat=p.lat;lon=p.lon;mapZoom=z||(precision(k)===0?128:precision(k)===1?16:4.7);mapFocus=k
}
function framePoints(rows){
 if(Atlas.frame(rows))return;
 let ps=rows.flatMap(r=>r.p.map(k=>place(k)));mapFocus='';
 if(!ps.length){lat=42.4;lon=46.68;mapZoom=34;return}
 let x=0,y=0,z=0;
 for(let p of ps){const [a,b,c]=vec(p);x+=a;y+=b;z+=c}
 lat=Math.atan2(z,Math.hypot(x,y))/RAD;lon=Math.atan2(y,x)/RAD;
 let spread=Math.max(...ps.map(p=>distance(p,{lat,lon})));
 mapZoom=spread<.00001?(ps[0].q===0?124:12):clamp((flat?.46:.71)/spread,1,165)
}
function globe(){
 const c=$('earth'),t=c.getContext('2d'),pointers=new Map();let w,h,pending=false,drag=false,move=0,hit=[];
 const paint=()=>{
  pending=false;if(!c.isConnected)return;
  w=c.clientWidth;h=c.clientHeight;if(!w||!h)return;
  let dpr=Math.min(2,window.devicePixelRatio||1);c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);t.scale(dpr,dpr);
  const worldScale=Atlas.scale(w,h);
  if(flat)mapZoom=worldScale/(Math.PI*2*.46*Math.min(w,h));
  const cx=w/2,cy=h/2,rad=.46*Math.min(w,h)*mapZoom,cos=Math.cos(lat*RAD),sin=Math.sin(lat*RAD);
  const merc=AtlasTerrain.merc,scale=flat?worldScale:Math.PI*2*rad;
  const project=(a,b,z=1)=>{
   if(flat){const X=cx+wrap(b-lon)*scale/360,Y=cy+(merc(a)-merc(lat))*scale;return [X,Relief3D.project(X,Y),1]}
   const p=a*RAD,dl=(b-lon)*RAD,cl=Math.cos(p),Y=Math.sin(p),Z=cl*Math.cos(dl);
   return [cx+rad*z*cl*Math.sin(dl),cy-rad*z*(Y*cos-Z*sin),Y*sin+Z*cos]
  };
  if(flat){
   t.fillStyle='#143c4b';t.fillRect(0,0,w,h);
   const X=cx-scale*(lon/360+.5),Y=cy-scale*merc(lat);
   const covered=Atlas.level()>=6&&['physical','topo','road','slope'].includes(Atlas.style())&&-X/scale>=157/256&&(w-X)/scale<=166/256&&-Y/scale>=91/256&&(h-Y)/scale<=98/256;
   if(!covered){
   if(!earth)createEarth();
   const tabKey=[X,Y,scale,w,h].join('|');
   if(earth.mapkey!==tabKey){
    const W=Math.round(w),H=Math.round(h),scr=document.createElement('canvas');
    scr.width=W;scr.height=H;
    const ctx=scr.getContext('2d'),im=ctx.createImageData(W,H),pix=new Uint32Array(im.data.buffer),raw=new Uint32Array(earth.pix.buffer);
    let col=Int32Array.from({length:W},(_,i)=>Math.floor((((i-X)/scale%1+1)%1)*earth.w));
    for(let j=0;j<H;j++){
     let y=(j-Y)/scale;if(y<0||y>=1)continue;
     let v=Math.atan(Math.sinh(Math.PI*(1-2*y)))/RAD,src=Math.floor((90-v)/180*earth.h)*earth.w;
     for(let i=0;i<W;i++)pix[j*W+i]=raw[src+col[i]]
    }
    ctx.putImageData(im,0,0);earth.scr=scr;earth.mapkey=tabKey
   }
   t.drawImage(earth.scr,0,0,w,h)
   }
  }else{
   if(mapZoom<=1.9){t.beginPath();t.arc(cx,cy,rad,0,7);t.strokeStyle='#6ccfd9';t.shadowColor='#69dbe4';t.shadowBlur=22;t.stroke();t.shadowBlur=0}
   if(mapZoom>7&&!photoMode&&Math.abs(lat)<73&&w<rad*.9){
    if(!earth)createEarth();
    t.fillStyle='#153f56';t.fillRect(0,0,w,h);
    const xy=earth.xy;
    for(const [idx,g] of D.geo.objects.countries.geometries.entries()){
     let polys=g.type==='Polygon'?[g.arcs]:g.arcs;
     for(const poly of polys){
      t.beginPath();let intersects=false;
      for(const ring of poly){
       let first=true,prev=0;
       for(const j of ring)for(const [x,y]of j>=0?xy[j]:xy[~j].slice().reverse()){
        let d=wrap(x*360/earth.w-180-lon),a=90-y*180/earth.h;
        if(!first)d=prev+wrap(d-prev);
        let X=cx+rad*RAD*d*cos,Y=cy+rad*RAD*(lat-a);
        if(Math.abs(d)<47&&Math.abs(a-lat)<25){[X,Y]=project(a,lon+d);intersects=true}
        if(first)t.moveTo(X,Y);else t.lineTo(X,Y);first=false;prev=d
       }
       t.closePath()
      }
      if(!intersects)continue;
      t.fillStyle=['#347d80','#387376','#3d8084','#3d777a','#3e8180'][idx%5];
      t.fill('evenodd');t.strokeStyle='#9dc9c9';t.lineWidth=1.1;t.stroke()
     }
    }
   }else sphere(t,cx,cy,rad,w,h,drag);
   function strokePath(arr,col,width){t.beginPath();let last=false;for(let [x,y,z]of arr){if(z<0){last=false;continue}if(last)t.lineTo(x,y);else t.moveTo(x,y);last=true}t.lineWidth=width;t.strokeStyle=col;t.stroke()}
   if(mapZoom>=12){
    let step=mapZoom>110?.2:mapZoom>45?.5:mapZoom>22?1:2;
    for(let i=-12;i<=12;i++){
     let d=(Math.round(lat/step)+i)*step,b=(Math.round(lon/step)+i)*step;
     if(Math.abs(d)<90)strokePath(Array.from({length:65},(_,j)=>project(d,lon+(j-32)*step)),'#bbe1e526',.65);
     strokePath(Array.from({length:33},(_,j)=>project(clamp(lat+(j-16)*step,-89.99,89.99),b)),'#bbe1e526',.65)
    }
   }else{
    for(let d=-75;d<=75;d+=15)strokePath(Array.from({length:181},(_,i)=>project(d,i*2-180)),'#bbe1e526',.65);
    for(let d=-180;d<180;d+=15)strokePath(Array.from({length:91},(_,i)=>project(2*i-90,d)),'#bbe1e526',.65)
   }
  }
  const featureNames=Relief3D.paint(t,{w,h,scale,drag});
  if(Atlas.visible())
  for(let {a,b,h:key,angle} of allLinks){
   let left=vec(a.p),right=vec(b.p),last=null;
   if(angle<.00001)continue;
   t.beginPath();for(let j=0;j<=32;j++){
    let f=j/32,[x,y,z]=left.map((n,k)=>(n*Math.sin(angle*(1-f))+right[k]*Math.sin(angle*f))/Math.sin(angle));
    let [u,v,depth]=project(Math.atan2(z,Math.hypot(x,y))/RAD,Math.atan2(y,x)/RAD,1+Math.min(.2,angle*.18)*Math.sin(f*Math.PI));
    if(depth<0){last=null;continue}if(last===null||flat&&Math.abs(u-last)>scale/2)t.moveTo(u,v);else t.lineTo(u,v);last=u
   }
   if(flat){t.lineWidth=allLinks.length>55?2.8:4.4;t.strokeStyle='#143047';t.globalAlpha=allLinks.length>55?.45:.9;t.stroke()}
   t.strokeStyle=linkHue(key);t.globalAlpha=allLinks.length>55?.5:.95;t.lineWidth=allLinks.length>55?1.35:2.3;t.stroke();t.globalAlpha=1
  }
  hit=[];let occupied=[[0,0,255,119],[w-115,0,w,60],[w-58,h/2-96,w,h/2+96],[0,h-82,205,h],[w-225,h-82,w,h],[0,h-24,w,h]];
  if(Atlas.visible())for(let a of mapPins.slice().sort((a,b)=>(b.k===mapFocus)-(a.k===mapFocus)||a.q-b.q)){
   const [x,y,z]=project(a.p.lat,a.p.lon);if(z<0||x<0||x>w||y<0||y>h)continue;
   let cluster=hit.find(p=>Math.hypot(p.x-x,p.y-y)<(mapZoom<3?31:26));
   if(!cluster){cluster={x,y,items:[]};hit.push(cluster)}cluster.items.push(a)
  }
  if(Atlas.visible())traceMigrations(t,project);
  for(let a of hit){
   const {x,y,items}=a,nn=uniq(items.map(i=>i.r.j)).length,rr=a.rr=nn>1?Math.min(22,12+Math.log(nn)*1.75):8,cc=Community.enabled()?Community.color(Community.pin(items[0])[0]):pointColors[items[0].q];
   t.beginPath();t.arc(x,y,rr+3.3,0,7);t.fillStyle=cc+'44';t.fill();
   t.beginPath();t.arc(x,y,rr,0,7);t.fillStyle=cc;t.fill();t.strokeStyle=items.some(z=>z.k===mapFocus)?'#ffef84':'#f6ffff';t.lineWidth=1.4;t.stroke();if(Community.enabled())Community.sectors(t,items,x,y,rr);if(nn>1){t.fillStyle=Community.enabled()?'#fff':'#082a36';t.textAlign='center';t.font='bold 13px Arial';t.lineWidth=2;t.strokeStyle='#10222065';if(Community.enabled())t.strokeText(nn,x,y+4);t.fillText(nn,x,y+4)}
   occupied.push([x-rr,y-rr,x+rr,y+rr])
  }
  if(labels)for(let a of hit.slice().sort((a,b)=>(b.items[0].k===mapFocus)-(a.items[0].k===mapFocus)||b.items.length-a.items.length)){
   let {x,y,rr,items}=a,s=items[0].p.n;if(uniq(items.map(r=>r.key)).length>1)s+=' +'+(uniq(items.map(r=>r.key)).length-1);
   t.font='bold '+(w<580?14:16)+'px Arial';let len=t.measureText(s).width+18;
   for(let [l,b] of [[x+rr+4,y-10],[x-len-rr-4,y-10],[x-len/2,y-rr-25],[x-len/2,y+rr+5]]){
    if(l<3||l+len>w-3||b<0||b+25>h-10||occupied.some(([u,v,f,g])=>l<f&&l+len>u&&b<g&&b+25>v))continue;
    t.fillStyle='#071e2bf0';t.beginPath();t.roundRect(l,b,len,25,6);t.fill();t.fillStyle='#f8ffff';t.textAlign='left';t.fillText(s,l+9,b+17);a.box=[l,b,l+len,b+25];occupied.push(a.box);break
   }
  }
  const cross=c.parentElement?.querySelector('.atlasCenter');
  if(cross)cross.hidden=hit.some(p=>Math.hypot(cx-p.x,cy-p.y)<p.rr+8);
  AtlasTerrain.annotate(t,featureNames,occupied,w,h);
  visiblePins=hit
 };
 function request(){if(!pending){pending=true;requestAnimationFrame(paint)}}
 drawMap=request;
 const get=x=>{let box=c.getBoundingClientRect(),a=x.clientX-box.left,b=x.clientY-box.top;return hit.find(q=>Math.hypot(q.x-a,q.y-b)<q.rr+6||q.box&&a>q.box[0]&&a<q.box[2]&&b>q.box[1]&&b<q.box[3])};
 let lastTap,gesture=0;
 function anchor(clientX,clientY){const b=c.getBoundingClientRect();return [clientX-b.left-w/2,clientY-b.top-h/2]}
 function pair(){const [a,b]=pointers.values();return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))]}
 c.onpointerdown=x=>{
  if(x.button>0)return;
  Atlas.hide();pointers.set(x.pointerId,[x.clientX,x.clientY]);move=pointers.size>1?12:0;drag=true;
  try{c.setPointerCapture(x.pointerId)}catch{}hideTip()
 };
 c.onpointermove=x=>{
  let p=pointers.get(x.pointerId);
  if(!p){
   const a=get(x);
   if(a)tip(uniq(a.items.map(i=>e(i.p.n))).slice(0,5).join(' · ')+(Community.enabled()?'<br>'+uniq(a.items.flatMap(Community.pin)).map(i=>e(Community.label(i))).join(' · '):'')+'<br>Образцов · '+uniq(a.items.map(i=>i.r.j)).length,x.clientX,x.clientY);
   else hideTip();return
  }
  let dx=x.clientX-p[0],dy=x.clientY-p[1],before=pointers.size>=2?pair():null;
  pointers.set(x.pointerId,[x.clientX,x.clientY]);move+=Math.hypot(dx,dy);
  if(before){
   const [u,v,d]=pair();Atlas.change(Math.log2(d/before[2]),...anchor(u,v),u-before[0],v-before[1]);move=12
  }else Atlas.change(0,0,0,dx,dy);
  request()
 };
 c.onpointerup=x=>{
  if(!pointers.delete(x.pointerId))return;drag=pointers.size>0;request();
  if(move>=5||drag){lastTap=null;return}
  let g=get(x);
  if(!g){
   const now=Date.now();
   if(lastTap&&now-lastTap[0]<330&&Math.hypot(x.clientX-lastTap[1],x.clientY-lastTap[2])<26){
    Atlas.change(1,...anchor(x.clientX,x.clientY));lastTap=null;request()
   }else lastTap=[now,x.clientX,x.clientY];
   return
  }
  lastTap=null;
  let arr=group(g.items,z=>z.key);
  if(arr.length===1){placeSheet(g.items[0].k);return}
  sheet('Места в группе',arr.map(([k,a])=>btn('cluster',a[0].k,e(P[k].n)+' · '+uniq(a.map(x=>x.r.j)).length,'sample')).join(''))
 };
 c.onpointercancel=()=>{pointers.clear();drag=false;move=10;request()};c.onpointerleave=hideTip;
 c.onlostpointercapture=x=>{if(pointers.has(x.pointerId))c.onpointercancel()};
 c.addEventListener('wheel',x=>{
  x.preventDefault();if(gesture)return;
  const amount=clamp(-x.deltaY*(x.deltaMode===1?.06:x.deltaMode===2?.8:x.ctrlKey?.012:.0038),-2,2);
  Atlas.change(amount,...anchor(x.clientX,x.clientY));request()
 },{passive:false});
 c.addEventListener('gesturestart',x=>{x.preventDefault();gesture=x.scale||1},{passive:false});
 c.addEventListener('gesturechange',x=>{
  x.preventDefault();if(!gesture||pointers.size>=2||!(x.scale>0))return;
  const p=Number.isFinite(x.clientX)?anchor(x.clientX,x.clientY):[0,0];Atlas.change(Math.log2(x.scale/gesture),...p);gesture=x.scale;request()
 },{passive:false});
 c.addEventListener('gestureend',x=>{x.preventDefault();gesture=0},{passive:false});
 c.onkeydown=x=>{
  let [dx,dy,z]=({ArrowRight:[-80,0,0],ArrowLeft:[80,0,0],ArrowUp:[0,80,0],ArrowDown:[0,-80,0],'+':[0,0,1],'=':[0,0,1],'-':[0,0,-1]})[x.key]||[];
  if(x.key==='Home'){if(!Atlas.frame(mapRows,true))framePoints(mapRows)}
  else if(z!==undefined)Atlas.change(z,0,0,dx,dy);
  else return;
  x.preventDefault();request()
 };
 Atlas.install();request()
}
