(() => {
  'use strict';
  const api = window.TZ_API;
  const collections = ['streamers','games','posts','gallery'];
  const prefix = 'tzickyt.';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const table = Uint32Array.from({length:256}, (_, n) => {
    let c=n; for(let k=0;k<8;k++) c=c&1 ? 0xedb88320^(c>>>1) : c>>>1; return c>>>0;
  });
  function crc(bytes) {
    let c=0xffffffff;
    for(const b of bytes) c=table[(c^b)&255]^(c>>>8);
    return (c^0xffffffff)>>>0;
  }
  async function blobCrc(blob) {
    let c=0xffffffff;
    for(let i=0;i<blob.size;i+=1048576) {
      const bytes=new Uint8Array(await blob.slice(i,i+1048576).arrayBuffer());
      for(const b of bytes) c=table[(c^b)&255]^(c>>>8);
    }
    return (c^0xffffffff)>>>0;
  }
  // Store entries without recompressing the GitHub archive.
  async function zip(entries) {
    const parts=[], central=[]; let offset=0, size=0;
    for(const [name, blob] of entries) {
      if(offset+blob.size>0xffffffff-65536) throw Error('Backup exceeds the ZIP size limit.');
      const n=enc.encode(name);
      const sum=await blobCrc(blob), h=new Uint8Array(30+n.length), v=new DataView(h.buffer);
      v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);
      v.setUint32(14,sum,true);v.setUint32(18,blob.size,true);v.setUint32(22,blob.size,true);
      v.setUint16(26,n.length,true);h.set(n,30);
      const d=new Uint8Array(46+n.length), w=new DataView(d.buffer);
      w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);
      w.setUint32(16,sum,true);w.setUint32(20,blob.size,true);w.setUint32(24,blob.size,true);
      w.setUint16(28,n.length,true);w.setUint32(42,offset,true);d.set(n,46);
      parts.push(h,blob);central.push(d);offset+=h.length+blob.size;size+=d.length;
    }
    const end=new Uint8Array(22), v=new DataView(end.buffer);
    v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);
    v.setUint32(12,size,true);v.setUint32(16,offset,true);
    return new Blob([...parts,...central,end],{type:'application/zip'});
  }
  async function readZip(file) {
    const entries=new Map();let p=0;
    while(p+30<=file.size) {
      const v=new DataView(await file.slice(p,p+30).arrayBuffer());
      if(v.getUint32(0,true)!==0x04034b50) break;
      const flags=v.getUint16(6,true), method=v.getUint16(8,true), size=v.getUint32(18,true);
      const nl=v.getUint16(26,true), el=v.getUint16(28,true), start=p+30+nl+el;
      if(flags || method || start+size>file.size) throw Error('Unsupported or damaged backup ZIP.');
      const name=dec.decode(await file.slice(p+30,p+30+nl).arrayBuffer()), data=file.slice(start,start+size);
      if(name==='admin-data.json' && await blobCrc(data)!==v.getUint32(14,true)) throw Error('Backup integrity check failed.');
      entries.set(name,data);p=start+size;
    }
    return entries;
  }
  function token() {try{return sessionStorage.getItem('tzt')||'';}catch{return '';}}
  async function request(method,path,body) {
    const r=await fetch(api+path,{method,cache:'no-store',headers:{Authorization:'Bearer '+token(),'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
    if(!r.ok) throw Error('Worker request failed ('+r.status+'). Log in again if needed.');
    return r.json();
  }
  function drafts() {
    const out={};
    for(let i=0;i<localStorage.length;i++) {
      const key=localStorage.key(i);
      if(key && key.startsWith(prefix)) out[key]=localStorage.getItem(key);
    }
    return out;
  }
  const imagePattern=/https:\/\/tzickyt-sync\.tzickyt\.workers\.dev\/img\/[a-zA-Z0-9-]+/g;
  function imageUrls(data) {return [...new Set(JSON.stringify(data).match(imagePattern)||[])];}
  async function dataUrl(blob) {
    return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob);});
  }
  function download(blob,name) {
    const u=URL.createObjectURL(blob), a=document.createElement('a');a.href=u;a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(u),60000);
  }
  async function backup(full, status) {
    status.textContent='Reading saved content…';
    const data=await request('GET','/data'), local=drafts(), images={};
    for(const url of imageUrls(data)) {
      const r=await fetch(url,{cache:'no-store'});
      if(!r.ok) throw Error('Could not back up an uploaded image.');
      images[url]=await dataUrl(await r.blob());
    }
    const snapshot={format:'tzickyt-backup',version:1,created:new Date().toISOString(),data,local,images};
    const entries=[['admin-data.json',new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'})]];
    if(full) {
      status.textContent='Downloading published GitHub files. This may take a while…';
      const r=await fetch(api+'/backup-site',{cache:'no-store',headers:{Authorization:'Bearer '+token()}});
      if(!r.ok) throw Error('GitHub archive unavailable. Deploy the updated Cloudflare Worker or choose admin data only.');
      const archive=await r.blob();
      const signature=new Uint8Array(await archive.slice(0,4).arrayBuffer());
      if(archive.size<22 || signature[0]!==80 || signature[1]!==75 || signature[2]!==3 || signature[3]!==4)
        throw Error('GitHub returned an invalid archive.');
      entries.push(['website-main.zip',archive]);
    }
    status.textContent='Preparing backup…';
    const file=await zip(entries);
    download(file,'TzickyT-'+(full?'website':'admin')+'-backup-'+snapshot.created.slice(0,10)+'.zip');
    status.textContent='Backup downloaded. Keep a copy somewhere safe.';
  }
  async function restore(file,status) {
    const entries=await readZip(file), json=entries.get('admin-data.json');
    if(!json) throw Error('This is not a TzickyT backup.');
    const s=JSON.parse(await json.text());
    if(s.format!=='tzickyt-backup'||s.version!==1||!s.data||typeof s.data!=='object'||!s.local||!s.images)
      throw Error('Unrecognized backup format.');
    const keys=collections.filter(k=>Array.isArray(s.data[k]));
    if(!keys.length || keys.some(k=>s.data[k].length>500)) throw Error('Invalid collection data.');
    if(!confirm('Restore saved admin content from '+s.created+'? This overwrites the current saved collections and matching browser drafts. Download a fresh backup first if needed.')) return;
    status.textContent='Restoring uploaded images…';
    let serialized=JSON.stringify(s.data);
    for(const url of imageUrls(s.data)) {
      const image=s.images[url];
      if(typeof image!=='string'||!/^data:image\/(jpeg|png|webp|gif);base64,/.test(image)) throw Error('An uploaded image is missing or invalid.');
      const result=await request('POST','/img',{data:image});
      serialized=serialized.split(url).join(api+'/img/'+result.id);
    }
    const data=JSON.parse(serialized);
    status.textContent='Restoring saved collections…';
    await request('POST','/backup-restore',{data:Object.fromEntries(keys.map(k=>[k,data[k]]))});
    for(const [k,v] of Object.entries(s.local)) {
      if(k.startsWith(prefix)&&typeof v==='string') localStorage.setItem(k,v);
    }
    status.textContent='Admin content restored. Reloading…';
    setTimeout(()=>location.reload(),900);
  }
  function mount() {
    const root=document.getElementById('adm');
    if(!root || !root.querySelector('.atabs') || !token() || root.querySelector('#tz-backup')) return;
    const panel=document.createElement('section');panel.id='tz-backup';
    panel.style.cssText='border:1px solid #6849a0;border-radius:10px;padding:14px;margin:12px 0;background:#20133b;color:#fff';
    panel.innerHTML='<strong>Website backup</strong><p style="font-size:.9em">Download your published GitHub files, saved admin content, uploaded images and this browser’s collection drafts.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="pri" data-back="full">Download full backup</button><button type="button" data-back="data">Admin data only</button><button type="button" data-back="restore">Restore admin data</button></div><input type="file" accept=".zip,application/zip" hidden><p role="status" style="font-size:.9em"></p>';
    const status=panel.querySelector('[role=status]'), input=panel.querySelector('input');
    async function run(fn) {
      const buttons=[...panel.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
      try{await fn();}catch(e){status.textContent='Backup/restore failed: '+e.message+' If restore started, some collections may already have changed.';}
      finally{buttons.forEach(b=>b.disabled=false);}
    }
    panel.querySelector('[data-back=full]').onclick=()=>run(()=>backup(true,status));
    panel.querySelector('[data-back=data]').onclick=()=>run(()=>backup(false,status));
    panel.querySelector('[data-back=restore]').onclick=()=>input.click();
    input.onchange=()=>{const f=input.files[0];input.value='';if(f)run(()=>restore(f,status));};
    root.querySelector('.atabs').after(panel);
  }
  function start() {
    const root=document.getElementById('adm');if(!root)return;
    new MutationObserver(mount).observe(root,{childList:true,subtree:true});mount();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start);else start();
})();
