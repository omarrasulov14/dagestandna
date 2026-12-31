'use strict';
// GitHub Pages serves the interface. Only the released snapshot comes from the reader service.
let SAMPLE_COUNTS, SNP_TREE;
(async () => {
  const origin='https://dagestan-dna-atlas.rasulovomar789656.chatgpt.site';
  const notice=document.getElementById('bootError');
  const retry=document.getElementById('dnaRetry');
  retry.onclick=()=>location.reload();
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),30000);
  try {
    const r=await fetch(origin+'/api/atlas.json',{credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal});
    if(!r.ok)throw Error('load');
    const data=validateAtlas(await r.json());
    clearTimeout(timer);
    SAMPLE_COUNTS=data.samples;SNP_TREE=data.tree;
    for(const v of Object.values(SAMPLE_COUNTS.villages)){
      if(v.photo?.startsWith('/photos/'))v.photo=origin+v.photo;
    }
    document.getElementById('dnaLoad').textContent='Готовим древо и карту…';
    const sources=document.currentScript?.dataset.modules || document.getElementById('dnaLoader').dataset.modules;
    const scripts=sources.split(' ').map(name=>new Promise((resolve,reject)=>{
      const s=document.createElement('script');
      s.src='assets/'+name+'.js?v=87society1';s.async=false;s.onload=resolve;s.onerror=reject;
      document.head.appendChild(s);
    }));
    await Promise.all(scripts);
    if(document.getElementById('bootError'))throw Error('startup');
    document.dispatchEvent(new Event('dna:ready'));
    document.documentElement.dataset.release=String(data.rev);
  } catch(e) {
    clearTimeout(timer);
    if(!notice.isConnected){document.getElementById('main').replaceChildren(notice,retry)}
    notice.textContent='Не удалось загрузить актуальный выпуск. Проверьте подключение и повторите попытку.';
    retry.hidden=false;
  }
})();
