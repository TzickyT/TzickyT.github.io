(() => {
  const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n;};
  function button(label,fn){const b=el('button',label);b.type='button';b.onclick=fn;return b;}
  function modal(title,cls='op-gallery-dialog') {
    const d=el('dialog');d.className=cls;
    const h=el('header'),heading=el('h2',title);
    h.append(heading,button('Close',()=>d.close()));d.append(h);
    document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});
    return d;
  }
  function preview(card) {
    const d=modal(card.name+' · '+card.id,'op-gallery-dialog op-image-dialog');
    const img=el('img');img.src=card.image;img.alt=card.name+' '+card.id;d.append(img);
    d.showModal();
  }
  function imageButton(card) {
    const b=button('',()=>preview(card));b.className='op-image-button';
    b.setAttribute('aria-label','View full image of '+card.name+' '+card.id);
    const img=el('img');img.src=card.image;img.alt=card.name+' '+card.id;img.loading='lazy';b.append(img);
    return b;
  }
  window.OnePieceGallery={el,button,modal,preview,imageButton};
})();
