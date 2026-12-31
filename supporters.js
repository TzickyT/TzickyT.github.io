"use strict";
const $=id=>document.getElementById(id);
let events=[], bots=new Set(), rates={EUR:1};
const normal=s=>String(s||"").trim().toLowerCase();
function el(tag,txt,cls){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;}
function valid(e){
 if(!e || typeof e.name!=="string" || !e.name.trim() || !Number.isFinite(Date.parse(e.date)) ||
    !Number.isFinite(e.amount) || e.amount<=0 || e.isBot===true)return false;
 const units={Twitch:["subscriptions","gifted_subs","bits","chat_messages"],Kick:["subscriptions","gifted_subs","kicks","chat_messages"]};
 if(bots.has(normal(e.name)) || bots.has(normal(e.platform)+":"+normal(e.name)))return false;
 return e.platform==="Streamlabs" ? /^[A-Z]{3}$/.test(e.unit||"") : (units[e.platform]||[]).includes(e.unit);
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
function donationCents(e){
 if(e.unit==="bits" || e.unit==="kicks")return Math.round(e.amount);
 if(e.platform!=="Streamlabs")return 0;
 if(Number.isFinite(e.eurAmount) && e.eurAmount>=0)return Math.round(e.eurAmount*100);
 const rate=rates[e.unit];
 return Number.isFinite(rate) && rate>0 ? Math.round(e.amount*rate*100) : null;
}
function ranked(list,score){
 const map=new Map();
 for(const e of list){
  const n=score(e);if(n===null || !Number.isFinite(n))continue;
  const key=e.supporterId ? "id:"+e.supporterId : "name:"+normal(e.name);
  if(!map.has(key))map.set(key,{name:e.name,amount:0});
  map.get(key).amount+=n;
 }
 return [...map.values()].sort((a,b)=>b.amount-a.amount||a.name.localeCompare(b.name)).slice(0,10);
}
function card(title,description,list,score,format,cls){
 const a=el("article",undefined,"platform-card "+cls);
 a.append(el("h3",title),el("p",description,"note"));
 const ol=el("ol",undefined,"platform-list"), rows=ranked(list,score);
 if(!rows.length)ol.append(el("li","No activity recorded yet.","empty"));
 rows.forEach((r,i)=>{
  const li=el("li");li.append(el("span","#"+(i+1),"rank"),el("strong",r.name),el("span",format(r.amount),"amount"));ol.append(li);
 });
 a.append(ol);return a;
}
function render(){
 const list=events.filter(e=>inPeriod(e,$("period").value));
 const section=$("platform-rankings");section.replaceChildren();
 const subs=list.filter(e=>["subscriptions","gifted_subs"].includes(e.unit));
 const donations=list.filter(e=>["bits","kicks"].includes(e.unit)||e.platform==="Streamlabs");
 const chat=list.filter(e=>e.unit==="chat_messages");
 const eur=n=>new Intl.NumberFormat("en-IE",{style:"currency",currency:"EUR"}).format(n/100);
 section.append(
  card("Top Subscriber","Subscriptions and gifted subscriptions",subs,e=>e.amount,n=>n.toLocaleString()+" subs","twitch"),
  card("Top Donator","Combined support from Bits, KICKs and donations",donations,donationCents,eur,"streamlabs"),
  card("Biggest Fan","Ranked by chat messages sent",chat,e=>e.amount,n=>n.toLocaleString()+" messages","chatters")
 );
 const missing=donations.filter(e=>donationCents(e)===null).length;
 $("status").textContent=missing ? "Some donations lack a EUR conversion and are awaiting conversion." : list.length ? "Rankings for the selected period." : "No activity recorded for this period yet.";
 $("recent").replaceChildren();
 donations.concat(subs).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,10).forEach(e=>{
  const amount=["subscriptions","gifted_subs"].includes(e.unit) ? e.amount+" subs" : donationCents(e)===null ? e.amount+" "+e.unit : eur(donationCents(e));
  $("recent").append(el("li",e.name+" · "+amount+" · "+new Date(e.date).toLocaleDateString()));
 });
}
$("period").addEventListener("change",render);
const preview=new URLSearchParams(location.search).get("preview")==="1";
if(preview)document.querySelector("main").prepend(el("p","Preview mode · fictional supporters","note"));
const load=name=>fetch(name==="supporters-data.json" && window.SUPPORTERS_API ? window.SUPPORTERS_API.replace(/\/$/,"")+"/supporters-data.json" : name,{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error();return r.json();});
Promise.all([load("supporters-bots.json"),load("supporters-rates.json"),load(preview?"supporters-preview.json":"supporters-data.json")])
.then(([blocked,config,data])=>{
 if(!Array.isArray(blocked)||!Array.isArray(data)||!config||!config.eurPerCurrency)throw Error();
 bots=new Set(blocked.map(normal));rates=config.eurPerCurrency;events=data.filter(valid);render();
}).catch(()=>{$("status").textContent="Supporter data could not be loaded.";});
const menuToggle=$("menu-toggle");
menuToggle.addEventListener("click",()=>{const open=$("site-nav").classList.toggle("open");menuToggle.setAttribute("aria-expanded",String(open));});
