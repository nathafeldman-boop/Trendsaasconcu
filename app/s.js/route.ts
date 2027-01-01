// /s.js: the small script a member puts on their own site ("Visiteurs" tab).
// Built once at deploy and served by the CDN. Events go straight to the
// database (collect_stats, migration 0060): a visit runs nothing on Vercel.
//
// Sent as a plain form, which browsers let out without asking the database
// first: an event still leaves when the visitor changes page right away.
//
// It keeps a random visitor id in the site's own storage: no cookie, no IP,
// no typed text, no page parameters. Labels that look personal (an email, a
// phone number) are dropped. Inside another page (our own preview of the
// site), it counts nothing.
export const dynamic = "force-static";

const URL_BASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

function script(endpoint: string, apikey: string) {
  return `(function(){
"use strict";
if(window.saasfounder)return;
var w=window,d=document,n=navigator,tag=d.currentScript||d.querySelector('script[data-site][src*="/s.js"]');
var site=tag&&tag.getAttribute("data-site");
function noop(){}
if(!site||w.self!==w.top||n.webdriver||n.globalPrivacyControl){w.saasfounder=noop;return}
var URL_=${JSON.stringify(endpoint)},KEY_=${JSON.stringify(apikey)};
function get(s,k){try{return w[s].getItem(k)}catch(e){return null}}
function put(s,k,v){try{w[s].setItem(k,v)}catch(e){}}
var stopped=get("sessionStorage","sfs_stop")===site;
function uuid(){return w.crypto&&crypto.randomUUID?crypto.randomUUID():"10000000-1000-4000-8000-100000000000".replace(/[018]/g,function(c){return(c^(Math.random()*16>>(c/4))).toString(16)})}
var saved=(get("localStorage","sfs_id")||"").split("|"),id=saved[0],YEAR=34e9;
if(!id||!(Date.now()-saved[1]<YEAR)){id=uuid();put("localStorage","sfs_id",id+"|"+Date.now())}
function source(){
var s=get("localStorage","sfs_src");if(s)return s;
var q=new URLSearchParams(location.search),ua=n.userAgent;
s=(q.get("utm_source")||q.get("ref")||"").trim().toLowerCase();
if(!s)s=/musical_ly|Bytedance|TikTok|trill_/i.test(ua)?"tiktok":/Instagram/i.test(ua)?"instagram":/FBAN|FBAV|FB_IAB/i.test(ua)?"facebook":/Snapchat/i.test(ua)?"snapchat":"";
if(!s&&d.referrer){try{var h=new URL(d.referrer).hostname.replace(/^www\\./,"");
if(h!==location.hostname.replace(/^www\\./,"")){var m=/(tiktok|instagram|facebook|youtube|google|bing|linkedin|snapchat)\\./.exec(h);s=m?m[1]:/^(t\\.co|x\\.com|twitter\\.com)$/.test(h)?"x":h}}catch(e){}}
s=/@/.test(s)?"direct":(s||"direct").slice(0,60);put("localStorage","sfs_src",s);return s}
var src=source(),ua=n.userAgent,device=/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)?"t":/Mobi|iPhone|Android/i.test(ua)?"m":"o";
function path(){return(location.pathname.replace(/\\/+$/,"")||"/").split("/").map(function(p){return/^\\d+$|@|%40|^[0-9a-f-]{16,}$/i.test(p)||(p.length>20&&/\\d/.test(p)&&!/-/.test(p))?":id":p}).join("/").slice(0,80)}
var queue=[],timer=0;
function flush(leaving){
clearTimeout(timer);timer=0;if(!queue.length||stopped)return;
var now=Date.now(),e=queue.splice(0,20).map(function(x){return{k:x.k,n:x.n,p:x.p,a:Math.max(0,now-x.t)}});
var to=URL_+"?apikey="+KEY_,body=new URLSearchParams({k:site,v:id,s:src,d:device,e:JSON.stringify(e)});
if(leaving===true&&n.sendBeacon&&n.sendBeacon(to,body))return;
try{fetch(to,{method:"POST",keepalive:true,credentials:"omit",body:body})
.then(function(r){return r.ok?r.json():""}).then(function(r){if(r==="stop"){stopped=true;put("sessionStorage","sfs_stop",site)}}).catch(noop)}catch(x){}
if(queue.length)timer=setTimeout(flush,1000)}
function add(k,name){if(stopped)return;queue.push({k:k,n:name,p:path(),t:Date.now()});if(queue.length>=10)flush();else if(k==="p"){clearTimeout(timer);timer=setTimeout(flush,50)}else if(!timer)timer=setTimeout(flush,2500)}
function clean(t){t=String(t||"").replace(/\\s+/g," ").trim().slice(0,60);return t&&!/@/.test(t)&&t.replace(/\\D/g,"").length<7?t:""}
var last="";
function page(){var p=path();if(p!==last){last=p;add("p",p)}}
["pushState","replaceState"].forEach(function(f){var o=history[f];history[f]=function(){var r=o.apply(this,arguments);setTimeout(page,0);return r}});
addEventListener("popstate",function(){setTimeout(page,0)});
d.addEventListener("click",function(ev){var t=ev.target;t=t&&t.closest&&t.closest("button,a,[role=button],input[type=submit]");if(!t)return;
var name=clean(t.getAttribute("data-stat")||t.innerText||t.value||t.getAttribute("aria-label"));if(name)add("c",name)},true);
function leave(){if(d.visibilityState==="hidden"||this===w)flush(true)}
d.addEventListener("visibilitychange",leave);
addEventListener("pagehide",leave);
w.saasfounder=function(name){name=clean(name);if(name)add("e",name)};
page();
})();
`;
}

export function GET() {
  return new Response(URL_BASE && KEY ? script(`${URL_BASE}/rest/v1/rpc/collect_stats`, KEY) : "", {
    headers: {
      "content-type": "text/javascript; charset=utf-8",
      // A day in browsers, so most visits don't even ask for it again.
      "cache-control": "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800",
      "access-control-allow-origin": "*",
      "cross-origin-resource-policy": "cross-origin",
    },
  });
}
