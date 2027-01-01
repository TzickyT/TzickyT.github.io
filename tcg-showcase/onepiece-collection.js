(() => {
  const clean = name => String(name || '').replace(/\s*\([^)]*\)/g,'')
    .replace(/\s+-\s*[A-Z]{1,5}\d{0,3}-\d{2,4}\s*$/i,'').trim();
  const rawKey = name => clean(name).toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
  const aliases = {monkeydluffy:'Monkey D. Luffy',luffytarou:'Monkey D. Luffy',luffy:'Monkey D. Luffy',zoro:'Roronoa Zoro',robin:'Nico Robin',
    chopper:'Tony Tony Chopper',law:'Trafalgar Law',kid:'Eustass Kid',
    blackbeard:'Marshall D. Teach',morgan:'Axe-Hand Morgan'};
  const canonical = name => aliases[rawKey(name)] || clean(name);
  const key = name => rawKey(canonical(name));
  const versionKey = card => card.id.toUpperCase()+'|'+card.image.split('/').pop();
  let groups;
  function catalog() {
    if(groups) return groups;
    const map=new Map();
    for(const card of window.TCG_ONE_PIECE || []) {
      if(!card.name || !card.id || !card.image) continue;
      for(const name of clean(card.name).split(/\s+&\s+/)) {
        const id=key(name);
        if(!id) continue;
        if(!map.has(id)) map.set(id,{key:id,name:canonical(name),versions:[]});
        const group=map.get(id), version={...card,key:versionKey(card)};
        if(!group.versions.some(v=>v.key===version.key)) group.versions.push(version);
      }
    }
    groups=[...map.values()].map(g=>({...g,versions:g.versions.sort((a,b)=>a.id.localeCompare(b.id)||a.key.localeCompare(b.key))}))
      .sort((a,b)=>a.name.localeCompare(b.name));
    return groups;
  }
  const storageKey='tzickyt.onepiece.collection.v2';
  const arcFor=(g,v)=>window.OnePieceArcs.arcFor(g.name,v?.id);
  function migrate(old) {
    const result=[];
    for(const [oldKey,cardKey] of Object.entries(old || {})) {
      const g=catalog().find(x=>x.key===key(oldKey) || x.versions.some(v=>v.key===cardKey));
      const v=g?.versions.find(x=>x.key===cardKey);
      if(v) result.push({character:g.key,card:v.key,arc:arcFor(g,v)});
    }
    return result;
  }
  function published() {
    return Array.isArray(window.ONE_PIECE_RECORDS) ? window.ONE_PIECE_RECORDS : migrate(window.ONE_PIECE_SELECTIONS);
  }
  function readDraft() {
    try {
      const v2=localStorage.getItem(storageKey);
      if(v2!==null) {const r=JSON.parse(v2);if(Array.isArray(r))return r;}
      const v1=localStorage.getItem('tzickyt.onepiece.collection.v1');
      return v1!==null ? migrate(JSON.parse(v1)) : null;
    } catch {return null;}
  }
  function writeDraft(records) {
    try {localStorage.setItem(storageKey,JSON.stringify(records));return true;} catch {return false;}
  }
  function preview() {
    if(new URLSearchParams(location.search).get('preview')!=='1') return published();
    try {if(location.hash){const value=JSON.parse(decodeURIComponent(location.hash.slice(1)));if(Array.isArray(value))return value;}} catch {}
    return readDraft() || published();
  }
  function resolve(record) {
    const group=catalog().find(g=>g.key===key(record.character));
    const card=group?.versions.find(v=>v.key===record.card);
    return group && card ? {group,card,arc:record.arc || arcFor(group,card)} : null;
  }
  function exportSelections(records) {
    const blob=new Blob(['window.ONE_PIECE_RECORDS = '+JSON.stringify(records,null,2)+';\n'],
      {type:'text/javascript'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='onepiece-owned.js';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  window.OnePieceCollection={clean,key,versionKey,catalog,arcFor,published,readDraft,writeDraft,preview,resolve,exportSelections};
})();

