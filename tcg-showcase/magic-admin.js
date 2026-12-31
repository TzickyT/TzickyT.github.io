(() => {
  const $=id=>document.getElementById(id);
  const status=s=>{$('status').textContent=s;};
  const base=window.MAGIC_BASE_DECKS||[], custom=window.MAGIC_CUSTOM_DECKS||[];
  const library=new Map(base.map(d=>[d[0],d]));
  custom.forEach(d=>library.set(d[0],d));
  for(const d of library.values()){
    const o=document.createElement('option');o.value=d[0];o.textContent=d[1];$('existing').append(o);
  }
  let editing=null, objectUrl='', videoBytes=null, posterBytes=null;
  const moxId=s=>{try{const u=new URL(s);return u.protocol==='https:' && /^(www\.)?moxfield\.com$/i.test(u.hostname) ? (u.pathname.match(/^\/decks\/([A-Za-z0-9_-]+)\/?$/)||[])[1]||'' : '';}catch{return '';}};
  const canonical=id=>'https://www.moxfield.com/decks/'+id;
  function clearVideo(){
    if(objectUrl)URL.revokeObjectURL(objectUrl);
    objectUrl='';videoBytes=null;posterBytes=null;
    $('preview').removeAttribute('src');$('preview').hidden=true;$('video').value='';
  }
  $('load').onclick=()=>{
    clearVideo();const d=library.get($('existing').value);editing=d||null;
    $('name').value=d?.[1]||'';$('commander').value=d?.[2]||'';
    $('url').value=d?(d[6]?.moxfield||canonical(d[0])):'';
    $('about').value=d?.[5]||'';$('cards').value=d?.[4]||'';$('art').value=d?.[3]||'';
    status(d?'Editing '+d[1]+'. Import again to refresh its cards.':'Creating a new deck.');
  };
  $('import').onclick=async()=>{
    const id=moxId($('url').value.trim());if(!id){status('Enter a valid HTTPS Moxfield deck URL.');return;}
    $('import').disabled=true;status('Reading public Moxfield deck…');
    try{
      const r=await fetch('https://api2.moxfield.com/v3/decks/all/'+encodeURIComponent(id),{signal:AbortSignal.timeout(20000)});
      if(!r.ok)throw Error('Moxfield returned '+r.status);
      const data=await r.json();
      const boards=data.boards||data;
      const entries=b=>Object.entries(b?.cards||b||{}).map(([name,v])=>({name:v?.card?.name||v?.name||name,q:Number(v?.quantity||1)})).filter(c=>c.name && c.q>0);
      const commanders=entries(boards.commanders), main=entries(boards.mainboard);
      if(!data.name||!commanders.length||!main.length)throw Error('Deck data was incomplete');
      $('name').value=data.name;$('commander').value=commanders[0].name;
      $('cards').value=[...commanders.slice(1),...main].map(c=>c.q+' '+c.name).join('\n');
      if(!editing && library.has(id))editing=library.get(id);
      status('Imported '+data.name+'. Review before publishing.');
    }catch(e){status('Could not import from Moxfield. Browser access may be blocked or the deck may be private. Paste the Moxfield text export and enter the name and commander manually.');}
    finally{$('import').disabled=false;}
  };
  function toBase64(bytes){
    let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));
    return btoa(s);
  }
  function decode64(s){return new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));}
  $('video').onchange=async()=>{
    const file=$('video').files[0];if(!file)return;
    if(!/\.mp4$/i.test(file.name)||file.size>20*1024*1024){clearVideo();status('Choose an MP4 under 20 MB.');return;}
    if(objectUrl)URL.revokeObjectURL(objectUrl);
    videoBytes=null;posterBytes=null;objectUrl=URL.createObjectURL(file);
    const v=$('preview');v.hidden=false;v.src=objectUrl;
    $('publish').disabled=true;
    try{
      await new Promise((resolve,reject)=>{v.onloadedmetadata=resolve;v.onerror=reject;});
      if(!Number.isFinite(v.duration)||Math.abs(v.duration-4)>0.5)throw Error('Please provide a four-second video (3.5–4.5 seconds).');
      await new Promise((resolve,reject)=>{v.onseeked=resolve;v.onerror=reject;v.currentTime=Math.min(.15,v.duration/2);});
      const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;
      c.getContext('2d').drawImage(v,0,0);
      const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));
      if(!blob)throw Error('Could not create thumbnail.');
      videoBytes=new Uint8Array(await file.arrayBuffer());posterBytes=new Uint8Array(await blob.arrayBuffer());
      status('Video and thumbnail ready.');
    }catch(e){clearVideo();status(e.message||'Could not read the video.');}
    finally{$('publish').disabled=false;}
  };
  function details(){
    const mid=moxId($('url').value.trim()), name=$('name').value.trim(), commander=$('commander').value.trim(), cards=$('cards').value.trim();
    if(!mid||!name||!commander||!cards)throw Error('Enter a valid Moxfield URL, name, commander and card list.');
    if(cards.split(/\r?\n/).some(l=>l.trim()&&!/^\d+x?\s+\S/.test(l.trim())))throw Error('Each card line needs a quantity and a name.');
    const id=editing?.[0]||mid;
    if(!/^[A-Za-z0-9_-]+$/.test(id))throw Error('Invalid deck identifier.');
    const meta={...(editing?.[6]||{}),moxfield:canonical(mid),page:'decks/'+id+'.html'};
    if(videoBytes)meta.media='custom-'+id.toLowerCase();
    const art=videoBytes?'commander-video/'+meta.media+'.jpg':$('art').value.trim();
    if(art && !/^(https:\/\/[^\s]+|[A-Za-z0-9_-]+|commander-video\/[a-z0-9_-]+\.jpg)$/.test(art))throw Error('Use an HTTPS artwork URL or an existing art code.');
    return [id,name,commander,art,cards,$('about').value.trim(),meta];
  }
  $('check').onclick=()=>{try{const d=details();status('Ready: '+d[1]+' · '+d[2]+' · '+d[6].page);}catch(e){status(e.message);}};
  const pageHtml=d=>{
    const json=JSON.stringify(d).replace(/</g,'\\u003c');
    return '<!doctype html><html lang="en"><head><link rel="icon" type="image/png" sizes="32x32" href="../../media/tz-favicon.png"><link rel="icon" type="image/x-icon" href="../../media/tz-favicon.ico"><link rel="apple-touch-icon" href="../../media/tz-icon.png"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Magic deck | TzickyT</title><link rel="stylesheet" href="../../site-chrome.css"><link rel="stylesheet" href="../tcg-cinematic.css"><link rel="stylesheet" href="../site-theme.css"><link rel="stylesheet" href="../magic-deck-view.css"></head><body class="tcg"><nav class="sitebar"><div class="archive-brand"><a class="brand" href="../../index.html#bio"><img class="archive-nav-logo" src="../../media/tzickyt-logo.webp" alt="TzickyT"></a></div><div class="site-links"><a href="../mtg.html">Magic</a><a href="../../index.html#bio">Bio</a></div></nav><main id="deck-app"></main><footer class="site-footer">©2027 by TzickyT.</footer><script type="application/json" id="deck-data">'+json+'</script><script src="../magic-card-data.js"></script><script src="../magic-deck-view.js"></script><script src="../magic-published-page.js"></script></body></html>';
  };
  $('publish').onclick=async()=>{
    let d;try{d=details();}catch(e){status(e.message);return;}
    const token=$('token').value.trim();if(!token){status('Enter your GitHub token.');return;}
    if(!confirm('Publish '+d[1]+' to the main branch of TzickyT.github.io?'))return;
    $('publish').disabled=true;$('result').hidden=true;
    const api='https://api.github.com/repos/TzickyT/TzickyT.github.io';
    async function request(path,method='GET',body){
      const r=await fetch(api+path,{method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
      if(!r.ok)throw Error('GitHub '+r.status+' on '+path+'. '+(r.status===409||r.status===422?'The branch may have changed. Reload the editor and retry.':'Check token permissions and repository access.'));
      return r.json();
    }
    try{
      status('Reading the latest GitHub version…');
      const ref=await request('/git/ref/heads/main'), head=ref.object.sha;
      const commit=await request('/git/commits/'+head);
      const file=await request('/contents/tcg-showcase/magic-custom-decks.js?ref='+head);
      const source=decode64(file.content);
      const match=source.match(/^\s*window\.MAGIC_CUSTOM_DECKS\s*=\s*([\s\S]*?);\s*$/);
      if(!match)throw Error('The deck library format was unexpected. Nothing was published.');
      const latest=JSON.parse(match[1]);
      if(!Array.isArray(latest))throw Error('Invalid deck library.');
      const idx=latest.findIndex(x=>x[0]===d[0]);
      if(idx>=0&&!editing)throw Error('This deck already exists. Open it from the existing deck list first.');
      if(idx>=0)latest[idx]=d;else latest.push(d);
      const tree=[
        {path:'tcg-showcase/magic-custom-decks.js',mode:'100644',type:'blob',content:'window.MAGIC_CUSTOM_DECKS = '+JSON.stringify(latest,null,2)+';\n'},
        {path:'tcg-showcase/'+d[6].page,mode:'100644',type:'blob',content:pageHtml(d)}
      ];
      if(videoBytes){
        status('Uploading preview video and thumbnail…');
        for(const [ext,bytes] of [['mp4',videoBytes],['jpg',posterBytes]]){
          const blob=await request('/git/blobs','POST',{encoding:'base64',content:toBase64(bytes)});
          tree.push({path:'tcg-showcase/commander-video/'+d[6].media+'.'+ext,mode:'100644',type:'blob',sha:blob.sha});
        }
      }
      const nextTree=await request('/git/trees','POST',{base_tree:commit.tree.sha,tree});
      const next=await request('/git/commits','POST',{message:(editing?'Update':'Add')+' Magic deck: '+d[1],tree:nextTree.sha,parents:[head]});
      await request('/git/refs/heads/main','PATCH',{sha:next.sha,force:false});
      $('token').value='';editing=d;clearVideo();library.set(d[0],d);
      const existingOption=[...$('existing').options].find(o=>o.value===d[0]);
      if(existingOption)existingOption.textContent=d[1];else{const o=document.createElement('option');o.value=d[0];o.textContent=d[1];$('existing').append(o);}
      $('existing').value=d[0];status('Published to GitHub. GitHub Pages may take a few minutes to deploy.');
      $('result').href=d[6].page;$('result').hidden=false;
    }catch(e){status(e.message||'Publishing failed.');}
    finally{$('publish').disabled=false;}
  };
})();
