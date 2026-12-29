(() => {
  const storageKey='tzickyt.pokemon.collection.v1';
  const names=window.POKEMON_SPECIES_NAMES || {};
  const groups=new Map();
  const originals=[...(window.TCG_POKEMON || []),...(window.TCG_POKEMON_FALLBACK || [])];
  const all=[...originals,...(window.TCG_POKEMON_EXTRA || [])];
  for(const card of all) {
    for(const dex of new Set(card.dex || [])) {
      if(!Number.isInteger(dex)||!names[dex]) continue;
      if(!groups.has(dex)) groups.set(dex,{dex,name:names[dex],versions:[],defaults:[]});
      groups.get(dex).versions.push(card);
    }
  }
  for(const card of originals) {
    const group=groups.get(card.dex?.[0]);
    if(group) group.defaults.push(card);
  }
  const byDate=(a,b)=>(b.date||'').localeCompare(a.date||'') || a.id.localeCompare(b.id);
  for(const group of groups.values()) {
    group.versions.sort(byDate);
    group.defaults.sort((a,b)=>(a.dex.length-b.dex.length) || byDate(a,b));
  }
  let selections={...(window.POKEMON_SELECTIONS || {})};
  try {
    const saved=localStorage.getItem(storageKey);
    if(saved) selections={...JSON.parse(saved)};
    else {
      for(const line of (typeof OWNED==='string'?OWNED:'').split('\n')) {
        const [dex,id]=line.trim().split(/\s+/);
        if(id && groups.get(Number(dex))?.versions.some(v=>v.id.toLowerCase()===id.toLowerCase())) selections[dex]=id.toLowerCase();
      }
    }
  } catch {}
  const chosen=group=>group.versions.find(v=>v.id.toLowerCase()===String(selections[group.dex]||'').toLowerCase()) || null;
  const display=group=>chosen(group) || group.defaults[0] || group.versions[0];
  function choose(dex,id) {
    if(id) selections[dex]=id.toLowerCase(); else delete selections[dex];
    try { localStorage.setItem(storageKey,JSON.stringify(selections)); return true; } catch { return false; }
  }
  function exportSelections() {
    const blob=new Blob(['window.POKEMON_SELECTIONS = '+JSON.stringify(selections,null,2)+';\n'],{type:'text/javascript'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='pokemon-owned.js';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  let dialog,active,selected,callback;
  function open(dex,onChange) {
    active=groups.get(Number(dex)); if(!active)return;
    callback=onChange;selected=chosen(active)?.id || '';
    if(!dialog) {
      dialog=document.createElement('dialog');dialog.className='pokemon-picker';
      dialog.innerHTML='<header><h2></h2><button type="button" class="picker-close" aria-label="Close">×</button></header><p>Choose the card you own to display in your collection.</p><input type="search" aria-label="Filter card versions" placeholder="Search versions or sets"><div class="picker-versions"></div><footer><button type="button" class="picker-clear">Mark not owned</button><button type="button" class="picker-save">Save selection</button></footer>';
      document.body.appendChild(dialog);
      dialog.querySelector('.picker-close').onclick=()=>dialog.close();
      dialog.querySelector('input').oninput=renderVersions;
      dialog.querySelector('.picker-clear').onclick=()=>commit('');
      dialog.querySelector('.picker-save').onclick=()=>commit(selected);
      dialog.querySelector('.picker-versions').onclick=e=>{
        const button=e.target.closest('button[data-id]');if(!button)return;
        selected=button.dataset.id;updatePressed();
      };
    }
    dialog.querySelector('h2').textContent='#'+String(active.dex).padStart(3,'0')+' '+active.name;
    dialog.querySelector('input').value='';renderVersions();dialog.showModal();
  }
  function updatePressed() {
    dialog.querySelectorAll('button[data-id]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===selected)));
    dialog.querySelector('.picker-save').disabled=!selected;
  }
  function renderVersions() {
    const query=dialog.querySelector('input').value.toLowerCase();
    const list=dialog.querySelector('.picker-versions');list.replaceChildren();
    for(const v of [...active.versions].sort((a,b)=>Number(!!b.pickerPriority)-Number(!!a.pickerPriority))) {
      if(!(v.name+' '+v.set+' '+v.id+' '+v.rarity).toLowerCase().includes(query))continue;
      const b=document.createElement('button');b.type='button';b.dataset.id=v.id;
      const img=document.createElement('img');img.src=v.image;img.alt=v.name;img.loading='lazy';
      const title=document.createElement('strong');title.textContent=v.name;
      const info=document.createElement('small');info.textContent=v.set+' · '+v.id+' · '+v.rarity;
      b.append(img,title,info);list.appendChild(b);
    }
    updatePressed();
  }
  function commit(id) {
    const saved=choose(active.dex,id);dialog.close();callback(saved);
  }
  window.PokemonCollection={groups:[...groups.values()].sort((a,b)=>a.dex-b.dex),chosen,display,open,exportSelections};
})();
