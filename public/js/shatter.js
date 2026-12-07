/* Vidro que trinca e quebra: cliques em área não clicável das caixas de vidro.
   1º e 2º clique: trincas no ponto clicado. 3º clique: a caixa quebra em cacos que caem.
   Quando a caixa sai da tela pela rolagem, ela se reconstrói. */
{
const HITS_TO_BREAK=3;
const INTERACTIVE='a,button,input,textarea,select,label,output,summary,[role=button]';
const SVGNS='http://www.w3.org/2000/svg';
const state=new WeakMap();   /* caixa -> {hits, svg, broken} */
const rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------- trincas ---------- */
const crackPath=(x,y,w,h,power)=>{
  const rays=Math.round(rnd(6,9)+power*2);
  const maxLen=Math.hypot(w,h)*(0.28+power*0.22);
  const start=rnd(0,Math.PI*2);
  let d='',ring='';
  const ends=[];
  for(let i=0;i<rays;i++){
    const a=start+i*(Math.PI*2/rays)+rnd(-.25,.25);
    let px=x,py=y,len=0;const L=maxLen*rnd(.45,1);
    d+=`M${px.toFixed(1)} ${py.toFixed(1)}`;
    const pts=[];
    while(len<L){
      const step=rnd(10,26),ang=a+rnd(-.35,.35);
      px+=Math.cos(ang)*step;py+=Math.sin(ang)*step;len+=step;
      d+=`L${px.toFixed(1)} ${py.toFixed(1)}`;pts.push([px,py]);
      /* galhos curtos */
      if(Math.random()<.18){const b=ang+rnd(-1,1),bl=rnd(8,22);d+=`M${px.toFixed(1)} ${py.toFixed(1)}l${(Math.cos(b)*bl).toFixed(1)} ${(Math.sin(b)*bl).toFixed(1)}M${px.toFixed(1)} ${py.toFixed(1)}`}
      if(px<0||py<0||px>w||py>h)break;
    }
    ends.push(pts[Math.min(pts.length-1,Math.floor(pts.length*rnd(.25,.45)))]||[x,y]);
  }
  /* anel ligando os raios perto do impacto */
  for(let i=0;i<ends.length;i++){
    const [ax,ay]=ends[i],[bx,by]=ends[(i+1)%ends.length];
    if(Math.random()<.75)ring+=`M${ax.toFixed(1)} ${ay.toFixed(1)}L${((ax+bx)/2+rnd(-6,6)).toFixed(1)} ${((ay+by)/2+rnd(-6,6)).toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}`;
  }
  return d+ring;
};

const addCrack=(box,x,y,hits)=>{
  const st=state.get(box);
  const w=box.offsetWidth,h=box.offsetHeight;
  if(!st.svg){
    st.svg=document.createElementNS(SVGNS,'svg');
    st.svg.setAttribute('class','crack');st.svg.setAttribute('aria-hidden','true');
    box.appendChild(st.svg);
  }
  st.svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
  const d=crackPath(x,y,w,h,hits/HITS_TO_BREAK);
  const g=document.createElementNS(SVGNS,'g');
  g.innerHTML=`<path class="glow" pathLength="1" d="${d}"/><path class="line" pathLength="1" d="${d}"/><circle cx="${x}" cy="${y}" r="${3+hits}" class="hit"/>`;
  st.svg.appendChild(g);
  box.classList.remove('shake');void box.offsetWidth;box.classList.add('shake');
};

/* ---------- cacos ---------- */
/* ponto onde um raio saindo de (x,y) encontra a borda do retângulo */
const edgePoint=(x,y,a,w,h)=>{
  const dx=Math.cos(a),dy=Math.sin(a);let t=Infinity;
  if(dx>0)t=Math.min(t,(w-x)/dx);if(dx<0)t=Math.min(t,-x/dx);
  if(dy>0)t=Math.min(t,(h-y)/dy);if(dy<0)t=Math.min(t,-y/dy);
  return [x+dx*t,y+dy*t];
};
const shards=(x,y,w,h)=>{
  const n=Math.round(rnd(10,13));
  const angs=Array.from({length:n},(_,i)=>i*(Math.PI*2/n)+rnd(-.2,.2)).sort((a,b)=>a-b);
  const r0=Math.min(w,h)*rnd(.18,.3);
  const ring=angs.map(a=>{const r=r0*rnd(.7,1.3);return[x+Math.cos(a)*r,y+Math.sin(a)*r]});
  const edge=angs.map(a=>edgePoint(x,y,a,w,h));
  const corners=[[0,0],[w,0],[w,h],[0,h]].map(c=>({c,a:Math.atan2(c[1]-y,c[0]-x)}));
  const norm=a=>(a%(Math.PI*2)+Math.PI*2)%(Math.PI*2);
  const out=[];
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a1=norm(angs[i]),a2=norm(angs[j]);
    out.push([[x,y],ring[i],ring[j]]);                     /* caco interno */
    const between=corners.filter(k=>{const a=norm(k.a);return a1<a2?a>a1&&a<a2:a>a1||a<a2})
      .sort((p,q)=>((norm(p.a)-a1+Math.PI*2)%(Math.PI*2))-((norm(q.a)-a1+Math.PI*2)%(Math.PI*2)))
      .map(k=>k.c);
    out.push([ring[i],edge[i],...between,edge[j],ring[j]]); /* caco externo */
  }
  return out;
};

/* recria os "pais" da caixa (só classes) para o caco manter o mesmo visual */
const wrapLikeParents=(box,layer)=>{
  let top=layer;
  const chain=[];
  for(let p=box.parentElement;p&&p!==document.body;p=p.parentElement)chain.unshift(p);
  for(const p of chain){
    const c=p.cloneNode(false);
    c.removeAttribute('id');
    c.style.cssText='display:block;position:static;margin:0;padding:0;border:0;background:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;min-height:0;max-width:none;width:auto;height:auto;transform:none;counter-reset:none';
    top.appendChild(c);top=c;
  }
  return top;
};

let layer;
const getLayer=()=>{
  if(!layer){
    layer=document.createElement('div');
    layer.className='shard-layer';layer.setAttribute('aria-hidden','true');
    layer.style.cssText='position:fixed;inset:0;z-index:60;pointer-events:none;overflow:hidden';
    document.body.appendChild(layer);
  }
  return layer;
};

const shatter=(box,x,y)=>{
  const st=state.get(box);
  const r=box.getBoundingClientRect();
  const w=r.width,h=r.height;
  const host=document.createElement('div');host.style.cssText='position:absolute;inset:0';
  getLayer().appendChild(host);
  const parent=wrapLikeParents(box,host);
  const isStep=box.matches('.steps li');
  const stepN=isStep?[...box.parentElement.children].indexOf(box)+1:0;
  const pieces=shards(x,y,w,h).map(poly=>{
    const c=box.cloneNode(true);
    c.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));c.removeAttribute('id');
    const cx=poly.reduce((s,p)=>s+p[0],0)/poly.length,cy=poly.reduce((s,p)=>s+p[1],0)/poly.length;
    c.style.cssText+=`;position:absolute;left:${r.left}px;top:${r.top}px;width:${w}px;height:${h}px;margin:0;box-sizing:border-box;
      clip-path:polygon(${poly.map(p=>`${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')});
      transform-origin:${cx}px ${cy}px;transition:none;animation:none;backdrop-filter:none;-webkit-backdrop-filter:none;
      background-color:color-mix(in srgb,var(--card) 88%,transparent);will-change:transform,opacity`;
    if(isStep)c.style.counterSet=`s ${stepN}`;
    c.classList.add('shard');
    parent.appendChild(c);
    const dx=cx-x,dy=cy-y,dist=Math.hypot(dx,dy)||1;
    const force=rnd(120,320)*(1.2-Math.min(1,dist/Math.max(w,h)));
    return{el:c,x:0,y:0,rot:0,
      vx:dx/dist*force+rnd(-40,40),
      vy:dy/dist*force*0.6-rnd(80,240),
      vr:rnd(-320,320),
      delay:dist/Math.max(w,h)*90};
  });
  box.classList.add('broken');st.broken=true;
  /* flash do impacto */
  const flash=document.createElement('div');flash.className='shard-flash';
  flash.style.cssText=`left:${r.left+x}px;top:${r.top+y}px`;host.appendChild(flash);

  const G=2200,t0=performance.now();let last=t0;
  const step=now=>{
    const dt=Math.min(.05,(now-last)/1000);last=now;
    const t=now-t0;let alive=false;
    for(const p of pieces){
      if(t<p.delay){alive=true;continue}
      p.vy+=G*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
      const op=Math.max(0,1-Math.max(0,t-900)/700);
      p.el.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.rot.toFixed(1)}deg)`;
      p.el.style.opacity=op;
      if(op>0&&r.top+p.y<innerHeight+200)alive=true;
    }
    if(alive&&t<2200)requestAnimationFrame(step);else host.remove();
  };
  requestAnimationFrame(step);
};

/* ---------- reconstrução ao sair da tela ---------- */
const damaged=new Set();   /* caixas trincadas ou quebradas */
const reforming=new Set(); /* caixas reconstruídas esperando voltar à tela */
const restore=box=>{
  const st=state.get(box);if(!st)return;
  st.svg?.remove();
  state.delete(box);damaged.delete(box);
  box.classList.remove('broken','shake');
  box.classList.add('reform');            /* fica invisível até voltar para a tela */
  reforming.add(box);
};
const onScreen=box=>{const r=box.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight};
const check=()=>{
  for(const box of damaged)if(!onScreen(box))restore(box);
  for(const box of reforming)if(onScreen(box)){reforming.delete(box);setTimeout(()=>box.classList.remove('reform'),30)}
};
addEventListener('scroll',check,{passive:true});
addEventListener('resize',check);

/* ---------- clique ---------- */
document.addEventListener('click',e=>{
  const box=e.target.closest?.('.glass');
  if(!box||box.closest('dialog')||e.target.closest(INTERACTIVE)||box.classList.contains('broken'))return;
  if(getSelection&&String(getSelection()).length)return;   /* selecionando texto: não quebra */
  const r=box.getBoundingClientRect();
  const x=e.clientX-r.left,y=e.clientY-r.top;
  const st=state.get(box)||{hits:0};state.set(box,st);
  st.hits++;
  damaged.add(box);
  if(st.hits>=HITS_TO_BREAK)shatter(box,x,y);
  else addCrack(box,x,y,st.hits);
});
}
