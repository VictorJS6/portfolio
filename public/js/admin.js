/* Painel: edita content/site.json e content/projects.json pela API do servidor */
{
const $=id=>document.getElementById(id);
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
let site={},saved='',projects=[],messages=[],editing=null,draftImg='',draftPdf='';

/* ---------- utilidades ---------- */
const api=async(url,opt={})=>{
  const r=await fetch(url,{...opt,headers:{'Content-Type':'application/json'},body:opt.body?JSON.stringify(opt.body):undefined});
  const j=await r.json().catch(()=>({}));
  if(r.status===401&&url!=='/api/login'){showLogin();throw new Error('Sessão expirada. Entre de novo.')}
  if(!r.ok)throw new Error(j.erro||'Algo deu errado.');
  return j;
};
let tt;
const toast=t=>{const el=$('toast');el.textContent=t;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),2400)};
const confirmDel=text=>new Promise(res=>{const d=$('dlg');$('dlgText').textContent=text;d.returnValue='';d.showModal();d.addEventListener('close',()=>res(d.returnValue==='yes'),{once:true})});
const get=(o,p)=>p.split('.').reduce((a,b)=>a?.[b],o);
const set=(o,p,v)=>{const k=p.split('.');const last=k.pop();k.reduce((a,b)=>a[b]??={},o)[last]=v};

/* ---------- login ---------- */
const showLogin=()=>{$('app').hidden=true;$('login').hidden=false;$('senha').focus()};
$('loginForm').addEventListener('submit',async e=>{
  e.preventDefault();$('loginMsg').textContent='';
  try{await api('/api/login',{method:'POST',body:{senha:$('senha').value}});$('senha').value='';boot()}
  catch(err){$('loginMsg').textContent=err.message}
});
$('logout').addEventListener('click',async()=>{await api('/api/logout',{method:'POST'}).catch(()=>{});showLogin()});

/* ---------- abas ---------- */
const PANES=['projetos','inicio','contato','mensagens','senha'];
const show=tab=>{
  document.querySelectorAll('[data-pane]').forEach(s=>s.hidden=s.dataset.pane!==tab);
  document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===tab||(tab==='editor'&&b.dataset.tab==='projetos')));
  if(PANES.includes(tab)&&location.hash!=='#'+tab)history.replaceState(null,'','#'+tab);
  if(tab==='mensagens')loadMessages();
  window.scrollTo(0,0);
};
document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)show(b.dataset.tab)});

/* ---------- projetos ---------- */
const renderProjects=()=>{
  $('cProj').textContent=projects.length||'';
  const d=isDark();
  $('plist').innerHTML=projects.length?projects.map((p,i)=>`<li class="prow" data-id="${esc(p.id)}">
    <div class="th">${shot(p,d)}</div>
    <div><h3>${esc(p.n)}</h3><div class="sub"><span>${esc(p.c)}</span>${p.featured?'<span class="star">★ Destaque</span>':''}${p.live&&p.live!=='#'?`<span>${esc(p.live.replace(/^https?:\/\//,'').slice(0,40))}</span>`:''}</div></div>
    <div class="ctrl">
      <button class="ic" data-a="up" aria-label="Subir" ${i?'':'disabled'}>↑</button>
      <button class="ic" data-a="down" aria-label="Descer" ${i<projects.length-1?'':'disabled'}>↓</button>
      <button class="ic" data-a="feat" aria-label="${p.featured?'Tirar do destaque':'Destacar'}" title="Destaque no topo">${p.featured?'★':'☆'}</button>
      <button class="btn o sm" data-a="edit">Editar</button>
    </div></li>`).join(''):'<li class="empty">Nenhum projeto ainda. Clique em “Novo projeto” para adicionar o primeiro.</li>';
  $('catList').innerHTML=[...new Set(projects.map(p=>p.c))].map(c=>`<option value="${esc(c)}">`).join('');
};
$('plist').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  const id=b.closest('.prow').dataset.id,i=projects.findIndex(p=>p.id===id),p=projects[i];
  try{
    if(b.dataset.a==='edit')return openEditor(p);
    if(b.dataset.a==='feat'){Object.assign(p,await api('/api/admin/projects/'+id,{method:'PUT',body:{...p,featured:!p.featured}}));toast(p.featured?'Projeto em destaque':'Destaque removido')}
    else{const j=b.dataset.a==='up'?i-1:i+1;[projects[i],projects[j]]=[projects[j],projects[i]];projects=await api('/api/admin/projects-order',{method:'PUT',body:{ids:projects.map(x=>x.id)}})}
    renderProjects();
  }catch(err){toast(err.message)}
});

/* ---------- editor de projeto ---------- */
const pf=$('pform');
$('p_k').innerHTML=Object.entries(KIND_NAMES).map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join('');
const formData=()=>({n:$('p_n').value,c:$('p_c').value,k:$('p_k').value,d:$('p_d').value,t:$('p_t').value.split(',').map(s=>s.trim()).filter(Boolean),live:$('p_live').value.trim(),code:$('p_code').value.trim(),col:$('p_col').value,featured:$('p_feat').checked,img:draftImg,pdf:draftPdf,about:$('p_about').value,done:lines($('p_done').value),stack:lines($('p_stack').value)});
const lines=v=>v.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
const drawPreview=()=>{
  const p=formData();p.n=p.n||'Nome do projeto';p.c=p.c||'Categoria';
  $('colOut').textContent=p.col;$('rmImg').hidden=!draftImg;$('rmPdf').hidden=$('pdfNow').hidden=!draftPdf;if(draftPdf)$('pdfNow').href=draftPdf;
  $('pv').innerHTML=`<div class="win">${shot(p,isDark())}</div><div class="meta"><h3>${esc(p.n)}</h3><span>${esc(p.c)}</span></div>${p.d?`<p>${esc(p.d)}</p>`:''}<div class="tags">${p.t.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`;
};
const openEditor=p=>{
  editing=p||null;draftImg=p?.img||'';draftPdf=p?.pdf||'';pf.reset();$('pMsg').textContent='';
  const v=p||{k:'land',col:'#2b4de2'};
  $('p_n').value=v.n||'';$('p_c').value=v.c||'';$('p_k').value=v.k||'land';$('p_d').value=v.d||'';$('p_t').value=(v.t||[]).join(', ');
  $('p_live').value=v.live&&v.live!=='#'?v.live:'';$('p_code').value=v.code&&v.code!=='#'?v.code:'';$('p_col').value=v.col||'#2b4de2';$('p_feat').checked=!!v.featured;
  $('p_about').value=v.about||'';$('p_done').value=(v.done||[]).join(String.fromCharCode(10));$('p_stack').value=(v.stack||[]).join(String.fromCharCode(10));
  $('edTitle').textContent=p?'Editar projeto':'Novo projeto';$('delProj').hidden=!p;
  drawPreview();show('editor');$('p_n').focus();
};
$('newProj').addEventListener('click',()=>openEditor(null));
$('backProj').addEventListener('click',()=>show('projetos'));
pf.addEventListener('input',drawPreview);
$('p_img').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  if(f.size>4*1024*1024)return $('pMsg').textContent='A imagem passa de 4 MB.';
  $('pMsg').textContent='Enviando imagem…';
  try{
    const data=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});
    draftImg=(await api('/api/admin/upload',{method:'POST',body:{data}})).url;$('pMsg').textContent='';drawPreview();
  }catch(err){$('pMsg').textContent=err.message}
});
$('rmImg').addEventListener('click',()=>{draftImg='';drawPreview()});
$('p_pdf').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  if(f.size>15*1024*1024)return $('pMsg').textContent='O PDF passa de 15 MB.';
  $('pMsg').textContent='Enviando PDF…';
  try{
    const data=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});
    draftPdf=(await api('/api/admin/upload-pdf',{method:'POST',body:{data,nome:$('p_n').value||f.name.replace(/\.pdf$/i,'')}})).url;$('pMsg').textContent='PDF enviado. Clique em Salvar projeto.';drawPreview();
  }catch(err){$('pMsg').textContent=err.message}
});
$('rmPdf').addEventListener('click',()=>{draftPdf='';drawPreview()});
pf.addEventListener('submit',async e=>{
  e.preventDefault();
  if(!$('p_n').value.trim()){$('pMsg').textContent='Dê um nome ao projeto.';return $('p_n').focus()}
  $('saveProj').disabled=true;
  try{
    if(editing){Object.assign(editing,await api('/api/admin/projects/'+editing.id,{method:'PUT',body:formData()}))}
    else{projects.unshift(await api('/api/admin/projects',{method:'POST',body:formData()}))}
    renderProjects();show('projetos');toast('Projeto salvo. Já está na home.');
  }catch(err){$('pMsg').textContent=err.message}
  $('saveProj').disabled=false;
});
$('delProj').addEventListener('click',async()=>{
  if(!editing||!await confirmDel(`Excluir “${editing.n}”? Isso não pode ser desfeito.`))return;
  try{await api('/api/admin/projects/'+editing.id,{method:'DELETE'});projects=projects.filter(p=>p!==editing);renderProjects();show('projetos');toast('Projeto excluído')}
  catch(err){toast(err.message)}
});

/* ---------- página inicial e contato ---------- */
const REP={
  'hero.facts':{blank:''},
  services:{blank:{h:'',p:'',b:'',i:'site'},f:[['h','Título'],['b','Prazo / preço'],['i','Ícone','icon'],['p','Descrição','area']],add:'Adicionar serviço'},
  steps:{blank:{h:'',p:''},f:[['h','Etapa'],['p','Descrição','area']],add:'Adicionar etapa'},
  tools:{blank:{n:'',k:''},f:[['n','Ferramenta'],['k','Tipo (ex.: front, back)']],row:1,add:'Adicionar ferramenta'},
  'contact.channels':{blank:{label:'',value:'',url:''},f:[['label','Nome (ex.: E-mail)'],['value','Texto exibido'],['url','Link']],row:1,add:'Adicionar canal'}
};
const iconOpts=v=>Object.entries(ICON_NAMES).map(([k,n])=>`<option value="${k}" ${k===v?'selected':''}>${esc(n)}</option>`).join('');
const renderRep=el=>{
  const path=el.dataset.rep,cfg=REP[path],items=get(site,path)||[],max=+el.dataset.max;
  const ctl=(i,n)=>`<div class="ctrl"><button class="ic" data-m="up" data-i="${i}" aria-label="Subir" ${i?'':'disabled'}>↑</button><button class="ic" data-m="down" data-i="${i}" aria-label="Descer" ${i<n-1?'':'disabled'}>↓</button><button class="ic" data-m="del" data-i="${i}" aria-label="Remover">✕</button></div>`;
  el.innerHTML=items.map((it,i)=>{
    if(!cfg.f)return `<div class="item simple"><input data-r="${path}.${i}" value="${esc(it)}" maxlength="50" aria-label="Destaque ${i+1}">${ctl(i,items.length)}</div>`;
    return `<div class="item"><div class="f ${cfg.row?'row':''}">${cfg.f.map(([k,l,t])=>{
      const id=`r_${path.replace('.','_')}_${i}_${k}`,p=`${path}.${i}.${k}`;
      const inp=t==='area'?`<textarea id="${id}" data-r="${p}" maxlength="300">${esc(it[k]||'')}</textarea>`:t==='icon'?`<select id="${id}" data-r="${p}">${iconOpts(it[k])}</select>`:`<input id="${id}" data-r="${p}" value="${esc(it[k]||'')}">`;
      return `<label for="${id}">${esc(l)}${inp}</label>`}).join('')}</div>${ctl(i,items.length)}</div>`;
  }).join('')+(items.length<max?`<button class="btn o sm add" data-m="add">${esc(cfg.add||'Adicionar destaque')}</button>`:'');
};
const fillSiteForm=()=>{
  document.querySelectorAll('[data-path]').forEach(el=>{const v=get(site,el.dataset.path);if(el.type==='checkbox')el.checked=!!v;else el.value=v??''});
  document.querySelectorAll('[data-rep]').forEach(renderRep);
  dirty();
};
const dirty=()=>{$('savebar').hidden=JSON.stringify(site)===saved};
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.path){set(site,t.dataset.path,t.type==='checkbox'?t.checked:t.value);dirty()}
  else if(t.dataset.r){set(site,t.dataset.r,t.value);dirty()}
});
document.addEventListener('change',e=>{if(e.target.dataset.path&&e.target.type==='checkbox'){set(site,e.target.dataset.path,e.target.checked);dirty()}});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-m]');if(!b)return;
  const el=b.closest('[data-rep]'),path=el.dataset.rep,items=get(site,path)||[],i=+b.dataset.i;
  if(b.dataset.m==='add')items.push(structuredClone(REP[path].blank));
  if(b.dataset.m==='del')items.splice(i,1);
  if(b.dataset.m==='up')[items[i-1],items[i]]=[items[i],items[i-1]];
  if(b.dataset.m==='down')[items[i+1],items[i]]=[items[i],items[i+1]];
  set(site,path,items);renderRep(el);dirty();
  if(b.dataset.m==='add'){const last=el.querySelectorAll('input,textarea');last[last.length-(REP[path].f?.length||1)]?.focus()}
});
$('saveSite').addEventListener('click',async()=>{
  $('saveSite').disabled=true;
  try{site=await api('/api/admin/site',{method:'PUT',body:site});saved=JSON.stringify(site);fillSiteForm();toast('Alterações salvas. A home já foi atualizada.')}
  catch(err){toast(err.message)}
  $('saveSite').disabled=false;
});
$('undoSite').addEventListener('click',()=>{site=JSON.parse(saved);fillSiteForm();toast('Alterações descartadas')});
window.addEventListener('beforeunload',e=>{if(JSON.stringify(site)!==saved){e.preventDefault();e.returnValue=''}});

/* ---------- mensagens ---------- */
const fmt=s=>new Date(s).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
const renderMessages=()=>{
  const unread=messages.filter(m=>!m.lida).length;$('cMsg').textContent=unread||'';
  $('mlist').innerHTML=messages.length?messages.map(m=>`<li class="mrow ${m.lida?'':'new'}" data-id="${esc(m.id)}">
    <div class="h"><b>${esc(m.nome)}</b><time>${esc(fmt(m.recebidaEm))}</time></div>
    <div class="ct">${esc(m.contato)} <span class="tp">· ${esc(m.tipo)}</span></div>
    <p>${esc(m.descricao)}</p>
    <div class="ctrl"><button class="link" data-a="read">${m.lida?'Marcar como não lida':'Marcar como lida'}</button><button class="link" data-a="copy">Copiar contato</button><button class="link" data-a="del">Excluir</button></div>
  </li>`).join(''):'<li class="empty">Nenhuma mensagem ainda. Quando alguém usar o formulário do site, ela aparece aqui.</li>';
};
const loadMessages=async()=>{try{messages=await api('/api/admin/messages');renderMessages()}catch(err){toast(err.message)}};
$('mlist').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  const m=messages.find(x=>x.id===b.closest('.mrow').dataset.id);
  try{
    if(b.dataset.a==='read'){m.lida=!m.lida;await api('/api/admin/messages/'+m.id,{method:'PUT',body:{lida:m.lida}})}
    if(b.dataset.a==='copy'){await navigator.clipboard.writeText(m.contato).then(()=>toast('Contato copiado'),()=>toast('Não foi possível copiar'))}
    if(b.dataset.a==='del'){if(!await confirmDel(`Excluir a mensagem de ${m.nome}?`))return;await api('/api/admin/messages/'+m.id,{method:'DELETE'});messages=messages.filter(x=>x!==m)}
    renderMessages();
  }catch(err){toast(err.message)}
});

/* ---------- senha ---------- */
$('pw_show').addEventListener('change',e=>['pw_atual','pw_nova','pw_conf'].forEach(id=>$(id).type=e.target.checked?'text':'password'));
$('pwForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const msg=$('pwMsg'),atual=$('pw_atual').value,nova=$('pw_nova').value;
  msg.textContent='';
  if(!atual){msg.textContent='Digite a senha atual.';return $('pw_atual').focus()}
  if(nova.length<8){msg.textContent='A nova senha precisa ter pelo menos 8 caracteres.';return $('pw_nova').focus()}
  if(nova!==$('pw_conf').value){msg.textContent='As duas novas senhas não são iguais.';return $('pw_conf').focus()}
  $('pwSave').disabled=true;
  try{
    await api('/api/admin/password',{method:'PUT',body:{atual,nova}});
    $('pwForm').reset();['pw_atual','pw_nova','pw_conf'].forEach(id=>$(id).type='password');
    toast('Senha trocada. Use a nova senha no próximo login.');
  }catch(err){msg.textContent=err.message}
  $('pwSave').disabled=false;
});

/* ---------- início ---------- */
const boot=async()=>{
  try{
    await api('/api/me');
    [site,projects]=await Promise.all([fetch('/data/site.json',{cache:'no-cache'}).then(r=>r.json()),fetch('/data/projects.json',{cache:'no-cache'}).then(r=>r.json())]);
    saved=JSON.stringify(site);
    $('login').hidden=true;$('app').hidden=false;
    renderProjects();fillSiteForm();loadMessages();
    const h=location.hash.slice(1);show(PANES.includes(h)?h:'projetos');
  }catch{showLogin()}
};
new MutationObserver(()=>{renderProjects();if(!$('pv').closest('[hidden]'))drawPreview()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
boot();
}
