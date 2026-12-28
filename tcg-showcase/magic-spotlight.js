(() => {
  const cards=[
    ['Sylvan Library','Mark Poole','sylvan-library.jpg','https://scryfall.com/card/dmr/441'],
    ['Rhystic Study','Serena Malyon','rhystic-study.jpg','https://scryfall.com/card/wot/25'],
    ['Demonic Tutor','Douglas Shuler','demonic-tutor.jpg','https://scryfall.com/card/lea/104'],
    ["Jeska's Will",'Izzy','jeskas-will.jpg','https://scryfall.com/card/cmr/668'],
    ['Swords to Plowshares','Nagano','swords-plowshares.jpg','https://scryfall.com/card/sta/73'],
    ['Sol Ring','Mark Poole','sol-ring.jpg','https://scryfall.com/card/cmm/703']
  ];
  const app=document.getElementById('app');
  if(!app)return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let hero=null,index=0,timer;
  function select(i) {
    if(!hero)return;
    index=i;
    hero.querySelectorAll('.spotlight-layer').forEach((el,j)=>el.classList.toggle('active',i===j));
    const credit=hero.querySelector('.spotlight-credit');
    credit.textContent=cards[i][0]+' · Art by '+cards[i][1];credit.href=cards[i][3];
  }
  function schedule() {
    clearInterval(timer);
    if(hero&&!document.hidden&&!motion.matches) timer=setInterval(()=>select((index+1)%cards.length),150000);
  }
  function mount() {
    const next=app.querySelector('.magic-spotlight');
    if(next===hero)return;
    clearInterval(timer);hero=next;
    if(!hero)return;
    const layers=hero.querySelector('.spotlight-layers');
    for(const card of cards) {
      const layer=document.createElement('div');layer.className='spotlight-layer';
      layer.style.backgroundImage='url("tcg-art/'+card[2]+'")';layers.appendChild(layer);
    }
    select(index);schedule();
  }
  new MutationObserver(mount).observe(app,{childList:true});
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change',schedule);
  mount();
})();
