(() => {
  const sections=[
    ['tcg','Card collections','Manage your Pokémon and One Piece cards.','<rect x="7" y="5" width="13" height="17" rx="2"/><path d="M4 17V4a2 2 0 0 1 2-2h10"/>'],
    ['apbCharacters','APB characters','Update your San Paro characters and stories.','<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>'],
    ['bdoCharacters','Black Desert','Edit your Black Desert character gallery.','<path d="m12 2 8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6z"/><path d="m8 12 3 3 5-6"/>'],
    ['streamers','Promoted streamers','Manage featured creators and their profiles.','<rect x="3" y="5" width="18" height="13" rx="2"/><path d="m9 9 5 3-5 3zM8 22h8"/>'],
    ['games','Games','Update your games, descriptions and covers.','<path d="M7 8h10c3 0 5 3 5 8 0 4-3 5-5 2l-2-2H9l-2 2c-2 3-5 2-5-2 0-5 2-8 5-8zM7 11v4m-2-2h4m7-1h1m2 3h1"/>'],
    ['posts','Blog','Write and manage your blog posts.','<path d="M4 20h16M6 16l1-5L17 2l4 4-10 9z"/>'],
    ['gallery','Gallery','Update the images displayed in your gallery.','<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="2"/><path d="m4 18 5-5 3 3 4-6 5 7"/>']
  ];
  function icon(path) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
  }
  function navigation(key) {
    const labels=['TCG','APB','Black Desert','Streamers','Games','Blog','Gallery'];
    return '<nav class="tz-admin-nav" aria-label="Admin sections">'+sections.map(([id],i)=>
      '<button type="button" data-t="'+id+'"'+(id===key?' class="is-current" aria-current="page"':'')+'>'+labels[i]+'</button>'
    ).join('')+'<button type="button" class="tz-admin-logout" data-out="1">Log out</button></nav>';
  }
  function mountNavigation(root,key) {
    const host=document.getElementById('tz-admin-header-nav');
    if(!host)return;
    host.innerHTML=navigation(key);host.hidden=false;
    host.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      const proxy=document.createElement('button');proxy.type='button';proxy.hidden=true;
      if(b.dataset.out)proxy.dataset.out='1';else if(b.dataset.t)proxy.dataset.t=b.dataset.t;else return;
      root.appendChild(proxy);proxy.click();
    };
  }
  function clearNavigation() {
    const host=document.getElementById('tz-admin-header-nav');
    if(host){host.hidden=true;host.replaceChildren();host.onclick=null;}
  }
  window.addEventListener('hashchange',()=>{if(location.hash!=='#admin')clearNavigation();});
  function home(root) {
    mountNavigation(root,'home');
    root.innerHTML='<div class="tz-admin-home"><header class="tz-admin-greeting"><div><span class="tz-admin-eyebrow">Creator dashboard</span><h2>Oh hi Tzicky! You logged in.</h2><p>What shall we update today?</p></div></header>'+
      '<div class="tz-admin-grid">'+sections.map(([key,title,desc,path])=>
        '<button type="button" class="tz-admin-card" data-t="'+key+'"><span class="tz-admin-icon">'+icon(path)+'</span><span class="tz-admin-card-text"><strong>'+title+'</strong><small>'+desc+'</small></span><span class="tz-admin-arrow" aria-hidden="true">›</span></button>').join('')+
      '</div><div id="tz-backup-slot"></div></div>';
  }
  function editor(root,key) {
    mountNavigation(root,key);
    const first=root.querySelector('.atabs');if(first)first.remove();
    const title=sections.find(s=>s[0]===key)?.[1]||'Editor';
    root.insertAdjacentHTML('afterbegin','<div class="tz-admin-editor-head"><button type="button" data-t="home">← Dashboard</button><h2>'+title+'</h2></div>');
  }
  window.TzickyAdminDashboard={home,editor,clearNavigation};
})();
