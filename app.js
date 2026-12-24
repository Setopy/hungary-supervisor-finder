const $=s=>document.querySelector(s), el=(t,p={},...c)=>{const e=document.createElement(t);for(const k in p)k==='class'?e.className=p[k]:e.setAttribute(k,p[k]);e.append(...c.filter(x=>x!=null));return e};
const link=(h,t,p={})=>el('a',{href:h,target:'_blank',rel:'noopener',...p},t);
let META,cache={};
const dec=s=>[...atob(s)].reverse().join('');
async function getJSON(u){let err;for(let i=0;i<3;i++){try{const r=await fetch(u);if(!r.ok)throw Error(r.status);return await r.json()}catch(e){err=e;await new Promise(r=>setTimeout(r,700*(i+1)))}}throw err}
async function init(){
  try{META=await getJSON('data/meta.json')}catch(e){$('#msg').textContent='The page could not load its data. Check your connection and refresh.';return}
  $('#field').append(el('option',{value:'*'},'Search all fields (slower)'));
  META.groups.forEach(([k,n])=>$('#field').append(el('option',{value:k},n)));
  Object.entries(META.uni).sort((a,b)=>a[1][0].localeCompare(b[1][0])).forEach(([k,v])=>$('#uni').append(el('option',{value:k},v[0])));
  $('#built').textContent=`${META.n.toLocaleString()} researchers at ${Object.keys(META.uni).length} universities. Data collected ${META.built}.`;
  const p=new URLSearchParams(location.hash.slice(1)); if(p.get('f')){$('#field').value=p.get('f');$('#q').value=p.get('q')||''}
}
const ready=init();
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function card(x,out){
  const r=x.r,[uname,site,coord]=META.uni[r.u],c=el('article',{class:'card'});
  c.append(el('div',{class:'top'},el('div',{},el('h3',{},r.n),el('p',{class:'uni'},(r.r?r.r+', ':'')+uname)),el('span',{class:'fit '+(x.fit==='strong'?'s':'')},cap(x.fit)+' match')));
  const dl=el('dl');c.append(dl);
  const d1=el('dd');
  if(r.e){const m=dec(r.e[0]);d1.append(link('mailto:'+m,m,{class:'em'}),el('span',{class:'src'},'Published in ',link(r.e[2],r.e[1]?`a ${r.e[1]} source`:'their ORCID profile'),'. Check it on the university website before you write.'))}
  else d1.append('No published email found. ',link('https://www.google.com/search?q='+encodeURIComponent(`"${r.n}" email site:${site}`),'Search the university website'));
  dl.append(el('dt',{},'Email'),d1);
  dl.append(el('dt',{},'Works on'),el('dd',{},r.t.slice(0,4).join('; ')));
  const ul=el('ul');SF.papers(r,out).forEach(p=>ul.append(el('li',{},p[2]?link('https://doi.org/'+p[2],p[0]):p[0],` (${p[1]})`)));
  dl.append(el('dt',{},'Recent papers'),el('dd',{},ul));
  const ds=el('dd');r.s.forEach(id=>{const s=META.schools[id];ds.append(el('div',{},link('https://apply.stipendiumhungaricum.hu/courses/course/'+id,s[0].replace(/\s*\[[^\]]*\]\s*/g,' ').trim()),s[1]?`, ${s[1]}`:''));if(s[3])ds.append(el('p',{class:'rule'},s[3]))});
  dl.append(el('dt',{},'Likely doctoral school'),ds);
  const co=el('dd');coord.forEach((m,i)=>co.append(i?', ':'',link('mailto:'+m,m)));dl.append(el('dt',{},'University Stipendium Hungaricum office'),co);
  const a=el('div',{class:'acts'}),b=el('button',{type:'button'},'Draft an email');b.onclick=()=>draft(r,out);a.append(b);
  if(r.o)a.append(link('https://orcid.org/'+r.o,'ORCID profile'));a.append(link('https://openalex.org/'+r.i,'All papers'));c.append(a);return c;
}
function draft(r,out){
  const p=SF.papers(r,out)[0],sn=r.n,q=$('#q').value.trim().replace(/[.\s]+$/,'');
  const body=`Dear ${/profess/i.test(r.r||'')?'Professor':'Dr'} ${sn},\n\nMy name is [your full name], from Nigeria. I completed a master's degree in [your course] at [your university] in [year].\n\nI plan to apply for a PhD in Hungary through the Stipendium Hungaricum scholarship for September 2027. My research interest is: ${q}.\n\nI read your paper "${p[0]}" (${p[1]}). [Write one or two sentences about what you learned from it and how it connects to your own idea.]\n\nWould you be willing to consider supervising me? If so, I would be glad to send my CV and a two-page research plan for your comments. The application closes on 1 February 2027.\n\nThank you for your time.\n\nYours sincerely,\n[Your full name]\n[Your email and phone number]`;
  const ta=el('textarea',{'aria-label':'Email draft'});ta.value=body;const cp=el('button',{type:'button'},'Copy'),cl=el('button',{type:'button'},'Close');
  const dg=el('dialog',{},el('h2',{},'Email draft'),el('p',{class:'hint'},'Replace everything in square brackets. Read the paper before you mention it, and check the person\'s title.'),ta,el('div',{class:'acts',style:'margin-top:12px'},cp,cl));
  cp.onclick=async()=>{try{await navigator.clipboard.writeText(ta.value)}catch(e){ta.select();document.execCommand('copy')}cp.textContent='Copied'};
  cl.onclick=()=>dg.close();dg.onclose=()=>dg.remove();document.body.append(dg);dg.showModal();
}
async function all(){
  const by=new Map(),ks=META.groups.map(g=>g[0]);
  for(let i=0;i<ks.length;i+=4)(await Promise.all(ks.slice(i,i+4).map(k=>getJSON(`data/${k}.json`)))).flat().forEach(r=>{const o=by.get(r.i);if(!o)by.set(r.i,{...r,p:[...r.p]});else r.p.forEach(p=>{if(!o.p.some(x=>x[0]===p[0]))o.p.push(p)})});
  return [...by.values()];
}
function wider(){const b=el('button',{type:'button'},'Search all fields');b.onclick=()=>{$('#field').value='*';$('#form').requestSubmit()};return el('div',{class:'acts',style:'margin:0 0 18px'},b)}
$('#form').onsubmit=async e=>{
  e.preventDefault();await ready;if(!META)return;const f=$('#field').value,q=$('#q').value.trim(),m=$('#msg'),o=$('#out');o.replaceChildren();
  if(!SF.words(q).length){m.textContent='Add a few technical words, such as the subject, method or material you want to study.';return}
  $('#go').disabled=true;m.textContent='Searching…';
  try{
    if(!cache[f])cache[f]=SF.index(f==='*'?await all():await getJSON(`data/${f}.json`));
    const opt={uni:$('#uni').value,mail:$('#mail').checked},out=SF.search(cache[f],q,opt);
    m.textContent='';history.replaceState(null,'','#'+new URLSearchParams({f,q}));
    const n=out.res.length;
    if(!n){m.textContent='No clear match. Try another field, choose any university, untick the email box, or use broader technical words.';if(f!=='*')o.append(wider());return}
    const weak=out.res.every(x=>x.fit==='weak');let t=weak?`No close match in this field. ${n===1?'This is the nearest result':'These are the nearest results'}.`:`${n===1?'One researcher':n+' researchers'} matched.`;
    if(n<5&&!weak)t+=' There were no other close matches. Try broader words for more.';
    if(out.fixed.length)t+=` Spelling corrected: ${out.fixed.join(', ')}.`;
    if(out.unknown.length)t+=` Not found in this field: ${out.unknown.join(', ')}.`;
    if(!weak&&out.res[0].fit!=='strong')t+=' None of these is a strong match, so read their papers carefully.';
    o.append(el('p',{class:'sum'},t),...out.res.map(x=>card(x,out)));if(f!=='*'&&(n<5||out.res[0].fit!=='strong'))o.append(wider());o.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }catch(err){m.textContent='The search data did not load. Check your connection and try again.'}
  finally{$('#go').disabled=false}
};
