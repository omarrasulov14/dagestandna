(()=>{
 const admin=!!document.getElementById('stage');
 const groups=[
 ['Проект',[['about','О проекте'],['source','Источники'],['method','Как читать данные']]],
 ['Исследования',[['tree','Древо Y-ДНК'],['branches','Ветви SNP'],['str','Маркеры STR'],['stat','FTDNA Stat']]],
 ['География',[['map','3D-карта'],['geo','Сёла'],['societies','Общества'],['palette','Цвета обществ']]],
 ['Данные',[['privacy','Конфиденциальность'],['usage','Использование данных'],['edits','Исправления']]],
 ['Помощь',[['start','С чего начать'],['gloss','Словарь'],['owner','Кабинет владельца'],['top','Наверх']]]];
 const texts={
 about:'Dagestan DNA собирает результаты исследований отцовских линий. В аварском разделе представлены анкеты аварцев и андо-цезских групп, а также записи, отобранные по сёлам и обществам. Проект не определяет этничность по ДНК.',
 source:'Основа раздела — анкеты проекта AWAR-MAARULDNA и уточнения владельца. Сведения о ветвях взяты из FamilyTreeDNA Discover и FTDNA Stat. Источники описаний сёл, фотографий и карт указаны в карточках и на карте.',
 method:'В карточке села один результат считается один раз. В выборках связанных обществ одни и те же образцы могут встречаться повторно. Доли на диаграмме относятся к участникам проекта. Датировка ветви относится к общему предку линии.',
 privacy:'В открытом разделе можно увидеть разрешённые фамилии, тухумы, места, субклады и значения STR. Номера наборов, личные имена и служебные заметки доступны владельцу. Сочетание редкого субклада и села иногда позволяет узнать участника.',
 usage:'Приводя статистику, указывайте проект Dagestan DNA, дату и состав выборки. Проверяйте условия использования карт и фотографий по ссылкам на первоисточники. Не используйте сведения для раскрытия личности участника.',
 edits:'Для исправления запишите название села, общество и обозначение ветви. Передайте их администратору проекта через личный канал связи. Не публикуйте номера наборов и персональные данные в открытых обсуждениях.',
 start:'Откройте «Сёла» или «Общества», введите название в поиске и выберите карточку. Переключайте круги и полоски. Нажмите на сектор, чтобы увидеть его состав. На древе нажмите на SNP, чтобы оставить одну ветвь.',
 gloss:'Y-ДНК передаётся по прямой отцовской линии. Гаплогруппа — крупная линия, субклад — её ветвь. SNP — вариант в определённой позиции ДНК. STR — повторяющийся участок. Тухум — родовое объединение.'};
 const footer=document.createElement('footer');footer.className='dna-end';
 footer.innerHTML='<div class="de-inner"><div class="de-brand"><span class="ddSeal"></span><strong>Dagestan <b>DNA</b></strong><div>Атлас отцовских линий <br>Аварский раздел</div></div>'+groups.map(([label,links])=>'<section><h2>'+label+'</h2>'+links.map(([k,t])=>k==='owner'?'<a target="_top" href="https://dagestan-dna-admin.rasulovomar789656.chatgpt.site/admin">'+t+'</a>':'<button type="button" data-end="'+k+'">'+t+'</button>').join('')+'</section>').join('')+'</div><div class="de-copy">© 2026 Dagestan DNA</div>';
 document.body.append(footer);
 const notes=document.createElement('dialog');notes.className='dna-note';document.body.append(notes);
 footer.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-end]');if(!b)return;
  ev.stopPropagation();const k=b.dataset.end;
  if(k==='top'){window.scrollTo(0,0);return}
  if(texts[k]){
   notes.innerHTML='<form method="dialog"><button aria-label="Закрыть" type="button">×</button></form><h2></h2><p></p>';
   notes.querySelector('h2').textContent=b.textContent;notes.querySelector('p').textContent=texts[k];notes.querySelector('button').onclick=()=>notes.close();notes.showModal();return
  }
  if(admin){window.openSection(k);return}
  if(k==='palette')return showSocietyColors();
  const link=document.querySelector('[data-tab="'+k+'"]');
  if(link)link.click();else {const x=document.createElement('button');x.dataset.tab=k;document.body.append(x);x.click();x.remove()}
  window.scrollTo(0,0)
 });
})();
