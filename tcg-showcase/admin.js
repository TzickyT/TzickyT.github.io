(() => {
  const $=id=>document.getElementById(id),op=window.OnePieceCollection,editor=window.OnePieceEditor;
  const pk=window.PokemonCollection,el=window.OnePieceGallery.el,arcs=[...Object.keys(window.ONE_PIECE_ARCS),'Unassigned'];
  let game='pokemon',page=1;
  const size=48,arcSelect=$('admin-arc');
  for(const arc of arcs){const o=el('option',arc);o.value=arc;arcSelect.append(o);}
  function entries(g){return editor.forGroup(g);}
  function owned(g){return game==='pokemon'?pk.chosen(g):entries(g).length>0;}
  function render(){
    const query=$('admin-search').value.trim().toLowerCase(),filter=$('admin-filter').value;
    const arcFilter=game==='onepiece'?arcSelect.value:'all';
    const all=game==='pokemon'?pk.groups:op.catalog();
    const groups=all.filter(g=>{
      const story=game==='onepiece'?[op.arcFor(g,g.versions[0]),...entries(g).map(r=>r.arc)]:[];
      const normalize=value=>String(value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
      const search=game==='onepiece'
        ? [g.name,...story,...g.versions.map(v=>v.id)].map(normalize)
        : [g.name,...g.versions.map(v=>v.name+' '+v.id+' '+(v.set||''))].map(x=>x.toLowerCase());
      const matches=game==='onepiece'
        ? search.some(value=>value.includes(normalize(query)))
        : search.some(value=>value.includes(query));
      return matches&&(filter==='all'||(filter==='owned')===!!owned(g))&&
        (arcFilter==='all'||story.includes(arcFilter));
    });
    const pages=Math.max(1,Math.ceil(groups.length/size));page=Math.min(page,pages);
    const list=$('admin-list');list.replaceChildren();
    for(const g of groups.slice((page-1)*size,page*size)){
      const recs=game==='onepiece'?entries(g):[];
      const v=game==='pokemon'?(pk.chosen(g)||pk.display(g)):(recs.map(r=>op.resolve(r)?.card).find(Boolean)||g.versions[0]);
      const b=el('button');b.type='button';b.className='admin-entry';
      if(v?.image){const img=el('img');img.src=v.image;img.alt='';img.loading='lazy';b.append(img);}
      const info=el('span');info.append(el('strong',g.name),el('small',game==='pokemon'?(owned(g)?'Owned · '+pk.chosen(g).id:'Not owned'):(recs.length?recs.length+' saved cards':'No saved cards')));
      if(game==='onepiece')info.append(el('small',op.arcFor(g,g.versions[0])));
      b.append(info);
      b.onclick=()=>{
        const done=ok=>{render();if(!ok)$('admin-status').textContent='Storage unavailable. Export to keep changes.';};
        if(game==='pokemon')pk.open(g.dex,done);
        else editor.open(g,arcFilter==='all'?null:arcFilter,done);
      };
      list.append(b);
    }
    $('admin-status').textContent=groups.length+' characters · '+all.filter(g=>!!owned(g)).length+' with saved cards';
    $('page').textContent=page+' / '+pages;$('prev').disabled=page===1;$('next').disabled=page===pages;
  }
  function switchGame(next){
    game=next;page=1;$('admin-search').value='';$('admin-filter').value='all';
    $('admin-arc-tools').hidden=game!=='onepiece';arcSelect.value='all';
    const url=new URL(location.href);url.searchParams.set('game',game);history.replaceState(null,'',url);
    document.querySelectorAll('.studio-nav a').forEach(a=>{
      if(a.textContent.trim()==='Pokémon'||a.textContent.trim()==='One Piece'){
        if(a.textContent.trim()===(game==='onepiece'?'One Piece':'Pokémon'))a.setAttribute('aria-current','page');
        else a.removeAttribute('aria-current');
      }
    });
    $('admin-search').placeholder=game==='pokemon'?'Search Pokémon':'Search characters or arcs';
    document.querySelectorAll('[data-game]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.game===game)));
    render();
  }
  document.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>switchGame(b.dataset.game));
  $('admin-search').oninput=$('admin-filter').onchange=arcSelect.onchange=()=>{page=1;render();};
  $('prev').onclick=()=>{page--;render();};$('next').onclick=()=>{page++;render();};
  $('admin-export').onclick=()=>game==='pokemon'?pk.exportSelections():editor.exportFile();
  if(new URLSearchParams(location.search).get('game')==='onepiece')switchGame('onepiece');else render();
})();
