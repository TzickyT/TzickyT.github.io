(() => {
  const el=(tag,cls,text)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text!==undefined)node.textContent=text;
    return node;
  };
  const image=(src,alt,cls)=>{
    const img=el('img',cls);img.src=src;img.alt=alt;return img;
  };
  function render(app,deck,cards,cache,helpers) {
    const {key,art}=helpers;
    const info=name=>cache[key(name)] || {};
    // Gallery images must be complete card faces, never artwork crops.
    const cardFace=url=>typeof url==='string' && /^https:\/\/api\.scryfall\.com\/cards\/[a-z0-9]+\/[a-z0-9]+\?format=image&version=normal$/i.test(url) ? url : typeof url==='string' && /^https:\/\/cards\.scryfall\.io\/(?:normal|small|large)\/front\//i.test(url)
      ? url.replace(/\/(?:small|large)\/front\//,'/normal/front/') : '';
    const cardInfo=name=>{
      const c=info(name);
      const face=cardFace(c.image_uris?.normal) || cardFace(c.image_uris?.small);
      return {...c,name:name || c.name,image:face,small:face};
    };
    const commander=cardInfo(deck[2]);
    const view=el('div','magic-deck-view');
    const banner=el('header','deck-showcase');
    const bg=art(deck);
    if(bg)banner.appendChild(image(bg,'','deck-showcase-art'));
    const intro=el('div','deck-showcase-text');
    const back=el('a','deck-back','← All decks');back.href='#';intro.appendChild(back);
    intro.appendChild(el('span','section-kicker','Magic / Commander'));
    intro.appendChild(el('h1','',deck[1]));
    intro.appendChild(el('p','',deck[5] || helpers.about[deck[2]] || ''));
    const meta=el('div','deck-meta');
    const count=cards.reduce((sum,c)=>sum+c.q,0)+(cards.some(c=>key(c.n)===key(deck[2]))?0:1);
    meta.append(el('span','',count+' cards'),el('span','','Commander'));
    const external=el('a','deck-external','View on Moxfield ↗');
    external.href=deck[6]?.moxfield||('https://moxfield.com/decks/'+encodeURIComponent(deck[0]));
    external.target='_blank';external.rel='noopener';meta.appendChild(external);
    intro.appendChild(meta);banner.appendChild(intro);view.appendChild(banner);
    const section=el('section','deck-gallery');
    const heading=el('div','deck-gallery-heading');
    const headingText=el('div','');
    headingText.append(el('span','section-kicker','Deck contents'),el('h2','','Card gallery'));
    const controls=el('div','deck-gallery-controls');
    const toggle=el('div','deck-view-toggle');
    const grid=el('button','','Images'),list=el('button','','List');
    grid.type=list.type='button';grid.setAttribute('aria-pressed','true');list.setAttribute('aria-pressed','false');
    toggle.append(grid,list);controls.append(toggle);heading.append(headingText,controls);
    section.appendChild(heading);
    const layout=el('div','deck-gallery-layout');
    const preview=el('aside','deck-preview');
    preview.setAttribute('aria-label','Selected card preview');
    const previewBody=el('div','deck-preview-body');preview.appendChild(previewBody);
    const groupsNode=el('div','deck-groups');
    const status=el('p','deck-results');status.setAttribute('aria-live','polite');
    groupsNode.appendChild(status);
    const groups=el('div','deck-group-list');groupsNode.appendChild(groups);
    layout.append(preview,groupsNode);section.appendChild(layout);view.appendChild(section);
    const dialog=el('dialog','deck-card-dialog');
    const dialogBody=el('div','deck-dialog-body');
    const close=el('button','deck-dialog-close','Close');close.type='button';close.onclick=()=>dialog.close();
    dialog.append(close,dialogBody);view.appendChild(dialog);
    let selected=deck[2],listMode=false;
    function previewContent(container,name){
      const c=cardInfo(name);container.replaceChildren();
      container.appendChild(el('span','section-kicker',name===deck[2]?'Commander':'Card preview'));
      if(c.image)container.appendChild(image(c.image,name,'deck-preview-image'));
      else container.appendChild(el('div','deck-image-missing',name));
      container.appendChild(el('h3','',name));
      if(c.type_line)container.appendChild(el('p','deck-preview-type',c.type_line));
      if(c.original_name)container.appendChild(el('p','deck-preview-type','Magic name: '+c.original_name));
      if(c.uri){
        const link=el('a','deck-card-link','Card details ↗');
        link.href=c.uri;link.target='_blank';link.rel='noopener';container.appendChild(link);
      }
    }
    function select(name){
      selected=name;previewContent(previewBody,name);
      groups.querySelectorAll('button[data-card]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.card===name)));
    }
    const typeOrder=['Commander','Planeswalker','Creature','Artifact','Enchantment','Instant','Sorcery','Battle','Land','Unclassified'];
    function category(name){
      const type=(info(name).type_line || '').split(' — ')[0];
      return typeOrder.find(t=>t!=='Commander' && t!=='Unclassified' && type.includes(t)) || 'Unclassified';
    }
    const grouped=new Map();
    grouped.set('Commander',[{q:1,n:deck[2]}]);
    let commanderRemoved=false;
    for(let c of cards){
      if(!commanderRemoved && key(c.n)===key(deck[2])){
        commanderRemoved=true;
        if(c.q<=1)continue;
        c={...c,q:c.q-1};
      }
      const group=category(c.n);
      if(!grouped.has(group))grouped.set(group,[]);
      grouped.get(group).push(c);
    }
    function renderGroups(){
      groups.replaceChildren();
      let total=0;
      for(const type of typeOrder){
        const cards=(grouped.get(type)||[]).slice().sort((a,b)=>a.n.localeCompare(b.n));
        if(!cards.length)continue;
        const count=cards.reduce((sum,c)=>sum+c.q,0);total+=count;
        const group=el('section','deck-card-group');
        group.style.setProperty('--group-columns',Math.min(cards.length,7));
        group.style.setProperty('--tablet-columns',Math.min(cards.length,5));
        group.style.setProperty('--phone-columns',Math.min(cards.length,3));
        const plural={Commander:'Commander',Sorcery:'Sorceries',Unclassified:'Unclassified cards'};
        const title=el('h3','',plural[type] || type+'s');
        title.appendChild(el('span','deck-group-count',String(count)));group.appendChild(title);
        if(type==='Unclassified')group.appendChild(el('p','deck-results','Card type is unavailable in the local catalog.'));
        const grid=el('div','deck-card-grid');
        for(const c of cards){
          const data=cardInfo(c.n);
          const b=el('button','deck-card-tile');b.type='button';b.dataset.card=c.n;
          b.setAttribute('aria-pressed',String(selected===c.n));
          if(data.small || data.image){
            const img=image(data.small || data.image,'','deck-tile-image');img.loading='lazy';b.appendChild(img);
          } else b.appendChild(el('span','deck-image-missing','Card image unavailable'));
          const label=el('span','deck-tile-label');
          label.append(el('span','deck-quantity',String(c.q)),el('span','',c.n));b.appendChild(label);
          b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')select(c.n);});
          b.addEventListener('focus',()=>select(c.n));
          b.addEventListener('click',()=>{
            select(c.n);
            if(window.matchMedia('(max-width:900px)').matches){
              previewContent(dialogBody,c.n);dialog.showModal();
            }
          });
          grid.appendChild(b);
        }
        group.appendChild(grid);groups.appendChild(group);
      }
      status.textContent=total+' cards';
      groups.classList.toggle('is-list',listMode);
    }
    function mode(asList){
      listMode=asList;grid.setAttribute('aria-pressed',String(!asList));list.setAttribute('aria-pressed',String(asList));
      groups.classList.toggle('is-list',asList);
    }
    grid.onclick=()=>mode(false);list.onclick=()=>mode(true);
    app.replaceChildren(view);select(deck[2]);renderGroups();
    window.scrollTo(0,0);
  }
  window.renderMagicDeck=render;
})();
