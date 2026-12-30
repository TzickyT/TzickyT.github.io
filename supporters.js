"use strict";
const $=id=>document.getElementById(id);
const platforms=["Twitch","Kick","Streamlabs"];
const allowed={Twitch:["bits","gifted_subs","chat_messages","events"],Kick:["kicks","gifted_subs","chat_messages","events"],Streamlabs:["currency"]};
let events=[];
function valid(e){
 return e && typeof e.name==="string" && e.name.trim() &&
 platforms.includes(e.platform) && Number.isFinite(Date.parse(e.date)) &&
 ((e.platform==="Twitch" && ["bits","gifted_subs","chat_messages"].includes(e.unit)) ||
  (e.platform==="Kick" && ["kicks","gifted_subs","chat_messages"].includes(e.unit)) ||
  (e.platform==="Streamlabs" && /^[A-Z]{3}$/.test(e.unit||""))) &&
 Number.isFinite(e.amount) && e.amount>0;
}
function inPeriod(e,p){
 const d=new Date(e.date), now=new Date();
 if(d>now)return false;
 if(p==="all")return true;
 const start=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()));
 if(p==="month")start.setUTCDate(1);
 else start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7);
 return d>=start;
}
function el(tag,txt,cls){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;}
function unitLabel(u){return ({bits:"Bits",kicks:"KICKs",gifted_subs:"Gifted subscriptions",events:"Support events",chat_messages:"Chat messages"})[u]||u;}
function format(n,u){
 if(/^[A-Z]{3}$/.test(u)){try{return new Intl.NumberFormat(undefined,{style:"currency",currency:u}).format(n);}catch{}}
 return n.toLocaleString()+" "+unitLabel(u);
}
function rank(list,activity){
 const m=new Map();
 for(const e of list){
  const k=e.supporterId ? "id:"+e.supporterId : e.name.trim().toLowerCase();
  if(!m.has(k))m.set(k,{name:e.name,amount:0});
  m.get(k).amount+=activity?1:e.amount;
 }
 return [...m.values()].sort((a,b)=>b.amount-a.amount||a.name.localeCompare(b.name)).slice(0,3);
}
function render(){
 const filtered=events.filter(e=>inPeriod(e,$("period").value));
 $("platform-rankings").replaceChildren();$("recent").replaceChildren();
 for(const platform of platforms){
  const list=filtered.filter(e=>e.platform===platform);
  const card=el("article",undefined,"platform-card "+platform.toLowerCase());
  card.append(el("h3",platform));
  const select=el("select");select.setAttribute("aria-label",platform+" ranking type");
  const units=platform==="Streamlabs"?[...new Set(list.map(e=>e.unit))].sort():allowed[platform].slice(0,3);
  if(platform!=="Streamlabs")units.push("events");
  if(!units.length)units.push("EUR");
  for(const u of units){const o=el("option",u==="events"?"Most active":unitLabel(u));o.value=u;select.append(o);}
  const rows=el("ol",undefined,"platform-list");
  function fill(){
   rows.replaceChildren();
   const u=select.value;
   const ranked=rank(u==="events"?list:list.filter(e=>e.unit===u),u==="events");
   if(!ranked.length){rows.append(el("li","No support recorded yet.","empty"));return;}
   ranked.forEach((s,i)=>{const r=el("li");r.append(el("span","#"+(i+1),"rank"),el("strong",s.name),el("span",u==="events"?s.amount+" events":format(s.amount,u),"amount"));rows.append(r);});
  }
  select.addEventListener("change",fill);
  if(platform!=="Streamlabs")card.append(select);
  else card.append(el("p","Donations by currency","note"),select);
  card.append(rows);fill();$("platform-rankings").append(card);
 }
 filtered.filter(e=>e.unit!=="chat_messages").sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,10).forEach(e=>{
  $("recent").append(el("li",e.name+" · "+e.platform+" · "+format(e.amount,e.unit)+" · "+new Date(e.date).toLocaleDateString()));
 });
 $("status").textContent=filtered.length?"Rankings for the selected period.":"No support recorded for this period yet.";
}
$("period").addEventListener("change",render);
const preview=new URLSearchParams(location.search).get("preview")==="1";
if(preview){const banner=el("p","Preview mode · fictional supporters","note");document.querySelector("main").prepend(banner);}
fetch(preview?"supporters-preview.json":"supporters-data.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{events=Array.isArray(data)?data.filter(valid):[];render();}).catch(()=>{$("status").textContent="Supporter data could not be loaded.";});
const menuToggle=$("menu-toggle");
menuToggle.addEventListener("click",()=>{const open=$("site-nav").classList.toggle("open");menuToggle.setAttribute("aria-expanded",String(open));});
