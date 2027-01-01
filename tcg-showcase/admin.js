(() => {
  const $=id=>document.getElementById(id),op=window.OnePieceCollection,pk=window.PokemonCollection;
  const oneGroups=op.catalog();
  const arcs=window.ONE_PIECE_ARCS||{}, overrides=window.ONE_PIECE_CARD_ARCS||{};
  const arcLookup=new Map();
  const normalizeArcName=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
  for(const [arc,names] of Object.entries(arcs)){
    for(const name of names){const key=normalizeArcName(name);if(!arcLookup.has(key))arcLookup.set(key,arc);}
  }
  function arcFor(g){
    const card=op.chosen(g,selections)||g.versions[0];
    const override=overrides[String(card?.id||'').toUpperCase()];
    return Object.hasOwn(arcs,override)?override:arcLookup.get(normalizeArcName(g.name))||'Unassigned';
  }
  let game='pokemon',page=1,current=null,selected='',selections=op.readDraft()||op.published();
  const dialog=$('op-dialog'),size=48;
  function node(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
  function owned(g){return game==='pokemon'?pk.chosen(g):op.chosen(g,selections);}
  const arcSelect=$('admin-arc');
  for(const arc of [...Object.keys(arcs),'Unassigned']){
    const option=node('option',arc);option.value=arc;arcSelect.append(option);
  }
  arcSelect.onchange=()=>{page=1;render();};
  function render(){
    const query=$('admin-search').value.trim().toLowerCase(),filter=$('admin-filter').value;
    const arcFilter=game==='onepiece'?arcSelect.value:'all';
    const groups=(game==='pokemon'?pk.groups:oneGroups).filter(g=>{
      const arc=game==='onepiece'?arcFor(g):'';
      const searchable=g.name+' '+g.versions.map(v=>v.name+' '+v.id+' '+(v.set||'')).join(' ')+' '+arc;
      return searchable.toLowerCase().includes(query)&&(filter==='all'||(filter==='owned')===!!owned(g))&&(arcFilter==='all'||arcFilter===arc);
    });
    const pages=Math.max(1,Math.ceil(groups.length/size));page=Math.min(page,pages);
    const list=$('admin-list');list.replaceChildren();
    for(const g of groups.slice((page-1)*size,page*size)){
      const card=owned(g),v=card || (game==='pokemon'?pk.display(g):g.versions[0]);
      const b=node('button');b.type='button';b.className='admin-entry';
      if(v?.image){const img=node('img');img.src=v.image;img.alt='';img.loading='lazy';b.append(img);}
      const info=node('span');info.append(node('strong',g.name),node('small',card?'Owned · '+card.id:'Not owned'));if(game==='onepiece')info.append(node('small',arcFor(g)));b.append(info);
      b.onclick=()=>{
        if(game==='pokemon')pk.open(g.dex,saved=>{render();$('admin-status').textContent=saved?'Selection saved in this browser.':'Browser storage unavailable. Export to keep changes.';});
        else {current=g;selected=card?.key||'';$('op-title').textContent=g.name;$('op-search').value='';versions();dialog.showModal();}
      };list.append(b);
    }
    $('admin-status').textContent=groups.length+' entries · '+(game==='pokemon'?pk.groups:oneGroups).filter(g=>!!owned(g)).length+' owned';
    $('page').textContent=page+' / '+pages;$('prev').disabled=page===1;$('next').disabled=page===pages;
  }
  function versions(){
    const q=$('op-search').value.toLowerCase(),list=$('op-versions');list.replaceChildren();
    for(const v of current.versions){
      if(!(v.name+' '+v.id+' '+v.set).toLowerCase().includes(q))continue;
      const b=node('button');b.type='button';b.dataset.key=v.key;b.setAttribute('aria-pressed',String(selected===v.key));
      const img=node('img');img.src=v.image;img.alt='';img.loading='lazy';b.append(img,node('strong',v.id),node('small',v.set||''));
      b.onclick=()=>{selected=v.key;$('op-save').disabled=false;list.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.key===selected)));};list.append(b);
    }
    $('op-save').disabled=!selected;
  }
  function saveOne(key){
    if(key)selections[current.key]=key;else delete selections[current.key];
    const saved=op.writeDraft(selections);dialog.close();render();
    if(!saved)$('admin-status').textContent='Browser storage unavailable. Export to keep changes.';
  }
  $('op-close').onclick=()=>dialog.close();$('op-clear').onclick=()=>saveOne('');$('op-save').onclick=()=>saveOne(selected);
  $('op-search').oninput=versions;
  document.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>{
    game=b.dataset.game;page=1;$('admin-search').value='';$('admin-filter').value='all';
    $('admin-arc-tools').hidden=game!=='onepiece';arcSelect.value='all';
    const url=new URL(location.href);url.searchParams.set('game',game);history.replaceState(null,'',url);
    document.querySelectorAll('.studio-nav a').forEach(a=>{
      if(a.textContent.trim()==='Pokémon'||a.textContent.trim()==='One Piece'){
        const active=a.textContent.trim()===(game==='onepiece'?'One Piece':'Pokémon');
        if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
      }
    });
    $('admin-search').placeholder=game==='pokemon'?'Search Pokémon':'Search characters or arcs';
    document.querySelectorAll('[data-game]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render();
  });
  $('admin-search').oninput=$('admin-filter').onchange=()=>{page=1;render();};
  $('prev').onclick=()=>{page--;render();};$('next').onclick=()=>{page++;render();};
  $('admin-export').onclick=()=>{
    if(game==='pokemon'){pk.exportSelections();return;}
    const url=URL.createObjectURL(new Blob(['window.ONE_PIECE_SELECTIONS = '+JSON.stringify(selections,null,2)+';\n'],{type:'text/javascript'}));
    const a=node('a');a.href=url;a.download='onepiece-owned.js';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const initialGame=new URLSearchParams(location.search).get('game');
  if(initialGame==='onepiece'){
    document.querySelector('[data-game="onepiece"]').click();
  }else render();
})();
