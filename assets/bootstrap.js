'use strict';
// A display row is expanded from a count, never linked to an individual account.
GeoPicker.configure(SAMPLE_COUNTS.societies,SAMPLE_COUNTS.villageSoc,SAMPLE_COUNTS.parents);
const D=(()=>{
 const N={},rows=[],places={},flags={},keysColor=GEO_INDEX.bands;
 for(const [fl,value] of Object.entries(REGIONS))flags[fl]=value[1];
 SAMPLE_COUNTS.places.forEach(([n,c,lat,lon,q],i)=>{places['m'+i]={n,c,lat,lon,q}});
 for(const [h,[p,age,int,color,s]]of Object.entries(SNP_TREE)){
  const tone=(scale,base)=>'#'+color.slice(1).match(/../g).map(a=>Math.round(parseInt(a,16)*scale+base).toString(16).padStart(2,'0')).join('');
  N[h]={p,age,int,year:age==null?null:2026-age,color,light:tone(.11,227),dark:tone(.68,0),s,cnt:0,ch:[],ids:[],line:keysColor[h]||h.split('-')[0]}
 }
 for(const [h,n]of Object.entries(N))if(n.p)N[n.p].ch.push(h);
 for(const [h,fl,indices,count,label,surname="",clan="",markers=[],ethnic=""] of SAMPLE_COUNTS.groups){
  const path=[];for(let t=h;t;t=N[t].p){path.unshift(t);N[t].cnt+=count}
  let p=indices.map(i=>'m'+i).sort((a,b)=>places[a].q-places[b].q),f2=REGIONS[fl][0];
  const l=p.length?places[p[0]].n:'';
  const display=l===f2?'':l;
  for(let i=0;i<count;i++){
   const j=rows.length+1;
   const r=GeoPicker.assign({j,k:"Профиль "+j,n:surname||"Без фамилии",str:markers[i]?.length?markers[i]:Array(102).fill(""),h,fl,f2,p,surname,clan,ethnic,geoKey:label,path,main:true});
   const [vill,av]=GeoPicker.pair(r,'v'),[soc,an]=GeoPicker.pair(r,'s');
   Object.assign(r,{vill:vill||display,av,soc,an,l:soc||'—',label:vill||display,f2:r.area||'Без региона'});
   rows.push(r);N[h].ids.push(j)
  }
 }
 const villages=SAMPLE_COUNTS.villages||{};villageIndex(villages,places,rows);
 return {societies:SAMPLE_COUNTS.societies,villageSoc:SAMPLE_COUNTS.villageSoc,N,rows,flags,places,villages,geo:WORLD,keysColor,profileKey:'dagestan-avar-public',prefs:{},cfg:{base:'CT-M168',root:'CT-M168',id:'Dagestan-DNA',title:'Dagestan DNA · Аварский раздел'}}
})();

