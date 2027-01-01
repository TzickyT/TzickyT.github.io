(() => {
  const api=window.OnePieceCollection,G=window.OnePieceGallery;
  const {el,button,modal,imageButton}=G,$=id=>document.getElementById(id);
  const records=api.preview().map(api.resolve).filter(Boolean);
  const order=[...Object.keys(window.ONE_PIECE_ARCS),'Unassigned'];
  let view='characters',arc='all',query='',page=1,ownership='all';
  const tools=document.querySelector('#collection .collection-tools');
  $('filters').hidden=true;
  const label=el('label','Browse by '),select=el('select');
  for(const [value,name] of [['characters','Character'],['arcs','Story arc']]){
    const o=el('option',name);o.value=value;select.append(o);
  }
  label.append(select);tools.prepend(label);
  $('q').placeholder='Search characters, cards or arcs';
  $('group-filter').replaceChildren();
  for(const name of ['all',...order]){
    const o=el('option',name==='all'?'All arcs':name);o.value=name;$('group-filter').append(o);
  }
  function gallery(name,items){
    const d=modal(name),grid=el('div');grid.className='op-version-grid';
    for(const r of items){
      const card=el('article');
      card.append(imageButton(r.card),el('strong',r.card.id),el('small',r.arc));grid.append(card);
    }
    d.append(grid);d.showModal();
  }
  function render(){
    const matches=records.filter(r=>(arc==='all'||r.arc===arc)&&
      (r.group.name+' '+r.card.id+' '+r.card.set+' '+r.arc).toLowerCase().includes(query)&&
      (ownership!=='want'));
    let items;
    if(view==='characters'){
      const groups=new Map();
      for(const r of matches){if(!groups.has(r.group.key))groups.set(r.group.key,[]);groups.get(r.group.key).push(r);}
      items=[...groups.values()].sort((a,b)=>a[0].group.name.localeCompare(b[0].group.name));
    }else{
      items=matches.slice().sort((a,b)=>order.indexOf(a.arc)-order.indexOf(b.arc)||a.group.name.localeCompare(b.group.name)).map(r=>[r]);
    }
    const pages=Math.max(1,Math.ceil(items.length/24));page=Math.min(page,pages);
    const grid=$('grid');grid.replaceChildren();grid.classList.remove('is-binder');
    let section=null,last='';
    for(const group of items.slice((page-1)*24,page*24)){
      const r=group[0];
      if(view==='arcs' && last!==r.arc){
        const wrap=el('section');wrap.className='archive-group';
        wrap.append(el('h3',r.arc));section=el('div');section.className='grid';wrap.append(section);grid.append(wrap);last=r.arc;
      }
      if(!section){section=el('div');section.className='grid';grid.append(section);}
      const card=el('article');card.className='c';
      if(view==='characters'){
        const b=button('',()=>gallery(r.group.name,records.filter(x=>x.group.key===r.group.key)));b.className='op-character-choice';
        const img=el('img');img.src=r.card.image;img.alt='';img.loading='lazy';
        b.append(img,el('b',r.group.name),el('small',group.length+' saved card'+(group.length===1?'':'s')));card.append(b);
      }else{
        card.append(imageButton(r.card),
          button(r.group.name,()=>gallery(r.group.name,records.filter(x=>x.group.key===r.group.key))),
          el('small',r.card.id));
      }
      section.append(card);
    }
    if(!items.length)grid.append(el('p','No saved cards match this view.'));
    $('count').textContent=matches.length+' saved cards';
    const prev=button('← Previous',()=>{page--;render();$('collection').scrollIntoView();});
    const next=button('Next →',()=>{page++;render();$('collection').scrollIntoView();});
    prev.disabled=page===1;next.disabled=page===pages;
    $('pages').replaceChildren(prev,el('span','Page '+page+' / '+pages),next);
  }
  select.onchange=()=>{view=select.value;page=1;render();};
  $('q').oninput=e=>{query=e.target.value.trim().toLowerCase();page=1;render();};
  $('group-filter').onchange=e=>{arc=e.target.value;page=1;render();};
  $('filters').onclick=e=>{
    const b=e.target.closest('button[data-filter]');if(!b)return;
    ownership=b.dataset.filter;page=1;
    $('filters').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render();
  };
  render();
})();
