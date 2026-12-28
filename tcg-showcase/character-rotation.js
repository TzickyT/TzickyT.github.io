(() => {
  const sets = {
    onepiece: [
      ['Luffy','Captain','luffy-hero.webp','#e34c45'],
      ['Nami','Navigator','nami-hero.png','#f4a54b'],
      ['Zoro','Swordsman','zoro-hero.webp','#64bd82'],
      ['Sanji','Cook','sanji-hero.webp','#eec66b'],
      ['Chopper','Doctor','chopper-hero.webp','#ef8db8'],
      ['Robin','Archaeologist','robin-hero.webp','#b69cf1']
    ],
    pokemon: [
      ['Tauros','Normal','tauros.png','#c9a477'],
      ['Pikachu','Electric','pikachu.png','#ffda54'],
      ['Charizard','Fire','charizard.png','#f17c42'],
      ['Meowscarada','Grass / Dark','meowscarada.png','#67bc80'],
      ['Tinkaton','Fairy / Steel','tinkaton.png','#e990bc'],
      ['Dragapult','Dragon / Ghost','dragapult.png','#8f9cf5']
    ]
  };
  const hero=document.querySelector('.character-showcase');
  if(!hero)return;
  const cards=sets[hero.dataset.characterSet];
  if(!cards)return;
  const layers=hero.querySelector('.character-layers');
  const caption=hero.querySelector('.character-caption');
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let index=0,timer;
  for(const [, ,file] of cards) {
    const img=document.createElement('img');
    img.className='character-layer';img.src='tcg-art/'+file;img.alt='';
    layers.appendChild(img);
  }
  function select(i) {
    index=i;
    const [name,type,,color]=cards[i];
    hero.style.setProperty('--character-glow',color);
    layers.querySelectorAll('img').forEach((el,j)=>el.classList.toggle('active',i===j));
    caption.textContent=name+' · '+type;
  }
  function schedule() {
    clearInterval(timer);
    if(!document.hidden&&!motion.matches) timer=setInterval(()=>select((index+1)%cards.length),150000);
  }
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change',schedule);
  select(0);schedule();
})();
