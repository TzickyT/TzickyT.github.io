(() => {
  const $=id=>document.getElementById(id),op=window.OnePieceCollection,pk=window.PokemonCollection;
  const oneGroups=op.catalog();
  let game='pokemon',page=1,current=null,selected='',selections=op.readDraft()||op.published();
  const dialog=$('op-dialog'),size=48;
  function node(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
  function owned(g){return game==='pokemon'?pk.chosen(g):op.chosen(g,selections);}
  function render(){
    const query=$('admin-search').value.trim().toLowerCase(),filter=$('admin-filter').value;
    const groups=(game==='pokemon'?pk.groups:oneGroups).filter(g=>(g.name+' '+g.versions.map(v=>v.name+' '+v.id+' '+(v.set||'')).join(' ')).toLowerCase().includes(query)&&(filter==='all'||(filter==='owned')===!!owned(g)));
    const pages=Math.max(1,Math.ceil(groups.length/size));page=Math.min(page,pages);
    const list=$('admin-list');list.replaceChildren();
    for(const g of groups.slice((page-1)*size,page*size)){
      const card=owned(g),v=card || (game==='pokemon'?pk.display(g):g.versions[0]);
      const b=node('button');b.type='button';b.className='admin-entry';
      if(v?.image){const img=node('img');img.src=v.image;img.alt='';img.loading='lazy';b.append(img);}
      const info=node('span');info.append(node('strong',g.name),node('small',card?'Owned · '+card.id:'Not owned'));b.append(info);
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
    $('admin-search').placeholder=game==='pokemon'?'Search Pokémon':'Search characters';
    document.querySelectorAll('[data-game]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render();
  });
  $('admin-search').oninput=$('admin-filter').onchange=()=>{page=1;render();};
  $('prev').onclick=()=>{page--;render();};$('next').onclick=()=>{page++;render();};
  $('admin-export').onclick=()=>{
    if(game==='pokemon'){pk.exportSelections();return;}
    const url=URL.createObjectURL(new Blob(['window.ONE_PIECE_SELECTIONS = '+JSON.stringify(selections,null,2)+';\n'],{type:'text/javascript'}));
    const a=node('a');a.href=url;a.download='onepiece-owned.js';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  render();
})();
