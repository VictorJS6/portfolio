/* Home: tudo vem de data/site.json e data/projects.json, que o painel edita */
{
let site={},projects=[],cats=['Todos'],cur='Todos';
const $=id=>document.getElementById(id);
const get=(o,k)=>k.split('.').reduce((a,b)=>a?.[b],o);
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};

const fillSite=()=>{
  site.initial=(site.name||'V').trim().charAt(0).toUpperCase();
  document.querySelectorAll('[data-k]').forEach(el=>{const v=get(site,el.dataset.k);if(v!=null&&v!=='')el.textContent=v});
  if(site.name)document.title=`${site.name} · Portfólio Web`;
  $('facts').innerHTML=(site.hero?.facts||[]).map(f=>`<li>${esc(f)}</li>`).join('');
  $('svc').innerHTML=(site.services||[]).map(s=>`<div class="box glass">${icon(s.i)}<h3>${esc(s.h)}</h3><p>${esc(s.p)}</p>${s.b?`<b>${esc(s.b)}</b>`:''}</div>`).join('');
  $('steps').innerHTML=(site.steps||[]).map(s=>`<li class="glass"><h3>${esc(s.h)}</h3><p>${esc(s.p)}</p></li>`).join('');
  $('tools').innerHTML=(site.tools||[]).map(t=>`<span>${esc(t.n)}${t.k?`<em>${esc(t.k)}</em>`:''}</span>`).join('');
  $('chan').innerHTML=(site.contact?.channels||[]).map(c=>`<li><span>${esc(c.label)}</span><b>${c.url?`<a href="${esc(safeUrl(c.url))}">${esc(c.value||c.url)}</a>`:esc(c.value)}</b></li>`).join('');
  $('note').hidden=!site.sampleNote;
  document.querySelector('#steps').closest('section').hidden=!(site.steps||[]).length;
  document.querySelector('#svc').closest('section').hidden=!(site.services||[]).length;
  document.querySelector('#tools').closest('section').hidden=!(site.tools||[]).length;
};

const render=()=>{
  const d=isDark();
  if(!cats.includes(cur))cur='Todos';
  $('filters').innerHTML=cats.length>2?cats.map(c=>`<button type="button" aria-pressed="${c===cur}" data-c="${esc(c)}">${esc(c)}</button>`).join(''):'';
  const list=projects.filter(p=>cur==='Todos'||p.c===cur);
  $('grid').classList.toggle('solo',list.length===1);
  $('grid').innerHTML=list.length?list.map(p=>`<article class="proj glass">
    <button type="button" class="win" data-open="${esc(p.id)}" aria-label="Ver detalhes de ${esc(p.n)}">${shot(p,d)}</button>
    <div class="meta"><h3>${esc(p.n)}</h3><span class="kind">${esc(p.c)}</span></div>
    ${p.d?`<p>${esc(p.d)}</p>`:''}
    <div class="tags">${(p.t||[]).map(t=>`<span>${esc(t)}</span>`).join('')}</div>
    <div class="links"><button type="button" class="btn sm" data-open="${esc(p.id)}">Ver detalhes</button>${p.live?`<a href="${esc(safeUrl(p.live))}" target="_blank" rel="noopener">Ver site</a>`:''}${p.code?`<a href="${esc(safeUrl(p.code))}">Código</a>`:''}${p.pdf?`<a href="${esc(safeUrl(p.pdf))}" target="_blank" rel="noopener">PDF</a>`:''}</div>
  </article>`).join(''):'<p class="empty">Nenhum projeto publicado ainda.</p>';
  const feat=projects.filter(p=>p.featured);
  const hero=(feat.length?feat:projects).slice(0,3);
  $('stage').innerHTML=hero.map((p,i)=>`<div class="win w${i+1}">${shot(p,d)}</div>`).join('');
};

/* ---------- detalhes do projeto ---------- */
const dlg=$('case');
const paras=t=>String(t||'').split(/\n\s*\n|\n/).filter(x=>x.trim()).map(x=>`<p>${esc(x)}</p>`).join('');
const stackItem=x=>{const i=x.indexOf(':');return i>0?`<li><b>${esc(x.slice(0,i).trim())}</b><span>${esc(x.slice(i+1).trim())}</span></li>`:`<li><b>${esc(x)}</b></li>`};
const openCase=(id,push=true)=>{
  const p=projects.find(x=>x.id===id);if(!p)return;
  const about=p.about?paras(p.about):(p.d?`<p>${esc(p.d)}</p>`:'');
  const done=p.done||[],stack=(p.stack&&p.stack.length)?p.stack:(p.t||[]);
  $('caseBody').innerHTML=`<button type="button" class="case-x" aria-label="Fechar detalhes">×</button>
    <div class="case-top">
      <div class="win">${shot(p,isDark())}</div>
      <div><span class="case-kind">${esc(p.c)}</span><h2 id="caseTitle">${esc(p.n)}</h2>
        ${p.d?`<p class="case-lead">${esc(p.d)}</p>`:''}
        <div class="tags">${(p.t||[]).map(t=>`<span>${esc(t)}</span>`).join('')}</div>
        <div class="case-links">${p.live?`<a class="btn" href="${esc(safeUrl(p.live))}" target="_blank" rel="noopener">Abrir o site ↗</a>`:''}${p.code?`<a class="btn o" href="${esc(safeUrl(p.code))}" target="_blank" rel="noopener">Ver o código</a>`:''}${p.pdf?`<a class="btn o" href="${esc(safeUrl(p.pdf))}" target="_blank" rel="noopener">Ver PDF do projeto</a>`:''}</div>
      </div>
    </div>
    <div class="case-cols">
      <div style="display:grid;gap:28px">
        ${about?`<section class="case-about"><h3>Sobre o projeto</h3><div>${about}</div></section>`:''}
        ${done.length?`<section><h3>O que foi feito</h3><ul class="case-done">${done.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></section>`:''}
      </div>
      ${stack.length?`<section class="case-side"><h3>O que foi usado</h3><ul class="case-stack">${stack.map(stackItem).join('')}</ul></section>`:''}
    </div>`;
  if(!dlg.open){dlg.showModal();document.documentElement.classList.add('modal')}
  dlg.scrollTop=0;
  if(push)history.replaceState(null,'','#projeto-'+encodeURIComponent(p.id));
};
dlg.addEventListener('close',()=>{document.documentElement.classList.remove('modal');if(location.hash.startsWith('#projeto-'))history.replaceState(null,'','#projetos')});
dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('.case-x'))dlg.close()});
$('grid').addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b)openCase(b.dataset.open)});
const fromHash=()=>{const m=location.hash.match(/^#projeto-(.+)$/);if(m)openCase(decodeURIComponent(m[1]),false)};
addEventListener('hashchange',fromHash);
const afterLoader=fn=>{if(!document.getElementById('loader'))return fn();new MutationObserver((m,o)=>{if(!document.getElementById('loader')){o.disconnect();fn()}}).observe(document.body,{childList:true})};

$('filters').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;cur=b.dataset.c;render()});
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',render);
$('ano').textContent=new Date().getFullYear();

const form=$('f'),out=$('out'),msg=$('msg');
form.addEventListener('submit',async e=>{
  e.preventDefault();
  const v=id=>$(id).value.trim();
  if(!v('nome')||!v('email')||!v('desc')){msg.textContent='Preencha nome, contato e a descrição do projeto.';return}
  const text=`Olá, ${site.name||''}! Sou ${v('nome')} (${v('email')}).\nTipo de projeto: ${v('tipo')}\n\n${v('desc')}`;
  try{
    const r=await fetch('api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({nome:v('nome'),contato:v('email'),tipo:v('tipo'),descricao:v('desc')})});
    const j=await r.json();
    if(!r.ok){msg.textContent=j.erro||'Não foi possível enviar.';return}
    msg.textContent='Mensagem enviada! Respondo em breve.';out.style.display='none';form.reset();return;
  }catch{}
  /* sem servidor (prévia estática): entrega a mensagem pronta para copiar */
  out.textContent=text;out.style.display='block';
  try{await navigator.clipboard.writeText(text);msg.textContent='Mensagem copiada. Cole no e-mail ou WhatsApp acima.'}
  catch{msg.textContent='Mensagem pronta abaixo. Copie e envie pelo e-mail ou WhatsApp acima.'}
});

Promise.all([
  fetch('data/site.json',{cache:'no-cache'}).then(r=>r.json()),
  fetch('data/projects.json',{cache:'no-cache'}).then(r=>r.json())
]).then(([s,p])=>{
  site=s||{};projects=Array.isArray(p)?p:[];
  cats=['Todos',...new Set(projects.map(x=>x.c))];
  fillSite();render();afterLoader(fromHash);
}).catch(()=>{$('grid').innerHTML='<p class="empty">Não foi possível carregar os projetos.</p>'})
  .finally(()=>dispatchEvent(new Event('site:ready'))); /* avisa a tela de carregamento */
}
/* posição do cursor para o brilho interno dos botões e caixas de vidro */
{
  if(matchMedia('(hover: hover)').matches){
    document.addEventListener('pointermove',e=>{
      const el=e.target.closest?.('.btn,.filters button,.glass');
      if(!el)return;
      const r=el.getBoundingClientRect();
      el.style.setProperty('--mx',(e.clientX-r.left)+'px');
      el.style.setProperty('--my',(e.clientY-r.top)+'px');
    },{passive:true});
  }
}
