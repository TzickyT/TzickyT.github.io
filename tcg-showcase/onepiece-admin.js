(() => {
  const api=window.OnePieceCollection, groups=api.catalog(), $=id=>document.getElementById(id);
  let selections=api.readDraft() || api.published(), saved={...selections}, current=null, dirty=false;
  const status=message=>{$('status').textContent=message;};
  function list() {
    const query=$('search').value.trim().toLowerCase();
    const visible=groups.filter(g=>g.name.toLowerCase().includes(query));
    $('total').textContent=visible.length+' characters · '+groups.filter(g=>api.chosen(g,selections)).length+' owned';
    const fragment=document.createDocumentFragment();
    for(const g of visible) {
      const button=document.createElement('button');button.type='button';
      button.setAttribute('aria-current',String(current===g));
      const name=document.createElement('span');name.textContent=g.name;button.appendChild(name);
      const meta=document.createElement('small');meta.textContent=api.chosen(g,selections)?'Owned':g.versions.length+' versions';button.appendChild(meta);
      button.addEventListener('click',()=>{current=g;detail();list();});fragment.appendChild(button);
    }
    $('names').replaceChildren(fragment);
  }
  function showVersion() {
    const v=current?.versions.find(x=>x.key===$('version').value) || current?.versions[0];
    if(!v)return;
    $('image').src=v.image;$('image').alt=current.name+' card '+v.id;$('image').hidden=false;
    $('details').textContent=v.id+' · '+(v.set || 'Unknown set')+($('version').value?' · Owned version':' · Preview only');
  }
  function detail() {
    $('name').textContent=current.name;
    const select=$('version');select.disabled=false;select.replaceChildren(new Option('Not owned',''));
    for(const v of current.versions) select.add(new Option(v.id+' · '+(v.set || 'Unknown set')+' · '+v.name,v.key));
    select.value=api.chosen(current,selections)?.key || '';
    showVersion();
  }
  $('version').addEventListener('change',()=>{
    if(!current)return;
    if($('version').value)selections[current.key]=$('version').value;else delete selections[current.key];
    dirty=true;showVersion();list();status('Unsaved changes.');
  });
  $('search').addEventListener('input',list);
  function save() {
    saved={...selections};dirty=false;
    const ok=api.writeDraft(selections);
    if(ok)status('Saved in this browser. Export the selection file to publish.');
    else status('Saved for this session. Export the selection file to keep your changes.');
    return ok;
  }
  $('save').addEventListener('click',save);
  $('published').addEventListener('click',()=>{
    if(!confirm('Replace the current editor selections with the published selections?'))return;
    selections=api.published();dirty=true;
    if(current)detail();list();status('Published selections loaded. Save to keep them in this browser.');
  });
  $('preview').addEventListener('click',e=>{
    const url=new URL('onepiece.html',location.href);
    url.searchParams.set('preview','1');url.hash=encodeURIComponent(JSON.stringify(saved));
    e.currentTarget.href=url.href;
    if(dirty)status('Preview shows your last saved changes.');
  });
  $('export').addEventListener('click',()=>{
    save();
    const content='// One Piece collection selections exported from the local editor.\nwindow.ONE_PIECE_SELECTIONS = '+JSON.stringify(selections,null,2)+';\n';
    const url=URL.createObjectURL(new Blob([content],{type:'text/javascript'}));
    const a=document.createElement('a');a.href=url;a.download='onepiece-owned.js';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    status('Exported onepiece-owned.js. Replace the website file with this download.');
  });
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
  list();
})();
