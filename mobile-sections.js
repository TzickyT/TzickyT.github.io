(() => {
  const icons={
    Twitch:['#b68aff','M3 2h17v13l-5 5h-5l-3 3v-3H3z M6 5v12h4v3l3-3h3l3-3V5z M10 8h2v5h-2z M15 8h2v5h-2z'],
    YouTube:['#ff5964','M22 7c-.3-2-2-3-4-3H6C3 4 2 5 2 8v8c0 3 2 4 4 4h12c3 0 4-2 4-4z M10 8l6 4-6 4z'],
    Kick:['#69e64d','M3 3h7v7h3V7h3V3h6v7h-3v3h-4v3h4v3h3v3h-7v-4h-3v-3H9v7H3z']
  };
  function scan(){
    document.querySelectorAll('#p-promote .spotlight-platform, #p-promote .card-platforms a').forEach(a=>{
      if(a.classList.contains('has-mobile-platform')) return;
      const name=a.querySelector('img')?.alt;
      if(!icons[name]) return;
      const [color,path]=icons[name];
      const label=document.createElement('span');
      label.className='mobile-platform-label';
      label.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="'+color+'" fill-rule="evenodd" d="'+path+'"/></svg>';
      label.append(document.createTextNode(name));
      a.append(label);
      a.classList.add('has-mobile-platform');
    });
  }
  scan();
  const promote=document.getElementById('p-promote');
  if(promote) new MutationObserver(scan).observe(promote,{childList:true,subtree:true});
})();

// Place the existing controls after the cards, keeping their event handlers.
(() => {
  const grid = document.getElementById('pgrid');
  const page = document.getElementById('ptxt');
  const controls = page?.closest('.chips');
  if (!grid || !controls) return;
  controls.classList.add('promote-pagination');
  controls.setAttribute('role','navigation');
  controls.setAttribute('aria-label','Streamer pages');
  grid.after(controls);
})();
