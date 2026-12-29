(() => {
  const $ = id => document.getElementById(id);
  const mode = window.TCG_MODE;
  const binderView = () => mode === "pokemon" || (mode === "onepiece" && group === "all");
  let cards = [], page = 1, group = 'all', ownership = 'all', query = '';
  const progress=document.createElement('section');
  progress.className='collection-progress';
  const progressTitle=document.createElement('h3');
  progressTitle.textContent=mode==='pokemon'?'Pokédex progress':'Character collection progress';
  const progressText=document.createElement('p');progressText.setAttribute('aria-live','polite');
  const progressBar=document.createElement('progress');progressBar.setAttribute('aria-label',progressTitle.textContent);
  progress.append(progressTitle,progressText,progressBar);
  document.querySelector('#collection .collection-tools').before(progress);
  function updateProgress(){
    const total=cards.length,owned=cards.filter(c=>c.owned).length;
    const percent=total?Math.round(owned/total*100):0;
    progressText.textContent=owned+' of '+total+' collected · '+percent+'% complete · '+(total-owned)+' remaining';
    progressBar.max=Math.max(1,total);progressBar.value=owned;
  }
  const normalize = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
  const escape = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ownedLines = OWNED.trim().split('\n').map(s=>s.trim()).filter(Boolean);
  const lookup = new Map();
  if (mode === 'onepiece') {
    for (const [arc,names] of Object.entries(window.ONE_PIECE_ARCS)) {
      for (const name of names) if (!lookup.has(normalize(name))) lookup.set(normalize(name),arc);
    }
  }
  function arcFor(name) {
    return lookup.get(normalize(name)) || 'Unassigned';
  }
  function groupName(c) { return mode === 'onepiece' ? c.arc : c.category; }
  function pokemonCard(c) {
    return '<article class="c '+(c.owned?'':'no')+'"><button class="pokemon-card-choice" type="button" data-dex="'+c.dex[0]+'" aria-label="View all versions of '+escape(c.name)+'" title="View all versions"><img loading="lazy" src="'+escape(c.image)+'" alt="'+escape(c.name)+' card"><span class="pokemon-card-heading"><b>'+escape(c.name)+'</b><span>#'+String(c.dex[0]).padStart(3,'0')+'</span></span><span class="pokemon-card-set">'+escape(c.cardSet)+' - '+escape(c.id)+'</span><span class="pokemon-card-status">'+(c.owned?'Owned':'Not owned')+'</span></button></article>';
  }
  function render() {
    updateProgress();
    const filtered = cards.filter(c => (group === 'all' || groupName(c) === group) &&
      (ownership === 'all' || (ownership === 'owned') === c.owned) &&
      (c.name + ' ' + c.set + ' ' + groupName(c) + ' ' + c.id + ' ' + (c.searchText||'')).toLowerCase().includes(query));
    const pageSize = binderView() ? 9 : 48;
    $('grid').classList.toggle('is-binder',binderView());
    const total = Math.max(1, Math.ceil(filtered.length / pageSize));
    page = Math.min(page,total);
    const part = filtered.slice((page-1)*pageSize,page*pageSize);
    const groups = new Map();
    for (const c of part) {
      const key = group === 'all' ? '' : groupName(c);
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(c);
    }
    $('grid').innerHTML = Array.from(groups, ([label,list]) =>
      '<section class="archive-group">'+(group === 'all' ? '' : '<h3>'+escape(label)+'</h3>')+'<div class="grid">'+list.map(c=>mode==='pokemon'?pokemonCard(c):
        '<article class="c '+(c.owned?'':'no')+'"><a href="'+escape(c.large || c.image)+'" target="_blank" rel="noopener" aria-label="View '+escape(c.name)+' card"><img loading="lazy" src="'+escape(c.image)+'" alt="'+escape(c.name)+'"></a><b>'+escape(c.name)+'</b>'+(mode==='pokemon'?'<small>Pokédex #'+String(c.dex[0]).padStart(3,'0')+'</small>':'')+'<small>'+escape(c.set)+' · '+escape(c.id)+'</small><small>'+escape(c.owned?'Owned':'Looking for')+'</small>'+(c.versions?'<small>'+c.versions+' available version'+(c.versions===1?'':'s')+'</small>':'')+'</article>'
      ).join('')+'</div></section>'
    ).join('') || '<p>No matching cards. Try another filter.</p>';
    $('count').textContent = filtered.length+' cards · '+cards.filter(c=>c.owned).length+' marked owned';
    $('pages').innerHTML = '<button data-page="prev" '+(page===1?'disabled':'')+'>← Previous</button><span>'+(binderView()?'Binder page ':'Page ')+page+' / '+total+'</span><button data-page="next" '+(page===total?'disabled':'')+'>Next →</button>';
  }
  function setup() {
    const names = mode === 'onepiece' ? [...Object.keys(window.ONE_PIECE_ARCS),'Unassigned'] : ['Illustration Rare','Special Illustration Rare','Full Art / Ultra Rare','Standard art'];
    const present = new Set(cards.map(groupName));
    $('group-filter').innerHTML = '<option value="all">All '+(mode==='onepiece'?'arcs':'art rarities')+'</option>'+names.filter(n=>present.has(n)).map(n=>'<option>'+escape(n)+'</option>').join('');
    render();
  }
  $('q').addEventListener('input',e=>{query=e.target.value.trim().toLowerCase();page=1;render();});
  $('group-filter').addEventListener('change',e=>{group=e.target.value;page=1;render();});
  $('filters').addEventListener('click',e=>{
    const b=e.target.closest('button[data-filter]'); if(!b)return;
    ownership=b.dataset.filter;page=1;
    $('filters').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    render();
  });
  $('pages').addEventListener('click',e=>{
    const b=e.target.closest('button[data-page]');if(!b||b.disabled)return;
    page+=b.dataset.page==='next'?1:-1;render();$('collection').scrollIntoView();
  });
  if (mode === 'pokemon') {
    const api=window.PokemonCollection;
    const rank = {'Illustration Rare':0,'Special Illustration Rare':1};
    function rebuild() {
      cards=api.groups.map(g=>{
        const c=api.display(g);
        const category=rank[c.rarity]===0?'Illustration Rare':rank[c.rarity]===1?'Special Illustration Rare':g.defaults.includes(c)&&c.rarity!=='Standard art'?'Full Art / Ultra Rare':'Standard art';
        return {...c,name:g.name,owned:!!api.chosen(g),category,versions:g.versions.length,cardSet:c.set,set:c.set+' · '+c.rarity,searchText:g.versions.map(v=>v.name+' '+v.set+' '+v.id).join(' ')};
      });
    }
    rebuild();
    setup();
    $('grid').addEventListener('click',e=>{
      const b=e.target.closest('button[data-dex]');if(!b)return;
      api.open(b.dataset.dex,saved=>{
        rebuild();render();
        if(!saved) $('count').textContent+=' · Browser storage unavailable. Export to keep changes.';
        $('grid').querySelector('[data-dex="'+b.dataset.dex+'"]')?.focus({preventScroll:true});
      });
    });
    $('export-pokemon').addEventListener('click',api.exportSelections);
  } else {
    const api=window.OnePieceCollection, selections=api.preview();
    const order=[...Object.keys(window.ONE_PIECE_ARCS),'Unassigned'];
    cards=api.catalog().map(g=>{
      const selected=api.chosen(g,selections), v=selected || g.versions[0];
      const id=v.id.toUpperCase(), override=window.ONE_PIECE_CARD_ARCS[id];
      const arc=Object.hasOwn(window.ONE_PIECE_ARCS,override)?override:arcFor(g.name);
      return {id,name:g.name,arc,set:v.set || '',image:v.image,large:v.image,owned:!!selected,versions:g.versions.length};
    }).sort((a,b)=>order.indexOf(a.arc)-order.indexOf(b.arc)||a.name.localeCompare(b.name));
    setup();
  }
})();
