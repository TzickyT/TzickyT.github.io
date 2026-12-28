(() => {
  const clean = name => String(name || '').replace(/\s*\([^)]*\)/g,'').trim();
  const key = name => clean(name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
  const versionKey = card => card.id.toUpperCase()+'|'+card.image.split('/').pop();
  function catalog() {
    const groups = new Map();
    for (const card of window.TCG_ONE_PIECE || []) {
      if (!card.name || !card.id || !card.image) continue;
      for (const name of clean(card.name).split(/\s+&\s+/)) {
        const id=key(name);
        if (!id) continue;
        if (!groups.has(id)) groups.set(id,{key:id,name,versions:[]});
        const group=groups.get(id), version={...card,key:versionKey(card)};
        if (!group.versions.some(v=>v.key===version.key)) group.versions.push(version);
      }
    }
    return [...groups.values()].map(g=>({...g,versions:g.versions.sort((a,b)=>a.id.localeCompare(b.id)||a.key.localeCompare(b.key))}))
      .sort((a,b)=>a.name.localeCompare(b.name));
  }
  const storageKey='tzickyt.onepiece.collection.v1';
  function readDraft() {
    try { return JSON.parse(localStorage.getItem(storageKey)) || null; }
    catch { return null; }
  }
  function writeDraft(value) {
    try { localStorage.setItem(storageKey,JSON.stringify(value)); return true; }
    catch { return false; }
  }
  function published() { return {...(window.ONE_PIECE_SELECTIONS || {})}; }
  function preview() {
    if(new URLSearchParams(location.search).get('preview')!=='1') return published();
    try { if(location.hash) return JSON.parse(decodeURIComponent(location.hash.slice(1))); } catch {}
    return readDraft() || published();
  }
  function chosen(group, selections) {
    return group.versions.find(v=>v.key===selections[group.key]) || null;
  }
  window.OnePieceCollection={clean,key,versionKey,catalog,readDraft,writeDraft,published,preview,chosen};
})();
