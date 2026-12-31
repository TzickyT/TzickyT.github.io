(() => {
  const d=JSON.parse(document.getElementById('deck-data').textContent);
  const app=document.getElementById('deck-app');
  document.title=d[1]+' | TzickyT';
  const key=n=>n.split(' //')[0].toLowerCase();
  const cards=d[4].split(/\r?\n/).map(l=>l.trim().match(/^(\d+)x?\s+(.+?)(\s+\([A-Za-z0-9]+\).*)?$/)).filter(Boolean).map(m=>({q:+m[1],n:m[2]}));
  const cache=Object.fromEntries((window.MAGIC_CARD_DATA||[]).map(([k,c])=>[k,{...c,image_uris:{normal:c.image,small:c.small}}]));
  const art=deck=>{
    const a=deck[3]||'';
    if(a.startsWith('commander-video/'))return '../'+a;
    if(a.startsWith('https://'))return a;
    if(a)return 'https://assets.moxfield.net/cards/card-'+encodeURIComponent(a)+'-art_crop.jpg';
    const c=cache[key(deck[2])]||{};
    return c.image_uris?.art_crop||'';
  };
  function show(){
    window.renderMagicDeck(app,d,cards,cache,{key,art,about:{}});
    const back=app.querySelector('.deck-back');if(back)back.href='../mtg.html';
    if(d[6]?.media){
      const video=document.createElement('video');video.src='../commander-video/'+d[6].media+'.mp4';
      video.poster='../commander-video/'+d[6].media+'.jpg';video.controls=true;video.playsInline=true;
      video.preload='metadata';video.style.cssText='display:block;width:min(100%,1040px);max-height:360px;margin:16px auto;border-radius:12px';
      app.prepend(video);
    }
  }
  show();
  (async()=>{
    const missing=[...new Set([d[2],...cards.map(c=>c.n)].map(key))].filter(n=>!cache[n]);
    for(let i=0;i<missing.length;i+=75){
      if(i)await new Promise(r=>setTimeout(r,150));
      try{
        const r=await fetch('https://api.scryfall.com/cards/collection',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifiers:missing.slice(i,i+75).map(name=>({name}))})});
        if(!r.ok)continue;
        const data=await r.json();
        for(const c of data.data||[]){
          const face=c.card_faces?.[0], images=c.image_uris||face?.image_uris;
          cache[key(c.name)]={...c,image_uris:images};
          if(face?.name)cache[key(face.name)]=cache[key(c.name)];
        }
      }catch{}
    }
    if(missing.length)show();
  })();
})();
