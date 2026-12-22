// Text search used by the page and by the Node tests.
(function(root){
const STOP=new Set('a an and are as at be by for from has have in into is it its my of on or our that the their this to using use used with within without via towards toward study studies analysis effect effects role based approach approaches case new research interest interested topic phd thesis investigate investigating investigation examine explore exploring development developing assessment evaluation impact nigeria nigerian africa african hungary hungarian i we want would like work working field area areas between among through under over how what which can will may improve improving system systems method methods model models application applications'.split(' '));
const SYN={ai:'artificial intelligence',ml:'machine learning',dl:'deep learning',nlp:'natural language processing',iot:'internet things',cybersecurity:'security network cyber',cyber:'security network',hiv:'hiv aids antiretroviral',tb:'tuberculosis',maize:'corn maize',corn:'maize corn',hrm:'human resource management',gis:'geographic information spatial',ict:'information communication technology',tefl:'english language teaching',esl:'english language teaching',covid:'covid sars cov',pv:'photovoltaic solar',solar:'photovoltaic solar',cassava:'cassava crop starch',poultry:'poultry chicken broiler',malaria:'malaria plasmodium',cancer:'cancer tumor oncology',tumour:'tumor cancer',diabetes:'diabetes glucose insulin',sme:'small medium enterprise entrepreneurship',smes:'small medium enterprise entrepreneurship',fintech:'financial technology digital finance',climate:'climate',teachers:'teacher teaching',maternal:'maternal pregnancy obstetric',drone:'uav unmanned aerial',drones:'uav unmanned aerial',blockchain:'blockchain distributed ledger',rf:'radio frequency'};
const norm=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/(\w)-(?=\w)/g,'$1 ');
function stem(w){
  if(w.length<4||/\d/.test(w))return w;
  w=w.replace(/isation/,'ization').replace(/ise$/,'ize').replace(/our$/,'or').replace(/aemia/,'emia').replace(/fibre/,'fiber').replace(/behaviour/,'behavior').replace(/tumour/,'tumor');
  w=w.replace(/ies$/,'y').replace(/(ss|sh|ch|x)es$/,'$1').replace(/([^su])s$/,'$1');
  if(w.length>6)w=w.replace(/(ization|izing|ized|izer|ize)$/,'iz').replace(/(ational|ation|ations|ative|ating|ated|ator|ate)$/,'at').replace(/(ment|ness|ings|ing|edly|ed|ally|al|ity|ive|ic|ical|ous|ance|ence|ant|ent|er|or|ly|e|y)$/,'');
  return w;
}
const words=s=>norm(s).split(/[^a-z0-9]+/).filter(w=>w&&w.length>1&&!STOP.has(w));
const toks=s=>words(s).map(stem);
function index(list){
  const df=new Map(),raw=new Map();const see=s=>words(s).forEach(w=>raw.set(w,(raw.get(w)||0)+1));
  const docs=list.map(r=>{
    const f=new Map(),add=(s,w)=>{const t=toks(s);t.forEach((x,i)=>{f.set(x,(f.get(x)||0)+w);if(i){const b=t[i-1]+' '+x;f.set(b,(f.get(b)||0)+w)}})};
    r.t.forEach((t,i)=>add(t,i<3?2:1.2)); r.p.forEach(p=>add(p[0],p[3]?1.3:1)); (r.k||[]).forEach(k=>add(k,1));
    r.t.forEach(see);r.p.forEach(p=>see(p[0]));
    let len=0;f.forEach((v,k)=>{if(!k.includes(' '))len+=v;df.set(k,(df.get(k)||0)+1)});
    return {r,f,len};
  });
  const avg=docs.reduce((a,d)=>a+d.len,0)/(docs.length||1);
  return {docs,df,raw,avg,N:docs.length};
}
function near(w,raw){ // closest known word for a misspelling
  if(w.length<5)return null;let best=null,bs=0;const lim=w.length>8?2:1;
  for(const [k,n] of raw){ if(k[0]!==w[0]||Math.abs(k.length-w.length)>lim)continue;
    let p=Array.from({length:k.length+1},(_,i)=>i);
    for(let i=1;i<=w.length;i++){const q=[i];for(let j=1;j<=k.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(w[i-1]!==k[j-1]));p=q}
    const d=p[k.length],v=d&&d<=lim?(3-d)*100+Math.min(n,99):0; if(v>bs){bs=v;best=k}
  } return best;
}
const PHR=[[/quantum key distribution|quantum key exchange|\bqkd\b/g,'quantum cryptography'],[/internet of things/g,'iot'],[/cyber[ -]security/g,'cybersecurity'],[/(second|foreign) language/g,'language learning'],[/small and medium( |-)(sized |scale )?enterprises?/g,'smes'],[/natural language processing/g,'nlp']];
function search(ix,q,opt){
  opt=opt||{};q=norm(q).replace(/\s+/g,' ');PHR.forEach(([a,b])=>q=q.replace(a,b));
  const fixed=[],unknown=[],main=[],extra=new Map();
  const base=words(q).map(w=>{ if(ix.df.has(stem(w))||SYN[w])return w; const n=near(w,ix.raw)||(w.length>5?Object.keys(SYN).find(k=>k.length>5&&k[0]===w[0]&&Math.abs(k.length-w.length)<2&&[...k].filter(c=>!w.includes(c)).length<1):null); if(n){fixed.push(w+' (searched as '+n+')');return n} unknown.push(w);return w;});
  base.forEach(w=>{const t=stem(w); if(!main.includes(t))main.push(t); if(SYN[w])toks(SYN[w]).forEach(x=>{if(x!==t)extra.set(x,t)});});
  const idf=t=>Math.log(1+(ix.N-(ix.df.get(t)||0)+.5)/((ix.df.get(t)||0)+.5));
  const W=new Map(main.map(t=>[t,ix.df.has(t)?idf(t):Math.log(1+ix.N)]));
  const total=[...W.values()].reduce((a,b)=>a+b,0)||1;
  const bi=[];for(let i=1;i<base.length;i++)bi.push(stem(base[i-1])+' '+stem(base[i]));
  const k1=1.4,b=.6,tf=(d,t)=>{const f=d.f.get(t)||0;return f?f*(k1+1)/(f+k1*(1-b+b*d.len/ix.avg)):0};
  const syn=new Map();extra.forEach((o,x)=>{if(!syn.has(o))syn.set(o,[]);syn.get(o).push(x)});
  let res=[];
  for(const d of ix.docs){
    if(opt.uni&&d.r.u!==opt.uni)continue; if(opt.mail&&!d.r.e)continue;
    let s=0,cov=0,hits=0;
    for(const [t,w] of W){let v=tf(d,t),c=v?1:0;const sy=syn.get(t);
      if(sy){const m=sy.filter(x=>d.f.has(x));const sv=m.reduce((a,x)=>a+tf(d,x)*idf(x),0)/sy.length;if(sv){v=Math.max(v,0);s+=sv*.9;c=Math.max(c,m.length/sy.length)}}
      if(v)s+=v*w; if(c){cov+=w*c;hits+=c}}
    if(!s)continue;
    let ph=0;for(const x of bi)if(d.f.has(x)){s+=tf(d,x)*idf(x)*.9;ph++}
    cov/=total; s*=.35+.65*cov;
    res.push({r:d.r,s,cov,hits,ph});
  }
  res.sort((a,b)=>b.s-a.s);
  const top=res.length?res[0].s:0;
  // A published email breaks near-ties only. It never lifts a weak match over a much stronger one.
  res.forEach(x=>x.rank=x.s*(x.r.e?1.2:1)); res=res.filter(x=>x.s>=.35*top&&x.cov>=.3); res.sort((a,b)=>b.rank-a.rank);
  const n=main.length;
  res.forEach(x=>x.fit=(x.cov>=.6&&(x.hits>=Math.min(3,n)||x.ph))?'strong':(x.cov>=.5||(x.cov>=.42&&x.ph))?'good':'weak');
  return {res:res.slice(0,opt.limit||5),count:res.length,main,syn:[...extra.keys()],fixed,unknown};
}
function papers(r,out){ const q=new Set([...out.main,...out.syn]);
  return r.p.map((p,i)=>({p,i,m:toks(p[0]).filter(t=>q.has(t)).length})).sort((a,b)=>b.m-a.m||a.i-b.i).slice(0,3).map(x=>x.p);
}
const api={index,search,papers,toks,words,stem};
if(typeof module!=='undefined')module.exports=api;else root.SF=api;
})(this);
