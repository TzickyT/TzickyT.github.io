(() => {
  const list=document.getElementById("sponsor-list");
  function safeLink(value){try{const u=new URL(value);return u.protocol==="https:"?u.href:"";}catch{return "";}}
  function el(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
  const sponsors=(window.TZICKYT_SPONSORS||[]).filter(s=>s && typeof s.name==="string" && s.name.trim());
  if(!sponsors.length){
    const empty=el("article",null,"sponsor-card sponsor-empty");
    empty.append(el("h3","Partnerships"),el("p","Sponsor announcements will appear here."));
    const contact=el("a","Contact for partnerships");contact.href="index.html#contact";empty.append(contact);list.append(empty);return;
  }
  for(const s of sponsors){
    const card=el("article",null,"sponsor-card");
    if(typeof s.logo==="string" && (s.logo.startsWith("media/")||s.logo.startsWith("https://"))){
      const img=el("img");img.src=s.logo;img.alt=s.name+" logo";img.loading="lazy";card.append(img);
    }
    card.append(el("h3",s.name));
    if(s.description)card.append(el("p",s.description));
    const url=safeLink(s.url);if(url){const a=el("a","Visit sponsor ↗");a.href=url;a.target="_blank";a.rel="noopener noreferrer";card.append(a);}
    list.append(card);
  }
})();
