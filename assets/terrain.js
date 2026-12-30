/* Dagestan DNA · WGS84 → Web Mercator. DEM and map features are independent
   from sample records. Elevation values refer to terrain, never to people. */
const AtlasTerrain=(()=>{
 const heights=new Map, textures=new Map, vectors=new Map;
 const TAU=2*Math.PI, world=40075016.686;
 const inv=y=>Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI;
 const merc=a=>.5-Math.asinh(Math.tan(clamp(a,-85.05112877,85.05112877)*RAD))/TAU;
 function keep(cache,id,value,limit){
  if(cache.size>=limit)cache.delete(cache.keys().next().value);
  cache.set(id,value);return value
 }
 function touch(cache,id){
  const v=cache.get(id);if(v){cache.delete(id);cache.set(id,v)}return v
 }
 // 256 × 256 elevations in metres, second differences and block Rice coding.
 function unpack(encoded){
  const bytes=atob(encoded),out=new Int16Array(65536);
  let b=0,n=0,i=0;
  function take(k){
   while(n<k){b|=bytes.charCodeAt(i++)<<n;n+=8}
   const value=b&((1<<k)-1);b>>>=k;n-=k;return value
  }
  for(let j=0;j<65536;){
   const k=take(4),end=j+128;
   for(;j<end;j++){
    let q=0;while(q<15&&!take(1))q++;
    const u=q===15?take(16):(q<<k)+take(k);
    let pred=j<256?(j?out[j-1]:0):(j%256?out[j-1]+out[j-256]-out[j-257]:out[j-256]);
    out[j]=pred+((u>>>1)^-(u&1))
   }
  }
  return out
 }
 function dem(id){
  const a=ATLAS_DEM[id];return a&&(touch(heights,id)||keep(heights,id,unpack(a),72))
 }
 function vector(id){
  const row=ATLAS_FEATURES[id];if(!row)return;
  const prev=touch(vectors,id);if(prev)return prev;
  const [values,body]=row,bin=atob(body);let k=0;
  function num(){let a=0,v=0,t;do{t=bin.charCodeAt(k++);a|=(t&127)<<v;v+=7}while(t&128);return a}
  const inc=()=>{const v=num();return (v>>>1)^-(v&1)};
  const list=[];
  while(k<bin.length){
   const type=num(),cl=values[num()],label=values[num()],ele=num()-13000,paths=[];
   for(let l=num();l>0;l--){
    const path=new Int32Array(num());let x=0,y=0;
    for(let i=0;i<path.length;i+=2){path[i]=x+=inc();path[i+1]=y+=inc()}
    paths.push(path)
   }
   list.push([type,cl,label,ele,paths])
  }
  return keep(vectors,id,list,56)
 }
 const palette=[
  [-500,91,155,130],[0,101,168,132],[400,142,184,126],[900,187,203,144],
  [1350,222,215,155],[1900,222,183,126],[2450,191,143,97],[3000,164,119,95],
  [3500,179,156,141],[4100,207,198,181],[4600,241,239,231],[5500,254,255,255]
 ];
 const slopes=[[0,207,229,187],[8,153,196,154],[15,230,222,151],[25,243,173,102],[35,207,91,61],[50,132,54,76],[70,76,45,75],[90,59,32,55]];
 function ramp(stops,start,end){
  const out=new Uint8Array((end-start+1)*3);
  for(let h=start,j=0;h<=end;h++){
   while(j<stops.length-2&&h>stops[j+1][0])j++;
   const a=stops[j],b=stops[j+1],f=clamp((h-a[0])/(b[0]-a[0]),0,1);
   for(let u=0;u<3;u++)out[3*(h-start)+u]=a[u+1]+(b[u+1]-a[u+1])*f
  }
  return out
 }
 const colors=ramp(palette,-500,5500),grades=ramp(slopes,0,90);
 function shade(tile,style){
  const {id,z,y}=tile,key=style+'/'+id;
  const existing=touch(textures,key);if(existing)return existing;
  const data=dem(id),cv=document.createElement('canvas');cv.width=cv.height=256;
  const t=cv.getContext('2d'),image=t.createImageData(256,256),pix=image.data;
  const step=world/(256*2**z)*Math.cos(RAD*inv((y+.5)/2**z)),m=1/(step*2);
  const isGrade=style==='slope',light=style==='topo',street=style==='road',pal=isGrade?grades:colors;
  for(let i=0;i<65536;i++){
   const x=i&255,a=data[i];
   const dx=x===0?2*(data[i+1]-a)*m:x===255?2*(a-data[i-1])*m:(data[i+1]-data[i-1])*m;
   const dy=i<256?2*(data[i+256]-a)*m:i>=65280?2*(a-data[i-256])*m:(data[i+256]-data[i-256])*m;
   const grad=dx*dx+dy*dy;
   const k=isGrade?3*Math.round(Math.atan(Math.sqrt(grad))/RAD):3*clamp(a+500,0,6000);
   // Multi-directional illumination with a stronger north-west light.
   const sh=(.62+.75*dx+.62*dy)/Math.sqrt(1+1.6*grad);
   const lum=clamp(.53+.73*sh,.37,1.31);
   const mix=street?.10:light?.44:1;
   const f=isGrade?.79+.21*lum:street?.90+.1*lum:light?.42+.58*lum:lum;
   const r=(244*(1-mix)+pal[k]*mix)*f,g=(244*(1-mix)+pal[k+1]*mix)*f,b=(231*(1-mix)+pal[k+2]*mix)*f;
   pix[4*i]=r;pix[4*i+1]=g;pix[4*i+2]=b+Math.max(0,1-f)*20;pix[4*i+3]=255
  }
  t.putImageData(image,0,0);return keep(textures,key,cv,72)
 }
 const cellId=(z,x,y)=>z+'-'+x+'-'+y;
 function sample(latitude,longitude,maxZ=12){
  for(const z of [12,11,10,8]){if(z>maxZ)continue;
   let u=(longitude/360+.5)*2**z,v=merc(latitude)*2**z,x=Math.floor(u),y=Math.floor(v),a=dem(cellId(z,x,y));
   if(!a)continue;
   let xx=clamp((u-x)*256-.5,0,254.999999),yy=clamp((v-y)*256-.5,0,254.999999);
   let i=Math.floor(xx)+256*Math.floor(yy),s=xx%1,t=yy%1;
   const step=world*Math.cos(latitude*RAD)/(256*2**z);
   const gx=(a[i+1]-a[i])*(1-t)+(a[i+257]-a[i+256])*t,gy=(a[i+256]-a[i])*(1-s)+(a[i+257]-a[i+1])*s;
   const slope=Math.round(Math.atan(Math.hypot(gx,gy)/step)/RAD);
   return {slope,elevation:Math.round((a[i]*(1-s)+a[i+1]*s)*(1-t)+(a[i+256]*(1-s)+a[i+257]*s)*t),step:Math.round(step),z}
  }
 }
 // Pick the highest local resolution for every visible fragment, never
 // request a tile to see the physical map. Parent fragments fill coverage edges.
 function cover(view,levels,have,initial){
  const {w,h,scale}=view,X=w/2-scale*(lon/360+.5),Y=h/2-scale*merc(lat),out=[];
  const max=levels.at(-1),first=levels[0];
  const tiles=(z,x,y,left,top,size,ancestor)=>{
   if(left>=w||top>=h||left+size<=0||top+size<=0)return;
   const id=cellId(z,x,y),curr=levels.includes(z)&&have(id)?{id,z,x,y,left,top,size}:ancestor;
   if(z===max){
    if(curr)out.push({...curr,clip:[left,top,size]});
    else if(initial)initial(left,top,size);
    return
   }
   for(let r=0;r<2;r++)for(let c=0;c<2;c++)tiles(z+1,2*x+c,2*y+r,left+c*size/2,top+r*size/2,size/2,curr)
  };
  let size=scale/2**first;
  for(let x=Math.floor(-X/size);x<Math.ceil((w-X)/size);x++)for(let y=Math.max(0,Math.floor(-Y/size));y<Math.min(2**first,Math.ceil((h-Y)/size));y++)tiles(first,x,y,X+x*size,Y+y*size,size,null);
  return out
 }
 // Intersect height planes with the elevation grid, interpolating the
 // crossings. Only the part visible in the viewport is traced at deep zoom.
 function contours(ctx,tile,step,w,h,names){
  const {id,z,x,y,left,top,size}=tile,grid=dem(id),q=size/256;
  const right=dem(cellId(z,x+1,y)),down=dem(cellId(z,x,y+1)),diag=dem(cellId(z,x+1,y+1));
  const A=Math.max(0,Math.floor(-left/q)-1),B=Math.max(0,Math.floor(-top/q)-1);
  const C=Math.min(256,Math.ceil((w-left)/q)+1),F=Math.min(256,Math.ceil((h-top)/q)+1);
  const val=(i,j)=>j===256?(i===256?diag?.[0]:down?.[i])??grid[255*256+Math.min(i,255)]:i===256?right?.[256*j]??grid[j*256+255]:grid[j*256+i];
  const minor=[],major=[];
  for(let j=B;j<F;j++)for(let i=A;i<C;i++){
   const a=val(i,j),b=val(i+1,j),c=val(i+1,j+1),d=val(i,j+1);
   const hi=Math.max(a,b,c,d),lo=Math.min(a,b,c,d);
   for(let level=Math.floor(lo/step+1)*step;level<=hi;level+=step){
    const u=left+(i+.5)*q,v=top+(j+.5)*q,points=[];
    if((a<level)!==(b<level))points.push(u+(level-a)/(b-a)*q,v);
    if((b<level)!==(c<level))points.push(u+q,v+(level-b)/(c-b)*q);
    if((c<level)!==(d<level))points.push(u+(level-d)/(c-d)*q,v+q);
    if((d<level)!==(a<level))points.push(u,v+(level-a)/(d-a)*q);
    if(points.length===8&&(((a+b+c+d)/4<level)===(a<level)))points.push(...points.splice(0,2));
    const bold=(level%(step*5))===0,arr=bold?major:minor;
    if(bold&&points.length>=4&&i%7===0&&j%3===0)names.push([points[0],points[1],String(level),'contour']);
    for(let p=0;p<points.length;p+=4)arr.push(points[p],points[p+1],points[p+2],points[p+3])
   }
  }
  for(const arr of [minor,major]){
   ctx.beginPath();
   for(let i=0;i<arr.length;i+=4){ctx.moveTo(arr[i],arr[i+1]);ctx.lineTo(arr[i+2],arr[i+3])}
   ctx.strokeStyle=arr===major?'#70472bbd':'#7b542c72';ctx.lineWidth=arr===major?1.12:.64;ctx.stroke()
  }
 }
 const contourStep=z=>z<11?500:z<12?250:z<13?100:z<14.5?50:z<16?20:10;
 function terrain(ctx,view,style){
  const {w,h,z}=view;
  if(z<6)return [];
  const levels=z<9.3?[8]:z<10.75?[8,10]:z<11.65?[8,10,11]:[8,10,11,12];
  const parts=cover(view,levels,id=>!!ATLAS_DEM[id]),shown=new Map;
  for(let f of parts)shown.set(f.id,f);
  const selected=[...shown.values()].sort((a,b)=>a.z-b.z);
  for(let f of selected){
   const dpr=Math.min(2,window.devicePixelRatio||1),snap=v=>Math.round(v*dpr)/dpr;
   const l=snap(f.left),t=snap(f.top);
   ctx.drawImage(shade(f,style),l,t,snap(f.left+f.size)-l,snap(f.top+f.size)-t)
  }
  const names=[];
  if(style==='topo'&&z>=10.3&&!view.drag){
   const step=contourStep(z);
   for(let f of selected){
    ctx.save();ctx.beginPath();
    for(let other of parts)if(other.id===f.id)ctx.rect(other.clip[0]+f.size/512,other.clip[1]+f.size/512,other.clip[2]+.2,other.clip[2]+.2);
    ctx.clip();contours(ctx,f,step,w,h,names);ctx.restore()
   }
  }
  return names
 }

 function overlay(ctx,view,style){
  const {w,h,z}=view;
  if(z<6)return [];
  const levels=z<9.3?[8]:z<11.85?[8,10]:z<13.7?[8,10,12]:[8,10,12,14];
  const tiles=cover(view,levels,id=>!!ATLAS_FEATURES[id]);
  const names=[],byId=new Map,street=style==='road',roads=street||style==='topo',dark=style==='slope';
  const skip=new Set(Atlas.visible()?mapPins.map(a=>a.p.n):[]);
  for(let f of tiles){
   if(!byId.has(f.id))byId.set(f.id,{...f,rects:[]});
   byId.get(f.id).rects.push(f.clip)
  }
  for(const f of byId.values()){
   const {id,left,top,size,rects}=f,features=vector(id),scale=size/4096;
   ctx.save();ctx.beginPath();
   for(const [x,y,s] of rects)ctx.rect(x,y,s+.15,s+.15);
   ctx.clip();ctx.lineJoin='round';ctx.lineCap='round';
   const mainland=[[],[],[],[],[],[],[],[],[]];
   for(const feat of features)mainland[feat[0]].push(feat);
   const build=(paths,polygon)=>{
    ctx.beginPath();
    for(let path of paths){
     if(!path.length)continue;
     ctx.moveTo(left+path[0]*scale,top+path[1]*scale);
     for(let i=2;i<path.length;i+=2)ctx.lineTo(left+path[i]*scale,top+path[i+1]*scale);
     if(polygon)ctx.closePath()
    }
   };
   const placeName=(path,name,kind,ele)=>{
    if(!name||!path?.length||!labels||view.drag)return;
    const i=2*Math.floor(path.length/4),u=left+path[i]*scale,v=top+path[i+1]*scale;
    if(u<0||u>w||v<0||v>h||!rects.some(([x,y,d])=>u>=x&&u<=x+d&&v>=y&&v<=y+d))return;
    if(kind===5&&skip.has(name))return;
    names.push([u,v,kind===4?'▲ '+name+(ele?'  '+ele+' м':''):name,kind])
   };
   for(const [,,name,,paths]of mainland[1]){
    build(paths,true);ctx.fillStyle=dark?'#4b92b4':'#63b5d8';ctx.fill('evenodd');
   }
   for(const [,cl,,,paths] of mainland[2]){
    build(paths,false);ctx.strokeStyle=dark?'#356a93':'#288bb9';ctx.lineWidth=cl==='river'?clamp(.65+(z-8)*.20,.7,3):clamp(.85+.17*(z-13),.65,2.4);ctx.stroke()
   }
   if((roads||style==='physical')&&z>=13.7){
    for(const [,,,,paths]of mainland[6]){
     build(paths,true);ctx.fillStyle=street?'#b9aaa0':'#6655479c';ctx.fill('evenodd');
     if(z>=16){ctx.lineWidth=.85;ctx.strokeStyle='#6b5b54';ctx.stroke()}
    }
   }
   if(roads||style==='physical'&&z>=13){
    for(const border of [true,false])for(const [,cl,,,paths] of mainland[3]){
     const big=['motorway','primary','trunk','secondary'].includes(cl),trail=['path','track'].includes(cl);
     if(trail&&z<13.45||!big&&z<10)continue;
     const width=clamp(2**(z-15)*(big?3.5:trail?.65:2.1),big?2.45:trail?1:1.55,big?34:trail?5:21);
     build(paths,false);
     if(trail)ctx.setLineDash([4,3]);
     ctx.lineWidth=width+(border?(trail?.7:1.4):0);
     ctx.strokeStyle=border?'#725944a6':big?'#ffd88a':trail?'#f7e7c7':'#fffdf3';ctx.stroke();
     if(trail)ctx.setLineDash([])
    }
   }
   if(z>=10)for(const [,,n,el,p]of mainland[4])placeName(p[0],n,4,el);
   for(const [,cl,n,,p]of mainland[5])if(z>=10.3||cl==='city'||cl==='town')placeName(p[0],n,5);
   if(z>=14&&roads)for(const [,,n,,p]of mainland[7])placeName(p[0],n,7);
   for(const [,,n,,p]of mainland[8])placeName(p[0],n,8);
   ctx.restore()
  }
  return names
 }
 function annotate(ctx,items,occupied,w,h){
  if(!labels)return;
  const seen=new Set();
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  for(let [x,y,str,type]of items){
   const iso=type==='contour',hill=type===4,key=iso?str+'-'+Math.floor(x/180)+'-'+Math.floor(y/130):str;
   if(seen.has(key)||x<20||y<20||y>h-20||x>w-20)continue;
   ctx.font=(iso?'bold 10px':hill?'bold 11px':type===7?'11px':'bold 12px')+' Arial';
   const len=ctx.measureText(str).width/2+6,pad=iso?18:11,u=x-len,v=x+len;
   if(u<0||v>w||occupied.some(([a,b,c,d])=>u<c&&v>a&&y-pad<d&&y+pad>b))continue;
   ctx.lineWidth=3.1;ctx.strokeStyle='#fffff1e8';ctx.strokeText(str,x,y);
   ctx.fillStyle=iso?'#743e24':hill?'#56372d':type===8?'#145780':'#283a37';ctx.fillText(str,x,y);
   seen.add(key);occupied.push([u,y-pad,v,y+pad])
  }
  ctx.restore()
 }
 function paint(ctx,view,style){
  const traces=terrain(ctx,view,style);
  return overlay(ctx,view,style).concat(traces)
 }
 return {merc,inv,world,sample,paint,annotate,contourStep,unpack,vector}
})();
