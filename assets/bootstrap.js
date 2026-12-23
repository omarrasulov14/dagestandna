'use strict';
// A display row is expanded from a count, never linked to an individual account.
const D=(()=>{
 const N={},rows=[],places={},flags={},keysColor={'G-M201':'G','G-L89':'G2','G-P15':'G2a','G-L1259':'G2a2','G-M406':'G-M406','G-Z6552':'G2a1'};
 for(const [fl,value] of Object.entries(REGIONS))flags[fl]=value[1];
 SAMPLE_COUNTS.places.forEach(([n,c,lat,lon,q],i)=>{places['m'+i]={n,c,lat,lon,q}});
 for(const [h,[p,age,int,color,s]]of Object.entries(SNP_TREE)){
  const tone=(scale,base)=>'#'+color.slice(1).match(/../g).map(a=>Math.round(parseInt(a,16)*scale+base).toString(16).padStart(2,'0')).join('');
  N[h]={p,age,int,year:age==null?null:2026-age,color,light:tone(.11,227),dark:tone(.68,0),s,cnt:0,ch:[],ids:[],line:'G'}
 }
 for(const [h,n]of Object.entries(N))if(n.p)N[n.p].ch.push(h);
 for(const [h,fl,indices,count,label] of SAMPLE_COUNTS.groups){
  const path=[];for(let t=h;t;t=N[t].p){path.unshift(t);N[t].cnt+=count}
  let p=indices.map(i=>'m'+i).sort((a,b)=>places[a].q-places[b].q),f2=REGIONS[fl][0];
  const l=p.length?places[p[0]].n:'';
  const display=l===f2?'':l;
  for(let i=0;i<count;i++){
   const j=rows.length+1;
   rows.push({j,h,fl,f2,p,l:label||display,label,path,main:path.includes('G-M406')});N[h].ids.push(j)
  }
 }
 return {N,rows,flags,places,geo:WORLD,keysColor,profileKey:'G-M406-public',prefs:{},cfg:{base:'G-M201',root:'G-M406',id:'G-M406',title:'G-M406 · Атлас Y-ДНК'}}
})();

