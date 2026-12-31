(() => {
  const $=id=>document.getElementById(id);
  let entries=structuredClone(window.TZICKYT_CREATIONS||[]),baseline=JSON.stringify(entries),editing='',dirty=false;
  const uploads=new Map();
  const say=s=>{$('status').textContent=s;};
  function options(){
    const select=$('existing');select.replaceChildren(new Option('New entry',''));
    for(const e of entries)select.add(new Option((e.type==='ai'?'AI · ':'Idea · ')+e.title,e.id));
    select.value=editing;
  }
  function open(id){
    const e=entries.find(x=>x.id===id);editing=e?.id||'';
    $('type').value=e?.type||'ai';$('title').value=e?.title||'';
    $('description').value=e?.description||'';$('body').value=e?.body||'';
    $('status-field').value=e?.status||'';$('tags').value=(e?.tags||[]).join(', ');
    $('url').value=e?.url||'';$('image').value='';
    const img=$('cover-preview');img.hidden=!e?.image;if(e?.image){const ext=e.image.split('.').pop(),mime=ext==='jpg'?'jpeg':ext;img.src=uploads.has(e.image)?'data:image/'+mime+';base64,'+uploads.get(e.image):e.image;}else img.removeAttribute('src');
    $('existing').value=editing;
  }
  options();open('');
  $('open').onclick=()=>open($('existing').value);
  $('image').onchange=()=>{
    const f=$('image').files[0];if(!f)return;
    if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>5*1024*1024){$('image').value='';say('Choose a PNG, JPEG or WebP under 5 MB.');return;}
    const reader=new FileReader();reader.onload=()=>{$('cover-preview').src=reader.result;$('cover-preview').hidden=false;};reader.readAsDataURL(f);
  };
  function b64(bytes){let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s);}
  const encode=s=>b64(new TextEncoder().encode(s));
  const decode=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
  $('stage').onclick=async()=>{
    const title=$('title').value.trim(),description=$('description').value.trim(),link=$('url').value.trim();
    if(!title||!description){say('Enter a title and short description.');return;}
    if(link){try{if(new URL(link).protocol!=='https:')throw Error();}catch{say('Use an HTTPS project link.');return;}}
    const id=editing||crypto.randomUUID(),old=entries.find(e=>e.id===id);
    let image=old?.image||'';
    const f=$('image').files[0];
    if(f){
      const ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[f.type];
      if(!ext||f.size>5*1024*1024){say('Choose a supported image under 5 MB.');return;}
      image='media/creations/'+crypto.randomUUID()+'.'+ext;
      uploads.set(image,b64(new Uint8Array(await f.arrayBuffer())));
    }
    const e={id,type:$('type').value,title,description,body:$('body').value.trim(),status:$('status-field').value.trim(),tags:$('tags').value.split(',').map(s=>s.trim()).filter(Boolean),url:link,image};
    const index=entries.findIndex(x=>x.id===id);if(index<0)entries.push(e);else entries[index]=e;
    editing=id;dirty=true;options();open(id);say('Saved to draft. Publish to update the website.');
  };
  $('remove').onclick=()=>{
    if(!editing){say('Open an entry first.');return;}
    if(!confirm('Remove this entry from the draft?'))return;
    entries=entries.filter(e=>e.id!==editing);editing='';dirty=true;options();open('');say('Removed from draft.');
  };
  const api='https://api.github.com/repos/TzickyT/TzickyT.github.io';
  async function request(path,method='GET',body){
    const token=$('token').value.trim();if(!token)throw Error('Enter a GitHub token first.');
    const r=await fetch(api+path,{method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
    if(!r.ok)throw Error('GitHub returned '+r.status+'. Check token permissions or reload if the branch changed.');
    return r.json();
  }
  function parse(s){
    const m=s.match(/window\.TZICKYT_CREATIONS\s*=\s*([\s\S]*?);\s*$/);
    if(!m)throw Error('Unexpected creations file format.');
    const data=JSON.parse(m[1]);if(!Array.isArray(data))throw Error('Invalid creations data.');return data;
  }
  $('reload').onclick=async()=>{
    if(dirty&&!confirm('Discard your unpublished drafts and load GitHub?'))return;
    try{
      const f=await request('/contents/creations-data.js?ref=main');
      entries=parse(decode(f.content));baseline=JSON.stringify(entries);dirty=false;uploads.clear();editing='';options();open('');say('Loaded the latest GitHub entries.');
    }catch(e){say(e.message);}
  };
  $('publish').onclick=async()=>{
    if(!dirty){say('Save an entry to the draft first.');return;}
    if(!confirm('Publish these Creations changes to the main branch?'))return;
    $('publish').disabled=true;
    try{
      say('Checking the latest GitHub version…');
      const ref=await request('/git/ref/heads/main'),head=ref.object.sha;
      const commit=await request('/git/commits/'+head);
      const file=await request('/contents/creations-data.js?ref='+head);
      if(JSON.stringify(parse(decode(file.content)))!==baseline)throw Error('GitHub has newer entries. Load the latest version before publishing.');
      const tree=[{path:'creations-data.js',mode:'100644',type:'blob',content:'// Managed through the Creations editor.\nwindow.TZICKYT_CREATIONS = '+JSON.stringify(entries,null,2)+';\n'}];
      for(const [path,content] of uploads){
        if(!entries.some(e=>e.image===path))continue;
        const blob=await request('/git/blobs','POST',{encoding:'base64',content});
        tree.push({path,mode:'100644',type:'blob',sha:blob.sha});
      }
      const nextTree=await request('/git/trees','POST',{base_tree:commit.tree.sha,tree});
      const next=await request('/git/commits','POST',{message:'Update Creations',tree:nextTree.sha,parents:[head]});
      await request('/git/refs/heads/main','PATCH',{sha:next.sha,force:false});
      baseline=JSON.stringify(entries);dirty=false;uploads.clear();$('token').value='';say('Published. GitHub Pages may take a few minutes to update.');
    }catch(e){say(e.message);}
    finally{$('publish').disabled=false;}
  };
})();
