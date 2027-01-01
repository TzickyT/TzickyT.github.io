(() => {
  const api=window.OnePieceCollection,G=window.OnePieceGallery;
  const {el,button,modal,imageButton}=G;
  let records=api.readDraft() || api.published();
  const arcs=[...Object.keys(window.ONE_PIECE_ARCS),'Unassigned'];
  const forGroup=g=>records.filter(r=>api.key(r.character)===g.key && api.resolve(r));
  function persist(){return api.writeDraft(records);}
  function place(g,v,preferred,existing,done) {
    const d=modal('Save '+g.name+' · '+v.id);
    const img=el('img');img.src=v.image;img.alt=g.name+' '+v.id;img.className='op-save-image';
    const label=el('label','Story arc '),select=el('select');
    for(const arc of arcs){const o=el('option',arc);o.value=arc;select.append(o);}
    select.value=arcs.includes(preferred)?preferred:api.arcFor(g,v);
    label.append(select);
    const confirm=button('Save to '+select.value,()=>{
      const arc=select.value;
      if(existing){existing.arc=arc;}
      else if(!records.some(r=>api.key(r.character)===g.key && r.card===v.key && r.arc===arc))
        records.push({character:g.key,card:v.key,arc});
      const saved=persist();d.close();done(saved);
    });
    select.onchange=()=>{confirm.textContent='Save to '+select.value;};
    d.append(img,label,confirm);d.showModal();
  }
  function open(g,preferred,done) {
    const d=modal(g.name),saved=el('section'),search=el('input'),grid=el('div');
    search.type='search';search.placeholder='Search card versions';search.setAttribute('aria-label','Search card versions');
    grid.className='op-version-grid';
    function refresh(){
      saved.replaceChildren();saved.append(el('h3','Your saved cards'));
      const entries=forGroup(g);
      if(!entries.length)saved.append(el('p','No cards saved for this character yet.'));
      for(const r of entries){
        const v=api.resolve(r).card,row=el('div');row.className='op-saved-row';
        row.append(imageButton(v),el('span',v.id+' · '+r.arc),
          button('Change arc',()=>place(g,v,r.arc,r,ok=>{refresh();done(ok);})),
          button('Remove',()=>{records=records.filter(x=>x!==r);const ok=persist();refresh();done(ok);}));
        saved.append(row);
      }
      versions();
    }
    function versions(){
      grid.replaceChildren();
      const q=search.value.trim().toLowerCase();
      for(const v of g.versions){
        if(!(v.name+' '+v.id+' '+(v.set||'')).toLowerCase().includes(q))continue;
        const card=el('article');
        card.append(imageButton(v),el('strong',v.id),el('small',v.set||''),
          button('Choose arc & save',()=>place(g,v,preferred,null,ok=>{refresh();done(ok);})));
        grid.append(card);
      }
      if(!grid.children.length)grid.append(el('p','No matching versions.'));
    }
    search.oninput=versions;d.append(saved,el('h3','Available card versions'),search,grid);
    refresh();d.showModal();
  }
  function exportFile(){api.exportSelections(records);}
  window.OnePieceEditor={open,records:()=>records,forGroup,exportFile};
})();
