/* Bola engine: Monte Carlo match simulator (shared by the app and its worker) */
var BolaEngine=(function(){
const W=[.15,.16,.16,.17,.17,.19],UNC=[[60,40],[25,14],[10,6]];
const WX=[1,.97,.93,.9],PITCH=[1,.95,1.02],REF=[[.98,.7],[1,1],[1.03,1.5]],STK=[[1,1],[.97,1.4],[.98,1.15],[1.05,.9]];
function eff(lh,la,f){
  const th=f.h,ta=f.a;
  let H=lh*(1+.05*th.form)*(1-.07*th.att)*(1+.07*ta.def)*(th.fat?.96:1)*(ta.fat?1.04:1)*(1+.05*th.mot)*(1+.02*ta.mot)*(1-.03*ta.form);
  let A=la*(1+.05*ta.form)*(1-.07*ta.att)*(1+.07*th.def)*(ta.fat?.96:1)*(th.fat?1.04:1)*(1+.05*ta.mot)*(1+.02*th.mot)*(1-.03*th.form);
  if(f.ha==0){H*=.9;A*=1.1}else if(f.ha==2){H*=1.06;A*=.95}
  if(f.trav)A*=.96;
  const t=WX[f.wx]*PITCH[f.pitch]*REF[f.ref][0]*STK[f.stakes][0];
  return {H:H*t,A:A*t,red:.06*REF[f.ref][1]*STK[f.stakes][1]};
}
function rngF(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function normal(R){let u=0;while(!u)u=R();return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185307*R())}
function gamma(R,k){const d=k-1/3,c=1/Math.sqrt(9*d);for(;;){const x=normal(R),v0=1+c*x;if(v0<=0)continue;const v=v0*v0*v0,u=R();if(u<1-.0331*x**4)return d*v;if(Math.log(u)<.5*x*x+d*(1-v+Math.log(v)))return d*v}}
function pois(R,l){if(l<=0)return 0;const L=Math.exp(-l);let k=0,p=1;do{k++;p*=R()}while(p>L);return k-1}
// one match: returns full-time grid (10x10), half-time grid (7x7), HT/FT (3x3), red-card share
function sim(lh,la,f,o){
  const e=eff(lh,la,f),R=rngF((o.seed||2026)+(o.salt||0)*7919),[kT,kS]=UNC[o.unc==null?1:o.unc],N=o.sims||50000;
  const g=new Float64Array(100),hg=new Float64Array(49),hf=new Float64Array(9),sg=new Float64Array(49);let reds=0,bh=0,h2=0,a2=0,hEh=0,aEh=0,c1=0,c0=0,c2=0,bb=0;const hs=new Float64Array(9);
  const rs=x=>x>0?0:x===0?1:2;
  for(let i=0;i<N;i++){
    const gT=gamma(R,kT)/kT,mh0=e.H*gT*gamma(R,kS)/kS,ma0=e.A*gT*gamma(R,kS)/kS;
    let h=0,a=0,rh=0,ra=0,hh=0,ha=0;
    for(let p=0;p<6;p++){
      if(p===3){hh=h;ha=a}
      const w=W[p];let mh=1,ma=1;
      if(o.red!==0){if(!rh&&R()<e.red*w)rh=1;if(!ra&&R()<e.red*w)ra=1;if(rh){mh*=.72;ma*=1.3}if(ra){ma*=.72;mh*=1.3}}
      if(o.gs!==0&&p>=3){const d=h-a;if(d===1){mh*=.92;ma*=1.15}else if(d===-1){mh*=1.15;ma*=.92}else if(d>=2||d<=-2){mh*=.97;ma*=.97}}
      h+=pois(R,mh0*w*mh);a+=pois(R,ma0*w*ma);
    }
    g[(h>9?9:h)*10+(a>9?9:a)]++;hg[(hh>6?6:hh)*7+(ha>6?6:ha)]++;hf[rs(hh-ha)*3+rs(h-a)]++;if(rh||ra)reds++;
    const sh=h-hh,sa=a-ha;sg[(sh>6?6:sh)*7+(sa>6?6:sa)]++;if(hh+ha>0&&sh+sa>0)bh++;if(hh>0&&sh>0)h2++;if(ha>0&&sa>0)a2++;if(hh>ha||sh>sa)hEh++;if(ha>hh||sa>sh)aEh++;hs[rs(hh-ha)*3+rs(sh-sa)]++;if(hh>0&&ha>0&&sh>0&&sa>0)bb++;const t1=hh+ha,t2=sh+sa;if(t1>t2)c1++;else if(t1===t2)c0++;else c2++;
  }
  for(let i=0;i<100;i++)g[i]/=N;for(let i=0;i<49;i++)hg[i]/=N;for(let i=0;i<9;i++)hf[i]/=N;for(let i=0;i<49;i++)sg[i]/=N;for(let i=0;i<9;i++)hs[i]/=N;
  return {N,g:[...g],hg:[...hg],hf:[...hf],sg:[...sg],bh:bh/N,h2:h2/N,a2:a2/N,hEh:hEh/N,aEh:aEh/N,cmp:[c1/N,c0/N,c2/N],hs:[...hs],bb:bb/N,reds:reds/N,eH:e.H,eA:e.A};
}
// quick analytic P(total>2) for a Poisson total, used for bookmaker blending
const pOver25=l=>1-Math.exp(-l)*(1+l+l*l/2);
function blendScale(lh,la,book,w){
  if(!(book>1)||!(w>0))return 1;
  const lam=lh+la,pm=pOver25(lam),pb=Math.min(.97,Math.max(.03,(1/book)/1.055)),pt=pm*(1-w)+pb*w;
  let lo=.2,hi=9;for(let i=0;i<50;i++){const m=(lo+hi)/2;pOver25(m)<pt?lo=m:hi=m}
  return ((lo+hi)/2)/lam;
}
return {sim,blendScale};
})();
if(typeof self!=='undefined'&&typeof window==='undefined'){self.onmessage=e=>{const j=e.data;const r=BolaEngine.sim(j.lh,j.la,j.f,j.o);self.postMessage({id:j.id,job:j.job,r})}}
