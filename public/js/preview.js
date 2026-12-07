/* compartilhado pela home e pelo painel */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R=(x,y,w,h,f,r=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const lines=(x,y,ws,f)=>ws.map((w,i)=>R(x,y+i*10,w,5,f,2.5)).join('');

/* draws a miniature site inside a browser frame */
const preview=(p,dark)=>{
  const bg=dark?'#151716':'#ffffff',fg=dark?'#3a3d3b':'#e4e6e3',tx=dark?'#5a5e5b':'#c9ccc8',c=p.col;
  let body='';
  if(p.k==='land'){
    body=R(0,0,400,120,c,0)+R(30,30,170,14,'#fff',4)+R(30,52,120,14,'#fff',4)+lines(30,78,[150,110],'rgba(255,255,255,.6)')+R(240,22,130,82,'rgba(255,255,255,.22)',8)+R(255,36,100,8,'#fff',4)+R(255,52,80,6,'rgba(255,255,255,.7)',3)+R(255,78,60,16,'#111',8)
      +[0,1,2].map(i=>R(30+i*118,140,104,70,fg,8)+R(42+i*118,152,22,22,c,11)+lines(42+i*118,184,[70,50],tx)).join('');
  }else if(p.k==='shop'){
    body=R(0,0,400,56,c,0)+R(30,18,150,12,'#fff',4)+R(30,36,90,6,'rgba(255,255,255,.7)',3)
      +[0,1,2,3].map(i=>{const x=22+i*92;return R(x,72,80,86,fg,6)+`<circle cx="${x+40}" cy="${112}" r="22" fill="${c}" opacity=".85"/>`+R(x,166,60,6,tx,3)+R(x,178,34,8,c,3)}).join('')
      +R(22,200,356,16,fg,4);
  }else if(p.k==='dash'){
    body=R(0,0,78,230,dark?'#0f1110':'#1f2121',0)+[0,1,2,3,4].map(i=>R(14,20+i*22,i?44:50,8,i?'#555':c,4)).join('')
      +[0,1,2].map(i=>R(94+i*98,16,88,44,fg,6)+R(104+i*98,26,40,6,tx,3)+R(104+i*98,38,56,12,i===0?c:tx,3)).join('')
      +R(94,72,284,132,fg,6)+`<polyline points="110,180 150,160 190,168 230,130 270,138 310,104 360,96" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`
      +[0,1,2,3,4,5,6].map(i=>R(110+i*36,188,20,5,tx,2)).join('');
  }else if(p.k==='rest'){
    body=R(0,0,400,130,c,0)+`<circle cx="300" cy="70" r="48" fill="#fff" opacity=".9"/><circle cx="300" cy="70" r="34" fill="${c}" opacity=".35"/><circle cx="290" cy="62" r="10" fill="#fff" opacity=".8"/>`
      +R(30,36,150,16,'#fff',4)+lines(30,64,[120,90],'rgba(255,255,255,.65)')+R(30,92,70,18,'#111',9)
      +[0,1,2].map(i=>R(30,146+i*22,200,6,tx,3)+R(330,146+i*22,40,6,c,3)).join('');
  }else{
    body=R(30,22,190,18,dark?'#e8e8e6':'#111',4)+lines(30,50,[140,110],tx)
      +R(30,82,166,130,c,6)+R(206,82,164,60,fg,6)+R(206,152,78,60,fg,6)+R(292,152,78,60,fg,6);
  }
  return `<svg viewBox="0 0 400 252" role="img" aria-label="Prévia do site ${esc(p.n)}" style="display:block;width:100%;height:auto">
    ${R(0,0,400,252,bg,0)}${R(0,0,400,22,dark?'#202221':'#eef0ed',0)}
    <circle cx="14" cy="11" r="4" fill="#ff5f57"/><circle cx="27" cy="11" r="4" fill="#febc2e"/><circle cx="40" cy="11" r="4" fill="#28c840"/>
    ${R(120,5,160,12,dark?'#2c2f2d':'#ffffff',6)}
    <g transform="translate(0,22)">${body}</g></svg>`;
};

const ICONS={
  site:'M4 8h32v24H4z M4 14h32 M9 11h1 M13 11h1',
  landing:'M8 6h24v28H8z M13 13h14 M13 18h10 M14 25h12v4H14z',
  shop:'M6 10h4l4 16h16l4-12H12 M16 32a2 2 0 1 0 0.1 0 M28 32a2 2 0 1 0 0.1 0',
  system:'M5 6h30v28H5z M12 6v28 M17 26l5-6 4 3 6-8',
  mobile:'M12 4h16v32H12z M18 31h4',
  design:'M8 32l4-12L28 4l8 8-16 16z M24 8l8 8',
  seo:'M17 6a11 11 0 1 0 0.1 0 M25 25l10 10 M13 20l3 3 6-7',
  support:'M8 22v-4a12 12 0 0 1 24 0v4 M6 22h6v10H6z M28 22h6v10h-6z'
};
const ICON_NAMES={site:'Site',landing:'Landing page',shop:'Loja',system:'Sistema',mobile:'Celular',design:'Design',seo:'SEO',support:'Suporte'};
const KIND_NAMES={land:'Landing page',shop:'Loja',dash:'Painel / sistema',rest:'Restaurante / negócio local',folio:'Portfólio / institucional'};
const icon=k=>`<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[k]||ICONS.site}"/></svg>`;
const safeUrl=u=>/^(https?:\/\/|mailto:|tel:|\/uploads\/|#)/i.test(u||'')?u:'#';
/* frame with a real screenshot when the project has one */
const shot=(p,dark)=>p.img?`<div class="shot" style="aspect-ratio:400/252;display:flex;flex-direction:column;background:${dark?'#151716':'#fff'}"><div style="height:8.7%;flex:none;background:${dark?'#202221':'#eef0ed'};display:flex;align-items:center;gap:5px;padding-left:3%"><i style="width:8px;height:8px;border-radius:50%;background:#ff5f57"></i><i style="width:8px;height:8px;border-radius:50%;background:#febc2e"></i><i style="width:8px;height:8px;border-radius:50%;background:#28c840"></i></div><img src="${esc(p.img.replace(/^\//,""))}" alt="Tela do site ${esc(p.n)}" loading="lazy" style="flex:1;min-height:0;width:100%;object-fit:cover;object-position:top;display:block"></div>`:preview(p,dark);
