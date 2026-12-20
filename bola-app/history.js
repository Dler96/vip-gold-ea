/* Bola history: one pick log shared by the Bola and Bola Picks apps (same site, same storage).
   Every pick is stored in 1xBet terms (tab + selection), settled from ESPN's final scores. */
var BolaHistory=(function(){
const KEY='bola.history',ESPN='https://site.api.espn.com/apis/';
const LS={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ymd=t=>new Date(t).toISOString().slice(0,10).replace(/-/g,'');
const TF=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kuala_Lumpur',weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true});
const tl=t=>TF.format(new Date(t)).replace(',','');
const pc0=x=>Math.round(100*x)+'%';
const SRC={claude:'Claude AI',bola:'Bola',mine:'My pick'};

/* ---------- settling a 1xBet selection from a final score ---------- */
const parts=L=>Math.abs(L*4)%2===1?[L-.25,L+.25]:[L];
// d(l) > 0 wins, = 0 refunds; averaged over the split stake of quarter lines
const line=(L,d)=>{const ps=parts(L);let w=0,p=0;ps.forEach(l=>{const v=d(l);if(v>0)w++;else if(v===0)p++});return{w:w/ps.length,p:p/ps.length}};
const yes={w:1,p:0},no={w:0,p:0},bool=b=>b?yes:no;
const num=s=>parseFloat(String(s).replace('−','-').replace('–','-'));
function res3(code,h,a){code=code.toLowerCase().replace(/\s/g,'');
  return {w1:h>a,x:h===a,w2:a>h,'1':h>a,'2':a>h,'1x':h>=a,x1:h>=a,'12':h!==a,'21':h!==a,'2x':a>=h,x2:a>=h}[code]}
function ou(s,t){const m=/^(over|under)\s*([\d.]+)$/i.exec(s.trim());if(!m)return null;const L=+m[2];return m[1].toLowerCase()==='over'?line(L,l=>t-l):line(L,l=>l-t)}
function part(s,h,a){s=s.trim();let m;
  if((m=/^btts\s*(yes|no)$/i.exec(s)))return bool((h>0&&a>0)===(m[1].toLowerCase()==='yes'));
  const o=ou(s,h+a);if(o)return o;const r=res3(s,h,a);return r==null?null:bool(r)}
// res = {h,a} full time, optional hh,ha = half-time score
function settle(tab,sel,res){
  const T=String(tab||'').toLowerCase().replace(/\s+/g,' ').trim(),S=String(sel||'').trim(),s=S.toLowerCase();
  const h=res.h,a=res.a,ht=res.hh!=null&&res.ha!=null,hh=res.hh,ha=res.ha,sh=h-hh,sa=a-ha;let m;
  const needHT=()=>({need:true});
  if(T==='1x2'||T==='double chance'){const r=res3(S,h,a);return r==null?null:bool(r)}
  if(T==='draw no bet'){if(/1/.test(s))return line(0,l=>h-a+l);if(/2/.test(s))return line(0,l=>a-h+l);return null}
  if(T==='total'||T==='asian total')return ou(S,h+a);
  if(T==='handicap'||T==='asian handicap'){m=/(?:handicap\s*)?([12])\s*\(\s*([+\-−–]?[\d.]+)\s*\)/i.exec(S);if(!m)return null;const L=num(m[2]);return m[1]==='1'?line(L,l=>h-a+l):line(L,l=>a-h+l)}
  if(T==='individual total 1'||T==='asian team total 1')return ou(S,h);
  if(T==='individual total 2'||T==='asian team total 2')return ou(S,a);
  if(T==='european handicap'){m=/\((\d+)\s*:\s*(\d+)\)\s*(w1|x|w2)/i.exec(S);if(!m)return null;const hh2=h+(+m[1]),aa2=a+(+m[2]);return bool(res3(m[3],hh2,aa2))}
  if(T==='3way total'||T==='individual 3way total 1'||T==='individual 3way total 2'){m=/(over|exactly|under)\s*(\d+)/i.exec(S);if(!m)return null;const t=T==='3way total'?h+a:T.endsWith('1')?h:a,N=+m[2],k=m[1].toLowerCase();return bool(k==='over'?t>N:k==='under'?t<N:t===N)}
  if(T==='exact number'){m=/(\d+)(\+)?/.exec(S);if(!m)return null;return bool(m[2]?h+a>=+m[1]:h+a===+m[1])}
  if(T==='team 1 exact number of goals'||T==='team 2 exact number of goals'){m=/(\d+)\s*-\s*(\d+)/.exec(S);if(!m)return null;const t=T.includes('1')?h:a;return bool(t>=+m[1]&&t<=+m[2])}
  if(T==='individual total 1 even')return bool((h%2===0)===s.startsWith('y'));
  if(T==='individual total 2 even')return bool((a%2===0)===s.startsWith('y'));
  if(T==='each team to score 2+')return bool((h>=2&&a>=2)===s.startsWith('y'));
  if(T==='any team to win to nil')return bool((h>a&&a===0)||(a>h&&h===0));
  if(T==='score draw')return bool(h===a&&h>0);
  if(T==='to win by'){m=/team\s*([12])\s*by\s*(\d+)(\+)?/i.exec(S);if(!m)return null;const d=m[1]==='1'?h-a:a-h,k=+m[2];return bool(m[3]?d>=k:d===k)}
  if(T==='win by exactly one goal or draw'){const d=/1/.test(s)?h-a:a-h;return bool(d===0||d===1)}
  if(T==='both teams to score')return bool((h>0&&a>0)===(s.startsWith('y')));
  if(T==='team 1 clean sheet')return bool(a===0);
  if(T==='team 2 clean sheet')return bool(h===0);
  if(T==='win to nil')return bool(/1/.test(s)?h>a&&a===0:a>h&&h===0);
  if(T==='even/odd')return bool(/even/.test(s)?(h+a)%2===0:(h+a)%2===1);
  if(['result + total','double chance + btts','total + btts','1x2 + each team to score','draw + total','at least one team not to score + total','both teams to score + total'].includes(T)){const ps=S.split(/\s+and\s+/i);let all=true;for(const p of ps){const r=part(p,h,a);if(!r)return null;if(r.w<1)all=false}return bool(all)}
  // half-time markets
  if(['1st half','2nd half','halves comparison','goal in both halves','team 1 to win either half','team 2 to win either half','team 1 to score in both halves','team 2 to score in both halves','ht/ft','team 1 to win both halves','team 2 to win both halves','draw in at least one half','both halves won by different teams','both teams to score in each half','first half/second half result','team 1 scores in halves','team 2 scores in halves'].includes(T)){
    if(!ht)return needHT();
    const r1=hh>ha?'1':hh===ha?'x':'2',r2=sh>sa?'1':sh===sa?'x':'2',yn=s.startsWith('y');
    if(T==='team 1 to win both halves')return bool(r1==='1'&&r2==='1');
    if(T==='team 2 to win both halves')return bool(r1==='2'&&r2==='2');
    if(T==='draw in at least one half')return bool((r1==='x'||r2==='x')===yn);
    if(T==='both halves won by different teams')return bool((r1==='1'&&r2==='2')||(r1==='2'&&r2==='1'));
    if(T==='both teams to score in each half')return bool((hh>0&&ha>0&&sh>0&&sa>0)===yn);
    if(T==='first half/second half result'){m=/([12x])\s*\/\s*([12x])/i.exec(S);return m?bool(m[1].toLowerCase()===r1&&m[2].toLowerCase()===r2):null}
    if(T==='team 1 scores in halves'||T==='team 2 scores in halves'){const x=T.includes('1')?hh:ha,y=T.includes('1')?sh:sa;if(/1st/.test(s))return bool(x>0&&y===0);if(/2nd/.test(s))return bool(y>0&&x===0);if(/both/.test(s))return bool(x>0&&y>0);return null}
    if(T==='goal in both halves')return bool((hh+ha>0&&sh+sa>0)===(!s.startsWith('n')));
    if(T==='1st half'||T==='2nd half'){const x=T==='1st half'?hh:sh,y=T==='1st half'?ha:sa;
      if((m=/total\s*(over|under)\s*([\d.]+)/i.exec(S)))return ou(m[1]+' '+m[2],x+y);
      if(/both score|btts/i.test(S))return bool(x>0&&y>0);
      const r=res3(S,x,y);return r==null?null:bool(r)}
    if(T==='halves comparison'){const t1=hh+ha,t2=sh+sa;if(/≤|<=/.test(S))return bool(t1<=t2);if(/^1st/i.test(S))return bool(t1>t2);if(/^2nd/i.test(S))return bool(t2>t1);if(/equal/i.test(S))return bool(t1===t2);return null}
    if(T==='team 1 to win either half')return bool(hh>ha||sh>sa);
    if(T==='team 2 to win either half')return bool(ha>hh||sa>sh);
    if(T==='team 1 to score in both halves')return bool(hh>0&&sh>0);
    if(T==='team 2 to score in both halves')return bool(ha>0&&sa>0);
    if(T==='ht/ft'){m=/([12x])\s*\/\s*([12x])/i.exec(S);if(!m)return null;const r1=res3(m[1],hh,ha),r2=res3(m[2],h,a);return bool(r1&&r2)}
  }
  return null;
}
function outcome(v){if(!v)return'unknown';if(v.need)return'nohalf';if(v.w>=1)return'won';if(v.w>0&&v.p>0)return'halfwon';if(v.w===0&&v.p>=1)return'refund';if(v.w===0&&v.p>0)return'halflost';if(v.w>0)return'halfwon';return'lost'}
const OUT={won:['Won','ok'],lost:['Lost','no'],refund:['Refund','wait'],halfwon:['Half won','ok'],halflost:['Half lost','no'],nohalf:['No half-time score','wait'],unknown:['Can\'t settle','wait'],pending:['Pending','wait'],void:['Void','wait']};
// profit per 1 unit staked
const profit=(v,o)=>v&&!v.need&&o>1?v.w*o+v.p-1:null;

/* ---------- storage ---------- */
const all=()=>LS.get(KEY,[]);
function save(list){const cut=Date.now()-120*864e5;LS.set(KEY,list.filter(e=>e.t>cut).slice(-2000))}
// add or refresh picks; a pick is only changed before kick-off
function add(items){if(!items||!items.length)return;const list=all(),idx=new Map(list.map((e,i)=>[e.key,i])),now=Date.now();
  items.forEach(it=>{if(!it||!it.mid||!it.tab||!it.sel)return;const key=[it.mid,it.src,it.slot||'',it.tab,it.sel].join('|');
    const e={key,mid:String(it.mid),t:it.t,lg:it.lg||'',h:it.h,a:it.a,src:it.src,tab:it.tab,sel:it.sel,p:it.p,odds:it.odds||0,ok:it.ok||'fair',why:it.why||'',saved:now};
    if(it.slot){for(let i=list.length-1;i>=0;i--){const x=list[i];if(x.mid===e.mid&&x.src===e.src&&x.slot===it.slot&&x.key!==key&&!x.res&&x.t>now){list.splice(i,1)}}e.slot=it.slot}
    const i=list.findIndex(x=>x.key===key);
    if(i<0)list.push(e);else if(list[i].t>now&&!list[i].res)list[i]={...list[i],...e,saved:list[i].saved}});
  save(list)}
function remove(key){save(all().filter(e=>e.key!==key))}
function setOdds(key,o){const list=all(),e=list.find(x=>x.key===key);if(e){e.odds=o>1?o:0;e.ok=o>1?'yours':'fair';save(list)}}

/* ---------- fetching results ---------- */
async function getJ(u){const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw r.status;return r.json()}
async function fetchResults(){
  const list=all(),now=Date.now(),need=list.filter(e=>!e.res&&!e.void&&e.t+110*6e4<now&&e.t>now-30*864e5);
  if(!need.length)return 0;
  const dates=[...new Set(need.flatMap(e=>[ymd(e.t),ymd(e.t-864e5)]))].slice(0,20),evs=new Map();
  await Promise.all(dates.map(async d=>{try{const j=await getJ(`${ESPN}site/v2/sports/soccer/all/scoreboard?dates=${d}&limit=1000`);(j.events||[]).forEach(e=>evs.set(String(e.id),e))}catch(_){}}));
  let n=0;
  need.forEach(e=>{const ev=evs.get(e.mid);if(!ev)return;const st=ev.status&&ev.status.type||{};
    if(/postpon|cancel|abandon/i.test(st.name||st.description||'')){e.void=1;n++;return}
    if(!st.completed)return;const c=ev.competitions[0],H=c.competitors.find(x=>x.homeAway==='home'),A=c.competitors.find(x=>x.homeAway==='away');if(!H||!A)return;
    const r={h:+H.score,a:+A.score};const l1=(H.linescores||[])[0],l2=(A.linescores||[])[0];
    if(l1&&l2){const v1=+(l1.value!=null?l1.value:l1.displayValue),v2=+(l2.value!=null?l2.value:l2.displayValue);if(isFinite(v1)&&isFinite(v2)&&v1<=r.h&&v2<=r.a){r.hh=v1;r.ha=v2}}
    e.res=r;n++});
  save(list);return n;
}

/* ---------- view ---------- */
const st={src:'all',show:'all'};
function view(el){
  const list=all().sort((x,y)=>y.t-x.t),now=Date.now();
  const rows=list.map(e=>{const v=e.void?null:e.res?settle(e.tab,e.sel,e.res):null;const o=e.void?'void':e.res?outcome(v):'pending';return{e,v,o,pr:e.res&&!e.void?profit(v,e.odds):null}});
  const f=rows.filter(r=>(st.src==='all'||r.e.src===st.src)&&(st.show==='all'||(st.show==='done'?['won','lost','halfwon','halflost','refund'].includes(r.o):r.o==='pending')));
  const done=f.filter(r=>['won','lost','halfwon','halflost'].includes(r.o));
  const score=r=>r.o==='won'?1:r.o==='halfwon'?.5:r.o==='halflost'?0:0;
  const wins=done.reduce((s,r)=>s+(r.o==='won'?1:r.o==='halfwon'?.75:r.o==='halflost'?.25:0),0);
  const exp=done.reduce((s,r)=>s+(r.e.p||0),0);
  const priced=done.filter(r=>r.pr!=null),units=priced.reduce((s,r)=>s+r.pr,0);
  const bySrc=['claude','bola','mine'].map(s=>{const d=rows.filter(r=>r.e.src===s&&['won','lost','halfwon','halflost'].includes(r.o));const w=d.reduce((t,r)=>t+(r.o==='won'?1:r.o==='halfwon'?.75:r.o==='halflost'?.25:0),0);return[s,d.length,d.length?w/d.length:null]});
  const nights=new Map();f.forEach(r=>{const k=new Date(r.e.t+2*36e5).toISOString().slice(0,10);if(!nights.has(k))nights.set(k,[]);nights.get(k).push(r)});
  const DF=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'});
  el.innerHTML=`
<div class="hx-chips" role="group" aria-label="Whose picks">${[['all','All'],['claude','Claude AI'],['bola','Bola'],['mine','My picks']].map(([k,l])=>`<button data-hsrc="${k}" aria-pressed="${st.src===k}">${l}</button>`).join('')}</div>
<div class="hx-chips" role="group" aria-label="Status">${[['all','Everything'],['done','Settled'],['pending','Pending']].map(([k,l])=>`<button data-hshow="${k}" aria-pressed="${st.show===k}">${l}</button>`).join('')}</div>
<div class="hx-kv">
<div><b>${done.length}</b><span>settled picks</span></div>
<div><b>${done.length?pc0(wins/done.length):'—'}</b><span>win rate${done.length?` (expected ${pc0(exp/done.length)})`:''}</span></div>
<div><b class="${units>0?'hx-pos':units<0?'hx-neg':''}">${priced.length?(units>=0?'+':'')+units.toFixed(2):'—'}</b><span>profit in stakes${priced.length?` over ${priced.length} priced picks`:' (add the odds you took)'}</span></div>
<div><b>${f.filter(r=>r.o==='pending').length}</b><span>pending</span></div>
</div>
<table class="hx-src"><tr><th>Source</th><th>Settled</th><th>Win rate</th></tr>${bySrc.map(([s,n,w])=>`<tr><td>${SRC[s]}</td><td>${n}</td><td>${w==null?'—':pc0(w)}</td></tr>`).join('')}</table>
${f.length?[...nights.entries()].map(([k,rs])=>`<h4 class="hx-n">${DF.format(new Date(k+'T12:00:00Z'))} night</h4>${rs.map(r=>{const e=r.e,[ol,oc]=OUT[r.o]||OUT.unknown;
 return`<div class="hx-r"><div class="hx-m"><b>${esc(e.h)} – ${esc(e.a)}</b><span>${esc(tl(e.t))} · ${esc(e.lg)} · <i class="hx-s hx-${e.src}">${SRC[e.src]||e.src}</i></span>
<div class="hx-p">${esc(e.tab)} → <b>${esc(e.sel)}</b> · ${e.p?pc0(e.p):'—'}${e.odds>1?` @ ${(+e.odds).toFixed(2)}${e.ok==='book'?' (bookmaker)':e.ok==='yours'?' (your odds)':' (fair)'}`:''}</div>
${e.res?`<div class="hx-sc">Final ${e.res.h}–${e.res.a}${e.res.hh!=null?` (HT ${e.res.hh}–${e.res.ha})`:''}${r.pr!=null&&e.ok!=='fair'?` · ${r.pr>=0?'+':''}${r.pr.toFixed(2)} stakes`:''}</div>`:''}
${r.o==='pending'&&e.t>now?`<label class="hx-o">Odds you took<input inputmode="decimal" data-hodds="${esc(e.key)}" value="${e.ok==='yours'?e.odds:''}" placeholder="optional"></label>`:''}
${!e.res&&e.ok!=='yours'&&e.t<=now?`<label class="hx-o">Odds you took<input inputmode="decimal" data-hodds="${esc(e.key)}" placeholder="optional"></label>`:''}</div>
<div class="hx-st"><span class="pill ${oc}">${ol}</span>${e.src==='mine'?`<button class="hx-x" data-hdel="${esc(e.key)}" aria-label="Remove">✕</button>`:''}</div></div>`}).join('')}`).join(''):'<p class="empty">No picks here yet. Picks are saved automatically when a night is checked, and when you add one to your slip.</p>'}
<p class="small">Saved on this phone and shared by Bola and Bola Picks. Picks settle from ESPN's final scores about two hours after kick-off. Half-time markets need ESPN's half-time score; quarter lines can half-win or half-lose. Profit counts only picks with a real price: the bookmaker's, or odds you typed in.</p>`;
  el.onclick=ev=>{const b=ev.target.closest('[data-hsrc],[data-hshow],[data-hdel]');if(!b)return;if(b.dataset.hsrc)st.src=b.dataset.hsrc;if(b.dataset.hshow)st.show=b.dataset.hshow;if(b.dataset.hdel)remove(b.dataset.hdel);view(el)};
  el.onchange=ev=>{const i=ev.target.closest('[data-hodds]');if(!i)return;setOdds(i.dataset.hodds,parseFloat(i.value));view(el)};
}
async function open(el){view(el);try{if(await fetchResults())view(el)}catch(_){}}
const CSS=`.hx-chips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}.hx-chips button{min-height:38px;border-radius:20px;border:1px solid var(--line);background:var(--bg2);padding:0 12px;font-size:13px;font-weight:600;color:var(--ink)}.hx-chips button[aria-pressed=true]{background:var(--gold);color:#1a1200;border-color:var(--gold)}
.hx-kv{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:6px 0}.hx-kv div{background:var(--bg2);border:1px solid var(--line);border-radius:12px;padding:10px}.hx-kv b{display:block;font-family:"Bebas Neue",Impact,sans-serif;font-weight:400;font-size:30px;line-height:1;color:var(--gold2)}.hx-kv span{display:block;font-size:12px;line-height:1.3;color:var(--mute);margin-top:4px}
.hx-pos{color:#24c26a!important}.hx-neg{color:#ff8a8a!important}
.hx-src{width:100%;border-collapse:collapse;font-size:13px;margin:6px 0 4px}.hx-src th,.hx-src td{padding:6px;border-top:1px solid var(--line);text-align:left}.hx-src th{color:var(--mute);font-weight:500}
.hx-n{font-family:"Bebas Neue",Impact,sans-serif;font-weight:400;font-size:22px;margin:16px 0 4px;color:var(--gold2)}
.hx-r{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;border-top:1px solid var(--line);padding:10px 0}
.hx-m b{font-weight:700}.hx-m span{display:block;font-size:12px;color:var(--mute)}.hx-p{font-size:14px;margin-top:3px}.hx-sc{font-size:13px;color:#cfd7ee;margin-top:2px}
.hx-s{font-style:normal;font-weight:700}.hx-claude{color:var(--gold2)}.hx-bola{color:#7fb2ff}.hx-mine{color:#cfd7ee}
.hx-st{display:flex;flex-direction:column;align-items:flex-end;gap:6px}.hx-x{width:36px;height:36px;border-radius:8px;border:1px solid var(--line);background:var(--bg2);color:var(--ink)}
.hx-o{display:flex;gap:6px;align-items:center;font-size:12px;color:var(--mute);margin-top:6px}.hx-o input{width:90px;min-height:36px;font-size:15px;border-radius:8px;border:1px solid var(--line);background:var(--bg2);color:var(--ink);padding:0 8px}
.pill{display:inline-block;border-radius:20px;padding:2px 10px;font-size:12px;font-weight:700;white-space:nowrap}.pill.ok{background:#124d2c;color:#8ff0b7}.pill.no{background:#4d1219;color:#ffb1b9}.pill.wait{background:#22304f;color:#b9c6e6}`;
if(typeof document!=='undefined'){const s=document.createElement('style');s.textContent=CSS;document.head.appendChild(s)}
const keyOf=it=>[it.mid,it.src,it.slot||'',it.tab,it.sel].join('|');
return {add,remove,keyOf,open,view,settle,outcome,fetchResults,all};
})();
