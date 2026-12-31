(() => {
  const header=document.querySelector('.site-chrome-header'),toggle=document.querySelector('.creation-menu-toggle');
  if(header&&toggle){
    const close=()=>{header.classList.remove('is-open');toggle.setAttribute('aria-expanded','false');};
    toggle.addEventListener('click',()=>{const open=header.classList.toggle('is-open');toggle.setAttribute('aria-expanded',String(open));});
    header.querySelector('nav').addEventListener('click',e=>{if(e.target.closest('a'))close();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('is-open')){close();toggle.focus();}});
    matchMedia('(min-width: 1101px)').addEventListener('change',close);
  }
  const entries=Array.isArray(window.TZICKYT_CREATIONS)?window.TZICKYT_CREATIONS:[];
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
  function url(value){try{const u=new URL(value);return u.protocol==='https:'?u.href:'';}catch{return '';}}
  function image(value){return typeof value==='string' && (/^media\/creations\/[a-zA-Z0-9._/-]+$/.test(value)||url(value))?value:'';}
  function card(item,featured){
    const node=el('article',null,'creation-card'+(featured?' featured':'')+(item.type==='idea'?' idea-card':''));
    const src=image(item.image);
    if(src){const img=el('img',null,'creation-art');img.src=src;img.alt='';img.loading=featured?'eager':'lazy';node.append(img);}
    const copy=el('div',null,'creation-copy');
    copy.append(el('span',item.type==='ai'?'AI-assisted game':'Original idea','creation-tag'),el('h3',item.title),el('p',item.description));
    const tags=el('div',null,'creation-tags');
    for(const t of [item.status,...(Array.isArray(item.tags)?item.tags:[])].filter(Boolean))tags.append(el('span',t,'creation-tag'));
    if(tags.childElementCount)copy.append(tags);
    if(item.body){const details=el('details');details.append(el('summary',item.type==='ai'?'Project details':'Read the idea'),el('p',item.body,'full-text'));copy.append(details);}
    const href=url(item.url);
    if(href){const a=el('a',item.type==='ai'&&new URL(href).hostname.endsWith('.itch.io')?'View on itch.io ↗':'Open project ↗','creation-link');a.href=href;a.target='_blank';a.rel='noopener noreferrer';copy.append(a);}
    node.append(copy);return node;
  }
  for(const [type,id] of [['ai','ai-list'],['idea','ideas-list']]){
    const host=document.getElementById(id);
    const list=entries.filter(e=>e&&e.type===type&&typeof e.title==='string'&&e.title.trim());
    if(!list.length){const empty=el('article',null,'creation-empty');empty.append(el('h3',type==='idea'?'Ideas coming soon':'No AI games yet'),el('p',type==='idea'?'Original game concepts will appear here as I share them.':'AI-assisted projects will appear here.'));host.append(empty);}
    else list.forEach((item,i)=>host.append(card(item,type==='ai'&&i===0)));
  }
})();
