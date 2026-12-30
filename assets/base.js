'use strict';
const $=i=>document.getElementById(i),main=$('main'),dlg=$('modal'),q=$('q'),N=D.N,R=D.rows,P=D.places,G=D.G,keys=Object.keys(N),root=D.cfg.root,base=D.cfg.base;
const e=t=>String(t??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]));
const number=x=>x==null?'—':Number(x).toLocaleString('ru-RU').replace(/^(\d)(\d{3})$/,'$1 $2');
const sorted=(a,b)=>a.localeCompare(b,'ru',{numeric:true}),uniq=x=>[...new Set(x)],group=(list,f)=>{let o=new Map;for(let r of list){let k=f(r);if(!o.has(k))o.set(k,[]);o.get(k).push(r)}return Array.from(o).sort((a,b)=>b[1].length-a[1].length||sorted(a[0],b[0]))};
const norm=x=>GeoPicker.fold(x).toLowerCase().replace(/ё/g,'е').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\s—–‑_\-.,'’→/()№]+/g,' ').trim();
const link=(url,txt)=>/^https?:\/\//i.test(url)?`<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(txt)}</a>`:'';
const tr=(a,b,c)=>`<button class="${c||''}" ${a}>${b}</button>`, btn=(act,arg,label,cls='')=>tr(`data-${act}="${e(arg)}"`,label,cls);
const svg=(d,w=19)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const icons={tree:'M4 10h4V5h8M8 10v9h8M8 12h8 M17 3h4v4h-4z M17 10h4v4h-4zM17 17h4v4h-4z',map:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20',str:'M3 19V9m5 10V4m5 15v-7m5 7V6M3 22h18',family:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',branches:'M5 8v8m0-4h5q8 0 8-5M10 12q8 0 8 5M3 5a2 2 0 1 1 4 0 2 2 0 1 1-4 0M16 5a2 2 0 1 1 4 0 2 2 0 1 1-4 0M16 19a2 2 0 1 1 4 0 2 2 0 1 1-4 0M3 19a2 2 0 1 1 4 0 2 2 0 1 1-4 0',vertical:'M10 2h4v4h-4zM12 6v5M4 16v-5h16v5M12 11v5M2 16h4v4H2zM10 16h4v4h-4zM18 16h4v4h-4z'};
const B=new Map(R.map(r=>[r.j,r]));
const seq=h=>{let a=[];while(h&&N[h]){a.unshift(h);h=N[h].p}return a},lca=(a,b)=>a.path.filter((h,i)=>h===b.path[i]).at(-1);
const age=h=>N[h]?.age==null?'Без даты':number(N[h].age)+' '+years(N[h].age),date=y=>y==null?'Нет даты':number(Math.abs(y))+(y<0?' г. до н. э.':' г. н. э.'),interval=h=>N[h].int.map(date).join(' — ')||'Нет интервала';
const members=h=>R.filter(r=>r.path.includes(h)),hbtn=(h,label=h)=>`<button data-node="${h}" class="chip" style="color:${N[h].dark};background:${N[h].light}">${e(label)}</button>`,hinfo=h=>btn('info',h,'О ветви','quiet');
let tab='tree',branch=N[root].cnt?root:base,mode='all',vertical=false,zoom=1,selected=0,highlight='',filterClick=true,query='',active=R,showAllV=false,treeCols=3,topic='all',scope='subset',originMode=false,worldMode=false;
function sheet(t,s){dlg.classList.remove('villageDrawer');dlg.classList.remove('record');$('modalTitle').textContent=t;$('body').innerHTML=s;if(!dlg.open)dlg.showModal();dlg.scrollTop=0;hideTip()}
function closeSheet(){if(dlg.open)dlg.close()}
function toast(t){$('toast').hidden=false;$('toast').textContent=t;clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').hidden=true,3200)}
function hideTip(){$('hint').hidden=true}
function tip(txt,x,y){const el=$('hint');el.innerHTML=txt;el.hidden=false;el.style.left=Math.max(5,Math.min(innerWidth-el.offsetWidth-7,x+12))+'px';el.style.top=Math.max(6,Math.min(innerHeight-el.offsetHeight-7,y+16))+'px'}
function empty(msg='Ничего не найдено'){return `<div class="empty"><h2>${e(msg)}</h2>${tr('data-reset','Сбросить фильтры','primary')}</div>`}
function years(n){return n%100>=11&&n%100<=14?'лет':n%10===1?'год':n%10>=2&&n%10<=4?'года':'лет'}
function dated(h){const v=N[h];return `<div class="dateBox"><div class="eyebrow">Общий предок ветви · ${h}</div><b>${v.age==null?'Возраст не опубликован':'≈ '+age(h)+' назад'}</b>${v.age==null?'':`<div>${date(v.year)}</div><p>Интервал &nbsp; ${interval(h)}</p>`}</div>`}
function pathList(h){return `<details><summary>Путь по дереву · ${seq(h).length} узлов</summary>${seq(h).map(x=>btn('info',x,`<b>${x}</b><span>${age(x)}</span>`,'pathrow')).join('')}</details>`}
