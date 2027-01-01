(() => {
  const sections = [
    ['apbCharacters','APB characters','Edit your San Paro characters.'],
    ['bdoCharacters','Black Desert','Edit your Black Desert characters.'],
    ['streamers','Promoted streamers','Manage featured creator profiles.'],
    ['games','Games','Update game details and covers.'],
    ['posts','Blog','Manage blog posts.'],
    ['gallery','Gallery','Update gallery images.']
  ];
  const editors = [
    ['Pokémon','Manage Pokémon cards.','tcg-showcase/admin.html'],
    ['One Piece','Manage One Piece cards.','tcg-showcase/admin.html?game=onepiece'],
    ['Magic decks','Create and update Magic decks.','tcg-showcase/magic-admin.html'],
    ['Creations','Manage creations and ideas.','creations-admin.html']
  ];
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="7" y="5" width="13" height="17" rx="2"/><path d="M4 17V4a2 2 0 0 1 2-2h10"/></svg>';
  function nav(root,key) {
    const host = document.getElementById('tz-admin-header-nav');
    if (!host) return;
    host.hidden = false;
    host.innerHTML = '<nav class="tz-admin-nav" aria-label="Admin sections">'+
      [['home','Dashboard'],...sections].map(([id,title])=>
        '<button type="button" data-t="'+id+'"'+(key===id?' class="is-current" aria-current="page"':'')+'>'+esc(title)+'</button>'
      ).join('')+'<button type="button" data-out="1">Log out</button></nav>';
    host.onclick = e => {
      const b=e.target.closest('button');
      if (!b) return;
      const proxy=document.createElement('button');
      proxy.type='button'; proxy.hidden=true;
      if (b.dataset.out) proxy.dataset.out='1';
      else if (b.dataset.t) proxy.dataset.t=b.dataset.t;
      else return;
      root.append(proxy); proxy.click(); proxy.remove();
    };
  }
  function clearNavigation() {
    const host=document.getElementById('tz-admin-header-nav');
    if(host){host.hidden=true;host.replaceChildren();host.onclick=null;}
  }
  function home(root) {
    nav(root,'home');
    const card = (tag,attr,title,desc) => '<'+tag+' class="tz-admin-card" '+attr+'><span class="tz-admin-icon">'+icon+'</span><span class="tz-admin-card-text"><strong>'+esc(title)+'</strong><small>'+esc(desc)+'</small></span><span class="tz-admin-arrow" aria-hidden="true">›</span></'+tag+'>';
    root.innerHTML='<div class="tz-admin-home"><header class="tz-admin-greeting"><div><span class="tz-admin-eyebrow">Creator dashboard</span><h2>Admin dashboard</h2><p>Choose an editor to manage your site.</p></div></header><div class="tz-admin-grid">'+
      editors.map(([title,desc,href])=>card('a','href="'+href+'"',title,desc)).join('')+
      sections.map(([id,title,desc])=>card('button','type="button" data-t="'+id+'"',title,desc)).join('')+
      '</div><div id="tz-backup-slot"></div></div>';
  }
  function editor(root,key) {
    nav(root,key);
    const first=root.querySelector('.atabs');if(first)first.remove();
    const title=sections.find(s=>s[0]===key)?.[1]||'Editor';
    root.insertAdjacentHTML('afterbegin','<div class="tz-admin-editor-head"><button type="button" data-t="home">← Dashboard</button><h2>'+esc(title)+'</h2></div>');
  }
  window.TzickyAdminDashboard={home,editor,clearNavigation};
  window.addEventListener('hashchange',()=>{if(location.hash!=='#admin')clearNavigation();});
})();
